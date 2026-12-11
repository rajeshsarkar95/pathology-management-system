import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { randomUUID } from "crypto";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Doctor, type DoctorDocumentFile } from "@/lib/models/DoctorModel";
type Ctx = { params: Promise<{ id: string }> };
const allowedMime = new Set(["application/pdf", "image/jpeg", "image/png"]);
export async function GET(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id } = await params;
 if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid doctor ID." }, { status: 400 });
 try {
  await connectDB(); const doctor = await Doctor.findById(id).select("documents signature stamp") as { documents: DoctorDocumentFile[]; signature?: DoctorDocumentFile; stamp?: DoctorDocumentFile } | null; if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 });
  const downloadId = req.nextUrl.searchParams.get("download");
  if (downloadId) {
   const file = [...doctor.documents, ...(doctor.signature ? [doctor.signature] : []), ...(doctor.stamp ? [doctor.stamp] : [])].find((item) => item.documentId === downloadId);
   if (!file || !allowedMime.has(file.mimeType) || !file.dataUrl.startsWith(`data:${file.mimeType};base64,`)) return NextResponse.json({ success: false, message: "Document not found." }, { status: 404 });
   const base64 = file.dataUrl.slice(file.dataUrl.indexOf(",") + 1); const bytes = Buffer.from(base64, "base64");
   return new NextResponse(bytes, { headers: { "Content-Type": file.mimeType, "Content-Length": String(bytes.length), "Content-Disposition": `attachment; filename="${file.name.replace(/[\r\n"\\]/g, "_")}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  }
  const metadata = (file: DoctorDocumentFile, kind: string) => ({ documentId: file.documentId, title: file.title, name: file.name, mimeType: file.mimeType, size: file.size, uploadedAt: file.uploadedAt, kind });
  return NextResponse.json({ success: true, data: [...doctor.documents.map((file) => metadata(file, "document")), ...(doctor.signature ? [metadata(doctor.signature, "signature")] : []), ...(doctor.stamp ? [metadata(doctor.stamp, "stamp")] : [])] });
 } catch { return NextResponse.json({ success: false, message: "Failed to load doctor documents." }, { status: 500 }); }
}
export async function POST(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id } = await params; const body = await req.json().catch(() => null);
 if (!mongoose.isValidObjectId(id) || !body || typeof body.name !== "string" || typeof body.mimeType !== "string" || typeof body.data !== "string") return NextResponse.json({ success: false, message: "A file name, type, and content are required." }, { status: 400 });
 if (!allowedMime.has(body.mimeType) || body.data.length > 7_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) return NextResponse.json({ success: false, message: "Only PDF, JPG, and PNG documents up to 5 MB are supported." }, { status: 400 });
 const size = Buffer.from(body.data, "base64").byteLength; if (!size || size > 5 * 1024 * 1024) return NextResponse.json({ success: false, message: "Document must be 5 MB or smaller." }, { status: 400 });
 try { await connectDB(); const document = { documentId: randomUUID(), title: typeof body.title === "string" ? body.title.trim().slice(0, 100) : "", name: body.name.replace(/[\r\n"\\/]/g, "_").slice(0, 160), mimeType: body.mimeType, size, dataUrl: `data:${body.mimeType};base64,${body.data}`, uploadedAt: new Date().toISOString() }; const kind = body.kind === "signature" || body.kind === "stamp" ? body.kind : "document"; const update = kind === "document" ? { $push: { documents: document } } : { $set: { [kind]: document } }; const doctor = await Doctor.findByIdAndUpdate(id, update, { new: true }).select("_id"); if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 }); const { dataUrl, ...metadata } = document; return NextResponse.json({ success: true, data: metadata }, { status: 201 }); }
 catch { return NextResponse.json({ success: false, message: "Failed to upload document." }, { status: 500 }); }
}

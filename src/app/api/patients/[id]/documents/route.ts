import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GridFSBucket } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { escapeRegex, getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const CATEGORIES = ["Identity Documents", "Medical Prescriptions", "Previous Laboratory Reports", "Medical Records", "Insurance Documents", "Other Documents"];
const MIME_EXTENSIONS: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};
type Context = { params: Promise<{ id: string }> };

function fileSignatureMatches(mimeType: string, bytes: Buffer): boolean {
  if (mimeType === "application/pdf") return bytes.subarray(0, 5).toString() === "%PDF-";
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/webp") return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  return false;
}

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const db = await getDb();
    const patientExists = await db.collection("patients").countDocuments({ id }, { limit: 1 });
    if (!patientExists) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    const category = req.nextUrl.searchParams.get("category") || "";
    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const filter: Record<string, unknown> = { "metadata.patientId": id };
    if (CATEGORIES.includes(category)) filter["metadata.category"] = category;
    if (search) filter["metadata.originalName"] = { $regex: escapeRegex(search), $options: "i" };
    const documents = await db.collection("patient_documents.files").find(filter).sort({ uploadDate: -1 }).limit(200).toArray();
    return NextResponse.json({
      success: true,
      data: documents.map((document) => ({
        id: String(document._id),
        name: document.metadata?.originalName || document.filename,
        category: document.metadata?.category || "Other Documents",
        description: document.metadata?.description || "",
        uploadedBy: document.metadata?.uploadedBy || "",
        contentType: document.contentType,
        size: document.length,
        uploadedAt: document.uploadDate,
      })),
    });
  } catch (error) {
    console.error("GET patient documents", error);
    return NextResponse.json({ success: false, message: "Failed to load patient documents" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const db = await getDb();
    const patient = await db.collection("patients").findOne({ id }, { projection: { _id: 0, id: 1 } });
    if (!patient) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    const form = await req.formData();
    const category = String(form.get("category") || "");
    const description = String(form.get("description") || "").trim().slice(0, 500);
    const files = form.getAll("files").filter((entry): entry is File => entry instanceof File);
    if (!CATEGORIES.includes(category)) return NextResponse.json({ success: false, message: "Choose a valid document category" }, { status: 400 });
    if (!files.length || files.length > 10) return NextResponse.json({ success: false, message: "Select between 1 and 10 files" }, { status: 400 });

    const bucket = new GridFSBucket(db, { bucketName: "patient_documents" });
    const uploaded = [];
    for (const file of files) {
      const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
      if (file.size <= 0 || file.size > MAX_FILE_SIZE || !MIME_EXTENSIONS[file.type]?.includes(extension)) {
        return NextResponse.json({ success: false, message: "Use PDF, JPEG, PNG, or WebP files up to 10 MB each" }, { status: 400 });
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      if (!fileSignatureMatches(file.type, bytes)) {
        return NextResponse.json({ success: false, message: `File content does not match ${file.name}` }, { status: 400 });
      }
      const safeName = file.name.replace(/[\\/\r\n\0]/g, "_").slice(0, 180) || "patient-document";
      const stream = bucket.openUploadStream(`${randomUUID()}-${safeName}`, {
        contentType: file.type,
        metadata: { patientId: id, originalName: safeName, category, description, uploadedBy: auth.payload.userId },
      });
      await pipeline(Readable.from(bytes), stream);
      uploaded.push({ id: String(stream.id), name: safeName, category, description, contentType: file.type, size: file.size });
    }
    return NextResponse.json({ success: true, data: uploaded }, { status: 201 });
  } catch (error) {
    console.error("POST patient documents", error);
    return NextResponse.json({ success: false, message: "Failed to upload patient documents" }, { status: 500 });
  }
}

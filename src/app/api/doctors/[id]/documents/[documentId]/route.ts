import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Doctor, type DoctorDocumentFile } from "@/lib/models/DoctorModel";
type Ctx = { params: Promise<{ id: string; documentId: string }> };
export async function DELETE(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id, documentId } = await params;
 if (!mongoose.isValidObjectId(id) || !documentId) return NextResponse.json({ success: false, message: "Invalid document details." }, { status: 400 });
 try { await connectDB(); const kind = req.nextUrl.searchParams.get("kind"); const update = kind === "signature" || kind === "stamp" ? { $unset: { [kind]: 1 } } : { $pull: { documents: { documentId } } }; const doctor = await Doctor.findByIdAndUpdate(id, update, { new: true }).select("_id") as { _id: unknown } | null; if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 }); return NextResponse.json({ success: true, data: { documentId } }); }
 catch { return NextResponse.json({ success: false, message: "Failed to delete document." }, { status: 500 }); }
}

import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
type Ctx = { params: Promise<{ id: string; qualificationId: string }> };
export async function PUT(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id, qualificationId } = await params; const body = await req.json().catch(() => null);
 if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(qualificationId) || !body || typeof body.degree !== "string" || !body.degree.trim()) return NextResponse.json({ success: false, message: "Valid qualification details are required." }, { status: 400 });
 try { await connectDB(); const doctor = await Doctor.findOneAndUpdate({ _id: id, "qualifications._id": qualificationId }, { $set: { "qualifications.$.degree": body.degree.trim().slice(0, 100), "qualifications.$.institution": typeof body.institution === "string" ? body.institution.trim().slice(0, 150) : "", "qualifications.$.year": body.year ? Number(body.year) : undefined } }, { new: true, runValidators: true }).select("qualifications"); if (!doctor) return NextResponse.json({ success: false, message: "Qualification not found." }, { status: 404 }); return NextResponse.json({ success: true, data: doctor.qualifications }); }
 catch { return NextResponse.json({ success: false, message: "Failed to update qualification." }, { status: 400 }); }
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id, qualificationId } = await params;
 if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(qualificationId)) return NextResponse.json({ success: false, message: "Invalid qualification ID." }, { status: 400 });
 try { await connectDB(); const doctor = await Doctor.findByIdAndUpdate(id, { $pull: { qualifications: { _id: qualificationId } } }, { new: true }).select("qualifications"); if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 }); return NextResponse.json({ success: true, data: doctor.qualifications }); }
 catch { return NextResponse.json({ success: false, message: "Failed to delete qualification." }, { status: 500 }); }
}

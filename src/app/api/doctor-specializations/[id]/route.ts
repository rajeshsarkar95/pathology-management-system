import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { DoctorSpecialization } from "@/lib/models/DoctorModel";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };
export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error;
  const { id } = await params; if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid specialization ID." }, { status: 400 });
  const body = await req.json().catch(() => null); if (!body || typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ success: false, message: "Specialization name is required." }, { status: 400 });
  try { await connectDB(); const data = await DoctorSpecialization.findByIdAndUpdate(id, { $set: { name: body.name.trim(), description: typeof body.description === "string" ? body.description.trim().slice(0, 500) : "" } }, { new: true, runValidators: true }); if (!data) return NextResponse.json({ success: false, message: "Specialization not found." }, { status: 404 }); return NextResponse.json({ success: true, data }); }
  catch (error) { const duplicate = (error as { code?: number })?.code === 11000; return NextResponse.json({ success: false, message: duplicate ? "That specialization already exists." : "Failed to update specialization." }, { status: duplicate ? 409 : 400 }); }
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error;
  const { id } = await params; if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid specialization ID." }, { status: 400 });
  try { await connectDB(); const data = await DoctorSpecialization.findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true }); if (!data) return NextResponse.json({ success: false, message: "Specialization not found." }, { status: 404 }); return NextResponse.json({ success: true, data }); }
  catch { return NextResponse.json({ success: false, message: "Failed to archive specialization." }, { status: 500 }); }
}

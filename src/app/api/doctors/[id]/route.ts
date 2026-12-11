import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid doctor ID." }, { status: 400 });
  try {
    await connectDB();
    const doctor = await Doctor.findById(id).select("-password -registrationCertificate.dataUrl -identityProof.dataUrl -documents.dataUrl -signature.dataUrl -stamp.dataUrl").lean();
    if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 });
    if (auth.payload.role !== "admin") delete (doctor as Record<string, unknown>).bankDetails;
    return NextResponse.json({ success: true, data: doctor });
  } catch (error) {
    console.error("[GET /api/doctors/[id]]", error);
    return NextResponse.json({ success: false, message: "Failed to fetch doctor." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid doctor ID." }, { status: 400 });
  try {
    await connectDB();
    const body = await req.json();
    const allowed = ["firstName", "lastName", "guardianName", "gender", "dateOfBirth", "phone", "alternatePhone", "email", "licenseNumber", "medicalCouncilName", "registrationNumber", "qualification", "qualifications", "specialty", "subSpecialization", "experience", "designation", "clinicName", "clinicAddress", "residentialAddress", "city", "state", "country", "pincode", "visitingHours", "availableDays", "consultationTimings", "joiningDate", "notes", "registrationCertificate", "identityProof", "documents", "signature", "stamp", "bankDetails", "verificationStatus", "verificationRemarks", "isActive"];
    const update = Object.fromEntries(allowed.filter((key) => Object.hasOwn(body, key)).map((key) => [key, body[key]]));
    if (Object.hasOwn(update, "firstName") || Object.hasOwn(update, "lastName")) {
      const current = await Doctor.findById(id).select("firstName lastName").lean() as { firstName: string; lastName: string } | null;
      if (!current) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 });
      update.fullName = `${update.firstName ?? current.firstName} ${update.lastName ?? current.lastName}`.trim();
    }
    const doctor = await Doctor.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true }).select("-password");
    if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 });
    return NextResponse.json({ success: true, data: doctor });
  } catch (error) {
    const duplicate = (error as { code?: number })?.code === 11000;
    return NextResponse.json({ success: false, message: duplicate ? "Email or license number is already in use." : "Failed to update doctor." }, { status: duplicate ? 409 : 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    await connectDB();
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid doctor ID." }, { status: 400 });
    const doctor = await Doctor.findByIdAndUpdate(id, { $set: { isActive: false, archivedAt: new Date() } }, { new: true }).select("doctorId isActive archivedAt");
    if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 });
    return NextResponse.json({ success: true, data: doctor, message: "Doctor archived." });
  } catch (error) {
    console.error("[DELETE /api/doctors/[id]]", error);
    return NextResponse.json({ success: false, message: "Failed to archive doctor." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req); if (auth.error) return auth.error; const { id } = await params;
 if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid doctor ID." }, { status: 400 });
 try { await connectDB(); const doctor = await Doctor.findById(id).select("qualifications").lean() as { qualifications?: unknown[] } | null; if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 }); return NextResponse.json({ success: true, data: doctor.qualifications || [] }); }
 catch { return NextResponse.json({ success: false, message: "Failed to load qualifications." }, { status: 500 }); }
}
export async function POST(req: NextRequest, { params }: Ctx) {
 const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error; const { id } = await params; const body = await req.json().catch(() => null);
 if (!mongoose.isValidObjectId(id) || !body || typeof body.degree !== "string" || !body.degree.trim()) return NextResponse.json({ success: false, message: "A valid doctor and qualification are required." }, { status: 400 });
 const year = body.year === "" || body.year == null ? undefined : Number(body.year); if (year !== undefined && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1)) return NextResponse.json({ success: false, message: "Enter a valid graduation year." }, { status: 400 });
 try { await connectDB(); const doctor = await Doctor.findByIdAndUpdate(id, { $push: { qualifications: { degree: body.degree.trim().slice(0, 100), institution: typeof body.institution === "string" ? body.institution.trim().slice(0, 150) : "", year } } }, { new: true, runValidators: true }).select("qualifications"); if (!doctor) return NextResponse.json({ success: false, message: "Doctor not found." }, { status: 404 }); return NextResponse.json({ success: true, data: doctor.qualifications }, { status: 201 }); }
 catch { return NextResponse.json({ success: false, message: "Failed to add qualification." }, { status: 400 }); }
}

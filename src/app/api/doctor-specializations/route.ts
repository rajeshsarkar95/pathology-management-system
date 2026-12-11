import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { DoctorSpecialization } from "@/lib/models/DoctorModel";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  try { await connectDB(); const data = await DoctorSpecialization.find({ isActive: true }).sort({ name: 1 }).lean(); return NextResponse.json({ success: true, data }); }
  catch { return NextResponse.json({ success: false, message: "Failed to load specializations." }, { status: 500 }); }
}
export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ success: false, message: "Specialization name is required." }, { status: 400 });
  try { await connectDB(); const data = await DoctorSpecialization.create({ name: body.name.trim(), description: typeof body.description === "string" ? body.description.trim().slice(0, 500) : "" }); return NextResponse.json({ success: true, data }, { status: 201 }); }
  catch (error) { const duplicate = (error as { code?: number })?.code === 11000; return NextResponse.json({ success: false, message: duplicate ? "That specialization already exists." : "Failed to create specialization." }, { status: duplicate ? 409 : 500 }); }
}

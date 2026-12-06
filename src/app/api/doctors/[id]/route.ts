import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { id } = await params;
    const deleted = await Doctor.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Doctor not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: { id }, message: "Doctor removed." });
  } catch (error) {
    console.error("[DELETE /api/doctors/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete doctor." },
      { status: 500 }
    );
  }
}

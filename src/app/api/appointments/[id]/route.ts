import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Appointment } from "@/lib/models/Appointment";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await connectDB();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
    }

    const update: Record<string, unknown> = {};
    if (
      body.status === "booked" ||
      body.status === "confirmed" ||
      body.status === "completed" ||
      body.status === "cancelled"
    ) {
      update.status = body.status;
    }
    if (body.paymentStatus === "paid" || body.paymentStatus === "pending") {
      update.paymentStatus = body.paymentStatus;
    }
    if (typeof body.paidAmount === "number") update.paidAmount = body.paidAmount;
    if (typeof body.notes === "string") update.notes = body.notes.trim();

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ success: false, message: "Nothing to update" }, { status: 400 });
    }

    const updated = await Appointment.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Appointment not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: updated });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await connectDB();
    const deleted = await Appointment.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Appointment not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: { id }, message: "Appointment deleted" });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/lib/models/Report";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await connectDB();
    const report = await Report.findOne({ reportId: id }).lean();
    if (!report) {
      return NextResponse.json({ success: false, message: "Report not found" }, { status: 404 });
    }
    if (
      auth.payload.role !== "admin" &&
      (report as { patientId?: string }).patientId !== auth.payload.patientId
    ) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ success: true, data: report });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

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
    if (body.status === "pending" || body.status === "processing" || body.status === "completed") {
      update.status = body.status;
      if (body.status === "completed") {
        update.reportDate = new Date().toISOString().slice(0, 10);
      }
    }
    if (typeof body.approved === "boolean") {
      update.approved = body.approved;
      if (body.approved) {
        update.approvedAt = new Date();
        update.approvedBy = auth.payload.userId;
      }
    }
    if (typeof body.delivered === "boolean") {
      update.delivered = body.delivered;
      if (body.delivered) update.deliveredAt = new Date();
    }
    if (typeof body.rejected === "boolean") {
      update.rejected = body.rejected;
      if (typeof body.rejectionReason === "string") {
        update.rejectionReason = body.rejectionReason.trim();
      }
    }
    if (typeof body.doctor === "string") update.doctor = body.doctor.trim();
    if (typeof body.notes === "string") update.notes = body.notes.trim();
    if (typeof body.paymentStatus === "string") update.paymentStatus = body.paymentStatus;
    if (typeof body.paidAmount === "number") update.paidAmount = body.paidAmount;
    if (Array.isArray(body.parameters)) update.parameters = body.parameters;

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ success: false, message: "Nothing to update" }, { status: 400 });
    }

    const report = await Report.findOneAndUpdate(
      { reportId: id },
      { $set: update },
      { new: true }
    );

    if (!report) {
      return NextResponse.json({ success: false, message: "Report not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: report });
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
    const deleted = await Report.findOneAndDelete({ reportId: id });
    if (!deleted) {
      return NextResponse.json({ success: false, message: "Report not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { reportId: id }, message: "Report deleted" });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

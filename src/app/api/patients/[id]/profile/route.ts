import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Appointment } from "@/lib/models/Appointment";
import { Report } from "@/lib/models/Report";
import HomeCollection from "@/lib/models/HomeCollection";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const db = await getDb();
    const patient = await db.collection("patients").findOne({ id }, { projection: { _id: 0 } });
    if (!patient) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });

    await connectDB();
    const [reports, appointments, collections] = await Promise.all([
      Report.find({ patientId: id }).sort({ collectionDate: -1, createdAt: -1 }).lean(),
      Appointment.find({ phone: patient.phone }).sort({ preferredDate: -1, createdAt: -1 }).lean(),
      HomeCollection.find({ $or: [{ patientId: id }, { phone: patient.phone }] }).sort({ date: -1, createdAt: -1 }).lean(),
    ]);
    const visits = [
      ...appointments.map((appointment) => ({
        id: String(appointment._id),
        date: appointment.preferredDate,
        type: appointment.collectionType,
        purpose: appointment.testType,
        status: appointment.status,
        notes: appointment.notes || "",
        source: "appointment",
      })),
      ...collections.map((collection) => ({
        id: collection.id,
        date: collection.date,
        type: "home collection",
        purpose: collection.tests.join(", "),
        status: collection.status,
        notes: collection.notes || "",
        source: "home collection",
      })),
    ].sort((left, right) => right.date.localeCompare(left.date));
    const outstandingBalance = reports.reduce((total, report) =>
      total + Math.max(0, Number(report.amount || 0) - Number(report.paidAmount || 0)), 0);

    return NextResponse.json({
      success: true,
      data: {
        patient,
        reports,
        visits,
        stats: {
          totalVisits: visits.length,
          totalTests: reports.length,
          lastVisitDate: visits[0]?.date || null,
          outstandingBalance,
        },
      },
    });
  } catch (error) {
    console.error("GET patient profile", error);
    return NextResponse.json({ success: false, message: "Failed to load patient profile" }, { status: 500 });
  }
}

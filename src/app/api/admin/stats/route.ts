import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/lib/models/Report";
import { User } from "@/lib/models/User";
import { Appointment } from "@/lib/models/Appointment";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const [totalPatients, totalReports, pendingReports, todayAppointments, reportsThisMonth] =
      await Promise.all([
        User.countDocuments({ role: "patient" }),
        Report.countDocuments(),
        Report.countDocuments({ status: { $in: ["pending", "processing"] } }),
        Appointment.countDocuments({ preferredDate: today }),
        Report.countDocuments({ createdAt: { $gte: monthStart } }),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        totalPatients,
        totalReports,
        pendingReports,
        todayAppointments,
        reportsThisMonth,
      },
    });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

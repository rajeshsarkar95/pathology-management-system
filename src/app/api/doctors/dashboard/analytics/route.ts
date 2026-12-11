import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDb } from "@/lib/mongodb";
import { Doctor } from "@/lib/models/DoctorModel";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]); if (auth.error) return auth.error;
  try {
    await connectDB();
    const db = await getDb();
    const start = new Date(); start.setMonth(start.getMonth() - 11, 1); start.setHours(0, 0, 0, 0);
    const [registrations, specialties, recordCounts] = await Promise.all([
      Doctor.aggregate([{ $match: { archivedAt: null, createdAt: { $gte: start } } }, { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "Asia/Kolkata" } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Doctor.aggregate([{ $match: { archivedAt: null } }, { $group: { _id: "$specialty", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      db.collection("admin_module_records").aggregate([{ $match: { module: "doctors", featureId: { $in: ["doctor-referrals", "doctor-appointments", "doctor-commissions"] } } }, { $group: { _id: "$featureId", count: { $sum: 1 }, amount: { $sum: { $ifNull: ["$fields.amount", 0] } }, pending: { $sum: { $cond: [{ $in: ["$status", ["Pending", "Reviewed"]] }, 1, 0] } } } }]).toArray(),
    ]);
    return NextResponse.json({ success: true, data: { registrations, specialties, records: recordCounts } });
  } catch (error) { console.error("[GET /api/doctors/dashboard/analytics]", error); return NextResponse.json({ success: false, message: "Failed to load doctor analytics." }, { status: 500 }); }
}

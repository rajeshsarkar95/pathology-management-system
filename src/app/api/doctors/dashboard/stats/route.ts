import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { Doctor } from "@/lib/models/DoctorModel";
import { todayInLab } from "@/lib/validation";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    await connectDB();
    const today = todayInLab();
    const monthStart = `${today.slice(0, 7)}-01`;
    const records = (await getDb()).collection("admin_module_records");
    const [total, active, newThisMonth, available, appointmentsToday, referrals, pendingReferrals, commissionTotals, recent, recentReferrals, upcomingAppointments, pendingCommissions, recentActivities] = await Promise.all([
      Doctor.countDocuments({ archivedAt: null }),
      Doctor.countDocuments({ archivedAt: null, isActive: true }),
      Doctor.countDocuments({ archivedAt: null, joiningDate: { $gte: monthStart, $lte: today } }),
      Doctor.countDocuments({ archivedAt: null, isActive: true, availableDays: new Date().toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Kolkata" }) }),
      records.countDocuments({ module: "doctors", featureId: "doctor-appointments", "fields.date": today, status: { $nin: ["Cancelled", "Archived"] } }),
      records.countDocuments({ module: "doctors", featureId: "doctor-referrals" }),
      records.countDocuments({ module: "doctors", featureId: "doctor-referrals", status: "Pending" }),
      records.aggregate([{ $match: { module: "doctors", featureId: "doctor-commissions" } }, { $group: { _id: null, total: { $sum: { $ifNull: ["$fields.amount", 0] } }, pending: { $sum: { $cond: [{ $in: ["$status", ["Pending", "Reviewed", "Approved"]] }, { $ifNull: ["$fields.amount", 0] }, 0] } } } }]).toArray(),
      Doctor.find({ archivedAt: null }).select("doctorId firstName lastName specialty joiningDate isActive createdAt").sort({ createdAt: -1 }).limit(8).lean(),
      records.find({ module: "doctors", featureId: "doctor-referrals" }).sort({ updatedAt: -1 }).limit(5).project({ "fields.doctorId": 1, "fields.doctorName": 1, "fields.patientName": 1, "fields.date": 1, status: 1 }).toArray(),
      records.find({ module: "doctors", featureId: "doctor-appointments", "fields.date": { $gte: today } }).sort({ "fields.date": 1, "fields.time": 1 }).limit(5).project({ "fields.doctorId": 1, "fields.doctorName": 1, "fields.patientName": 1, "fields.date": 1, "fields.time": 1, status: 1 }).toArray(),
      records.find({ module: "doctors", featureId: "doctor-commissions", status: { $in: ["Pending", "Reviewed", "Approved"] } }).sort({ updatedAt: -1 }).limit(5).project({ "fields.doctorId": 1, "fields.doctorName": 1, "fields.amount": 1, "fields.date": 1, status: 1 }).toArray(),
      records.find({ module: "doctors" }).sort({ updatedAt: -1 }).limit(8).project({ featureId: 1, "fields.doctorId": 1, "fields.doctorName": 1, "fields.patientName": 1, "fields.date": 1, status: 1, updatedAt: 1 }).toArray(),
    ]);
    const commissions = commissionTotals[0] || { total: 0, pending: 0 };
    return NextResponse.json({ success: true, data: { total, active, inactive: total - active, newThisMonth, available, appointmentsToday, referrals, pendingReferrals, totalCommission: commissions.total, pendingCommission: commissions.pending, recent, recentReferrals, upcomingAppointments, pendingCommissions, recentActivities } });
  } catch (error) {
    console.error("[GET /api/doctors/dashboard/stats]", error);
    return NextResponse.json({ success: false, message: "Failed to load doctor dashboard." }, { status: 500 });
  }
}

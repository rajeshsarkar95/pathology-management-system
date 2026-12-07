import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { todayInLab } from "@/lib/validation";
import { getDb } from "@/lib/mongodb";
import { connectDB } from "@/lib/db";
import { Report } from "@/lib/models/Report";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const db = await getDb();
    const today = todayInLab();
    const monthStart = `${today.slice(0, 7)}-01`;
    const startToday = new Date(`${today}T00:00:00+05:30`);
    const startTomorrow = new Date(startToday.getTime() + 24 * 60 * 60 * 1000);
    const startMonth = new Date(`${monthStart}T00:00:00+05:30`);
    const [summaryRows, recentPatients] = await Promise.all([
      db.collection("patients").aggregate([
        {
          $addFields: {
            registrationDate: {
              $convert: { input: "$registeredAt", to: "date", onError: null, onNull: null },
            },
          },
        },
        {
          $group: {
            _id: null,
            totalPatients: { $sum: 1 },
            malePatients: { $sum: { $cond: [{ $eq: ["$gender", "Male"] }, 1, 0] } },
            femalePatients: { $sum: { $cond: [{ $eq: ["$gender", "Female"] }, 1, 0] } },
            newToday: { $sum: { $cond: [{ $and: [{ $gte: ["$registrationDate", startToday] }, { $lt: ["$registrationDate", startTomorrow] }] }, 1, 0] } },
            newThisMonth: { $sum: { $cond: [{ $gte: ["$registrationDate", startMonth] }, 1, 0] } },
          },
        },
      ]).toArray(),
      db.collection("patients").find({}, { projection: { _id: 0, id: 1, firstName: 1, lastName: 1, registeredAt: 1 } }).sort({ registeredAt: -1 }).limit(5).toArray(),
    ]);

    await connectDB();
    const [returningIds, unpaidRows] = await Promise.all([
      Report.distinct("patientId"),
      Report.aggregate([
        { $project: { balance: { $max: [0, { $subtract: [{ $ifNull: ["$amount", 0] }, { $ifNull: ["$paidAmount", 0] }] }] } } },
        { $group: { _id: null, outstandingBalance: { $sum: "$balance" } } },
      ]),
    ]);
    const summary = summaryRows[0] || { totalPatients: 0, malePatients: 0, femalePatients: 0, newToday: 0, newThisMonth: 0 };
    return NextResponse.json({
      success: true,
      data: {
        ...summary,
        returningPatients: returningIds.length,
        outstandingBalance: Number(unpaidRows[0]?.outstandingBalance || 0),
        recentlyRegistered: recentPatients,
      },
    });
  } catch (error) {
    console.error("GET patient analytics", error);
    return NextResponse.json({ success: false, message: "Failed to load patient analytics" }, { status: 500 });
  }
}

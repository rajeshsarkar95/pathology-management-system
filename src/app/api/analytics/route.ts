import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { Report } from "@/lib/models/Report";
import { Appointment } from "@/lib/models/Appointment";
import { Doctor } from "@/lib/models/DoctorModel";
import type {
  BranchPerformance,
  CriticalAlert,
  DashboardAnalyticsResponse,
  RecentActivity,
  RejectionReason,
  RevenuePoint,
  TestAnalyticsItem,
} from "@/types/analytics";

export const dynamic = "force-dynamic";

const REJECTION_COLORS = ["#ef4444", "#f59e0b", "#3b82f6", "#8b5cf6", "#64748b"];

function toYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateRange(searchParams: URLSearchParams): { from: string; to: string; days: number } {
  const now = new Date();
  const defaultTo = toYmd(now);
  const defaultFromDate = new Date(now);
  defaultFromDate.setUTCDate(defaultFromDate.getUTCDate() - 29);
  const defaultFrom = toYmd(defaultFromDate);

  const rawFrom = searchParams.get("from") || defaultFrom;
  const rawTo = searchParams.get("to") || defaultTo;
  const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

  let from = isYmd(rawFrom) ? rawFrom : defaultFrom;
  let to = isYmd(rawTo) ? rawTo : defaultTo;
  if (from > to) [from, to] = [to, from];

  const msPerDay = 86_400_000;
  const fromTime = new Date(`${from}T00:00:00Z`).getTime();
  const toTime = new Date(`${to}T00:00:00Z`).getTime();
  const days = Math.max(1, Math.min(366, Math.round((toTime - fromTime) / msPerDay) + 1));

  return { from, to, days };
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const { payload } = auth;
  const isAdmin = payload.role === "admin";

  try {
    const { searchParams } = req.nextUrl;
    const { from, to, days } = parseDateRange(searchParams);
    const branch = (searchParams.get("branch") || "all").trim();

    const now = new Date();
    const todayStr = toYmd(now);
    const monthStartStr = `${todayStr.slice(0, 7)}-01`;
    const todayStart = new Date(`${todayStr}T00:00:00.000Z`);
    const todayEnd = new Date(`${todayStr}T23:59:59.999Z`);

    await connectDB();
    const db = await getDb();

    const patientsCol = db.collection("patients");
    const homeCol = db.collection("home_collections");
    const expensesCol = db.collection("expenses");

    const branchReportFilter = branch !== "all" ? { branch } : {};
    const branchRangeReportFilter = {
      ...branchReportFilter,
      collectionDate: { $gte: from, $lte: to },
      ...(isAdmin ? {} : { patientId: payload.patientId }),
    };
    const branchHomeRangeFilter = {
      ...(branch !== "all" ? { branch } : {}),
      date: { $gte: from, $lte: to },
    };
    const branchApptRangeFilter = {
      ...(branch !== "all" ? { branch } : {}),
      preferredDate: { $gte: from, $lte: to },
    };
    const branchExpenseRangeFilter = {
      ...(branch !== "all" ? { branch } : {}),
      date: { $gte: from, $lte: to },
    };

    const reportScopeFilter = isAdmin ? branchReportFilter : { ...branchReportFilter, patientId: payload.patientId };

    const [
      userPatients,
      directPatients,
      todayUsers,
      todayDirectPatients,
      doctorsCount,
      distinctPhlebotomists,
      reportsInRange,
      pendingSamplesHome,
      pendingSamplesAppt,
      todayHomeCount,
      todayApptCount,
      testsInProgress,
      reportsPending,
      reportsCompleted,
      reportsApproved,
      reportsDelivered,
      reportDocsRange,
      homeDocsRange,
      apptDocsRange,
      expenseDocsRange,
      recentPatients,
      recentUsers,
      recentHome,
      recentAppts,
      recentReportsAll,
      recentExpenses,
      allReportsMonth,
      allHomeMonth,
      allApptMonth,
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      patientsCol.countDocuments(),
      User.countDocuments({ role: "patient", createdAt: { $gte: todayStart, $lte: todayEnd } }),
      patientsCol.countDocuments({ registeredAt: { $gte: todayStart.toISOString(), $lte: todayEnd.toISOString() } }),
      Doctor.countDocuments({ isActive: { $ne: false } }),
      homeCol.distinct("phlebotomist", { phlebotomist: { $nin: ["", "Unassigned"] } }),
      Report.countDocuments(branchRangeReportFilter),
      homeCol.countDocuments({
        ...(branch !== "all" ? { branch } : {}),
        status: { $in: ["Scheduled", "On the way"] },
      }),
      Appointment.countDocuments({
        ...(branch !== "all" ? { branch } : {}),
        status: { $in: ["booked", "confirmed"] },
      }),
      homeCol.countDocuments({
        ...(branch !== "all" ? { branch } : {}),
        date: todayStr,
        status: { $ne: "Cancelled" },
      }),
      Appointment.countDocuments({
        ...(branch !== "all" ? { branch } : {}),
        preferredDate: todayStr,
        status: { $ne: "cancelled" },
      }),
      Report.countDocuments({ ...reportScopeFilter, status: "processing" }),
      Report.countDocuments({ ...reportScopeFilter, status: "pending" }),
      Report.countDocuments({ ...reportScopeFilter, status: "completed" }),
      Report.countDocuments({ ...reportScopeFilter, approved: true }),
      Report.countDocuments({ ...reportScopeFilter, delivered: true }),
      Report.find(branchRangeReportFilter).lean(),
      homeCol.find(branchHomeRangeFilter, { projection: { _id: 0 } }).toArray(),
      Appointment.find(branchApptRangeFilter).lean(),
      expensesCol.find(branchExpenseRangeFilter, { projection: { _id: 0 } }).toArray(),
      isAdmin
        ? patientsCol.find({}, { projection: { _id: 0 } }).sort({ registeredAt: -1 }).limit(4).toArray()
        : Promise.resolve([]),
      isAdmin
        ? User.find({ role: "patient" }).select("name patientId createdAt").sort({ createdAt: -1 }).limit(4).lean()
        : Promise.resolve([]),
      homeCol
        .find(branch !== "all" ? { branch } : {}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),
      Appointment.find(branch !== "all" ? { branch } : {})
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
      Report.find(reportScopeFilter).sort({ createdAt: -1 }).limit(20).lean(),
      expensesCol
        .find(branch !== "all" ? { branch } : {}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),
      Report.find({ ...reportScopeFilter, collectionDate: { $gte: monthStartStr, $lte: todayStr } }).lean(),
      homeCol
        .find({ ...(branch !== "all" ? { branch } : {}), date: { $gte: monthStartStr, $lte: todayStr } }, { projection: { _id: 0 } })
        .toArray(),
      Appointment.find({ ...(branch !== "all" ? { branch } : {}), preferredDate: { $gte: monthStartStr, $lte: todayStr } }).lean(),
    ]);

    type ReportDoc = {
      reportId?: string;
      patientId?: string;
      patientName?: string;
      testName?: string;
      testCategory?: string;
      status?: string;
      collectionDate?: string;
      doctor?: string;
      branch?: string;
      amount?: number;
      paidAmount?: number;
      paymentStatus?: string;
      paymentMethod?: string;
      approved?: boolean;
      delivered?: boolean;
      rejected?: boolean;
      rejectionReason?: string;
      parameters?: Array<{
        name?: string;
        value?: string;
        unit?: string;
        normalRange?: string;
        status?: string;
        critical?: boolean;
      }>;
      createdAt?: Date;
      updatedAt?: Date;
    };

    const reports = reportDocsRange as ReportDoc[];
    const monthReports = allReportsMonth as ReportDoc[];

    const collectedHomeCount = homeDocsRange.filter((h) => h.status === "Collected").length;
    const completedApptCount = apptDocsRange.filter((a) => a.status === "completed").length;

    const totalPatients = userPatients + directPatients;
    const todaysRegistrations = todayUsers + todayDirectPatients;
    const todaysSampleCollections = todayHomeCount + todayApptCount;
    const totalTestsConducted = reportsInRange + collectedHomeCount + completedApptCount;
    const pendingSamples = pendingSamplesHome + pendingSamplesAppt;

    // Revenue & Outstanding calculations strictly from DB docs
    let todaysRevenue = 0;
    let monthlyRevenue = 0;
    let outstandingPayments = 0;
    let outstandingInvoices = 0;

    const addFinancials = (
      dateStr: string | undefined,
      amount: number | undefined,
      paidAmount: number | undefined,
      paymentStatus: string | undefined,
      target: "range" | "month"
    ) => {
      const amt = Number(amount || 0);
      const paid =
        paymentStatus === "paid"
          ? Math.max(amt, Number(paidAmount || 0))
          : Number(paidAmount || 0);
      if (target === "month") {
        monthlyRevenue += paid;
        if (dateStr === todayStr) todaysRevenue += paid;
      } else {
        const due = Math.max(0, amt - paid);
        if (due > 0 || paymentStatus === "pending" || paymentStatus === "partial") {
          outstandingPayments += due;
          outstandingInvoices += 1;
        }
      }
    };

    for (const r of monthReports) {
      addFinancials(r.collectionDate, r.amount, r.paidAmount, r.paymentStatus, "month");
    }
    for (const h of allHomeMonth) {
      if (h.status !== "Cancelled") {
        addFinancials(
          h.date as string | undefined,
          h.amount as number | undefined,
          h.paidAmount as number | undefined,
          h.paymentStatus as string | undefined,
          "month"
        );
      }
    }
    for (const a of allApptMonth) {
      if (a.status !== "cancelled") {
        addFinancials(
          a.preferredDate as string | undefined,
          a.amount as number | undefined,
          a.paidAmount as number | undefined,
          a.paymentStatus as string | undefined,
          "month"
        );
      }
    }

    for (const r of reports) {
      addFinancials(r.collectionDate, r.amount, r.paidAmount, r.paymentStatus, "range");
    }
    for (const h of homeDocsRange) {
      if (h.status !== "Cancelled") {
        addFinancials(
          h.date as string | undefined,
          h.amount as number | undefined,
          h.paidAmount as number | undefined,
          h.paymentStatus as string | undefined,
          "range"
        );
      }
    }
    for (const a of apptDocsRange) {
      if (a.status !== "cancelled") {
        addFinancials(
          a.preferredDate as string | undefined,
          a.amount as number | undefined,
          a.paidAmount as number | undefined,
          a.paymentStatus as string | undefined,
          "range"
        );
      }
    }

    const totalExpenses = expenseDocsRange.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    // Payment method breakdown from reports in range
    const pmTotals: Record<string, number> = {
      UPI: 0,
      Cash: 0,
      Card: 0,
      Corporate: 0,
    };
    for (const r of reports) {
      const m = r.paymentMethod && pmTotals[r.paymentMethod] !== undefined ? r.paymentMethod : "UPI";
      const paid = r.paymentStatus === "paid" ? Number(r.amount || 0) : Number(r.paidAmount || 0);
      pmTotals[m] += paid;
    }
    const pmSum = Object.values(pmTotals).reduce((a, b) => a + b, 0);
    const paymentBreakdown = Object.entries(pmTotals).map(([method, amount]) => ({
      method,
      amount,
      share: pmSum > 0 ? Math.round((amount / pmSum) * 100) : 0,
    }));

    // Revenue time series grouped by date
    const dayMap = new Map<string, { revenue: number; expenses: number; tests: number }>();
    const ensureDay = (d: string) => {
      if (!dayMap.has(d)) dayMap.set(d, { revenue: 0, expenses: 0, tests: 0 });
      return dayMap.get(d)!;
    };

    for (const r of reports) {
      const d = r.collectionDate || (r.createdAt ? toYmd(new Date(r.createdAt)) : todayStr);
      const bucket = ensureDay(d);
      bucket.tests += 1;
      bucket.revenue += r.paymentStatus === "paid" ? Number(r.amount || 0) : Number(r.paidAmount || 0);
    }
    for (const h of homeDocsRange) {
      if (h.status === "Cancelled") continue;
      const d = (h.date as string) || todayStr;
      const bucket = ensureDay(d);
      if (h.status === "Collected") bucket.tests += 1;
      bucket.revenue += h.paymentStatus === "paid" ? Number(h.amount || 0) : Number(h.paidAmount || 0);
    }
    for (const a of apptDocsRange) {
      if (a.status === "cancelled") continue;
      const d = (a.preferredDate as string) || todayStr;
      const bucket = ensureDay(d);
      if (a.status === "completed") bucket.tests += 1;
      bucket.revenue += a.paymentStatus === "paid" ? Number(a.amount || 0) : Number(a.paidAmount || 0);
    }
    for (const e of expenseDocsRange) {
      const d = (e.date as string) || todayStr;
      const bucket = ensureDay(d);
      bucket.expenses += Number(e.amount || 0);
    }

    const revenueSeries: RevenuePoint[] = Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([iso, vals]) => ({
        label: new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),
        date: iso,
        revenue: vals.revenue,
        expenses: vals.expenses,
        profit: vals.revenue - vals.expenses,
        tests: vals.tests,
      }));

    // Branch-wise performance strictly from DB records
    const branchMap = new Map<
      string,
      {
        tests: number;
        collections: number;
        revenue: number;
        expenses: number;
        rejected: number;
        tatSum: number;
        tatCount: number;
      }
    >();
    const ensureBranch = (name: string) => {
      const key = name || "Dehradun Main Lab";
      if (!branchMap.has(key)) {
        branchMap.set(key, {
          tests: 0,
          collections: 0,
          revenue: 0,
          expenses: 0,
          rejected: 0,
          tatSum: 0,
          tatCount: 0,
        });
      }
      return branchMap.get(key)!;
    };

    for (const r of reports) {
      const b = ensureBranch(r.branch || "Dehradun Main Lab");
      b.tests += 1;
      b.revenue += r.paymentStatus === "paid" ? Number(r.amount || 0) : Number(r.paidAmount || 0);
      if (r.rejected) b.rejected += 1;
      if (r.createdAt && r.updatedAt && r.status === "completed") {
        const hrs = Math.max(
          0.5,
          (new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime()) / 3_600_000
        );
        b.tatSum += hrs;
        b.tatCount += 1;
      }
    }
    for (const h of homeDocsRange) {
      const b = ensureBranch((h.branch as string) || "Dehradun Main Lab");
      if (h.status === "Collected") b.collections += 1;
      if (h.status === "Cancelled") b.rejected += 1;
      b.revenue += h.paymentStatus === "paid" ? Number(h.amount || 0) : Number(h.paidAmount || 0);
    }
    for (const a of apptDocsRange) {
      const b = ensureBranch((a.branch as string) || "Dehradun Main Lab");
      if (a.status === "completed") b.collections += 1;
      if (a.status === "cancelled") b.rejected += 1;
      b.revenue += a.paymentStatus === "paid" ? Number(a.amount || 0) : Number(a.paidAmount || 0);
    }
    for (const e of expenseDocsRange) {
      const b = ensureBranch((e.branch as string) || "Dehradun Main Lab");
      b.expenses += Number(e.amount || 0);
    }

    const branchPerformance: BranchPerformance[] = Array.from(branchMap.entries()).map(
      ([name, stats]) => {
        const totalSamplesBranch = Math.max(1, stats.tests + stats.collections);
        return {
          branchId: name,
          name,
          city: name.split(" ")[0] || "Lab",
          testsConducted: stats.tests,
          sampleCollections: stats.collections,
          revenue: stats.revenue,
          expenses: stats.expenses,
          avgTatHours: stats.tatCount > 0 ? Number((stats.tatSum / stats.tatCount).toFixed(1)) : 0,
          rejectionRate: Number(((stats.rejected / totalSamplesBranch) * 100).toFixed(1)),
          activeDoctors: doctorsCount,
          activeTechnicians: distinctPhlebotomists.length,
        };
      }
    );

    // Test-wise analytics strictly from DB reports
    const testMap = new Map<
      string,
      {
        category: string;
        count: number;
        revenue: number;
        tatSum: number;
        tatCount: number;
        abnormalCount: number;
      }
    >();
    for (const r of reports) {
      const name = r.testName || "Diagnostic Test";
      if (!testMap.has(name)) {
        testMap.set(name, {
          category: r.testCategory || "other",
          count: 0,
          revenue: 0,
          tatSum: 0,
          tatCount: 0,
          abnormalCount: 0,
        });
      }
      const entry = testMap.get(name)!;
      entry.count += 1;
      entry.revenue += r.paymentStatus === "paid" ? Number(r.amount || 0) : Number(r.paidAmount || 0);
      if (r.createdAt && r.updatedAt && r.status === "completed") {
        const hrs = Math.max(
          0.5,
          (new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime()) / 3_600_000
        );
        entry.tatSum += hrs;
        entry.tatCount += 1;
      }
      if (Array.isArray(r.parameters) && r.parameters.some((p) => p.status === "high" || p.status === "low")) {
        entry.abnormalCount += 1;
      }
    }

    const testAnalytics: TestAnalyticsItem[] = Array.from(testMap.entries())
      .map(([testName, stats]) => ({
        testName,
        category: stats.category,
        count: stats.count,
        revenue: stats.revenue,
        avgTatHours: stats.tatCount > 0 ? Number((stats.tatSum / stats.tatCount).toFixed(1)) : 0,
        abnormalRate: stats.count > 0 ? Number(((stats.abnormalCount / stats.count) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Sample rejection statistics strictly from DB
    const rejectionReasonsMap = new Map<string, number>();
    let rejectedSamples = 0;
    for (const r of reports) {
      if (r.rejected) {
        rejectedSamples += 1;
        const reason = r.rejectionReason || "Lab Sample Issue";
        rejectionReasonsMap.set(reason, (rejectionReasonsMap.get(reason) || 0) + 1);
      }
    }
    for (const h of homeDocsRange) {
      if (h.status === "Cancelled") {
        rejectedSamples += 1;
        const reason = (h.rejectionReason as string) || "Collection Cancelled";
        rejectionReasonsMap.set(reason, (rejectionReasonsMap.get(reason) || 0) + 1);
      }
    }
    const totalSamples = reports.length + homeDocsRange.length;
    const rejectionRate =
      totalSamples > 0 ? Number(((rejectedSamples / totalSamples) * 100).toFixed(2)) : 0;

    const reasons: RejectionReason[] = Array.from(rejectionReasonsMap.entries()).map(
      ([reason, count], idx) => ({
        reason,
        count,
        percentage: rejectedSamples > 0 ? Math.round((count / rejectedSamples) * 100) : 0,
        color: REJECTION_COLORS[idx % REJECTION_COLORS.length],
      })
    );

    // Critical result alerts strictly from DB Report abnormal parameters
    const criticalAlerts: CriticalAlert[] = [];
    for (const r of recentReportsAll as ReportDoc[]) {
      if (!Array.isArray(r.parameters)) continue;
      for (const p of r.parameters) {
        if (p.status === "high" || p.status === "low") {
          criticalAlerts.push({
            id: `${r.reportId || "RPT"}-${p.name || "param"}`,
            reportId: r.reportId || "-",
            patientId: r.patientId || "-",
            patientName: r.patientName || "Patient",
            testName: r.testName || "Test",
            parameter: p.name || "Parameter",
            value: `${p.value || "-"} ${p.unit || ""}`.trim(),
            normalRange: p.normalRange || "-",
            severity: p.critical ? "critical" : p.status === "high" ? "high" : "low",
            branch: r.branch || "Dehradun Main Lab",
            doctor: r.doctor || "Pending",
            notified: Boolean(r.delivered || r.approved),
            timestamp: r.collectionDate || (r.createdAt ? toYmd(new Date(r.createdAt)) : todayStr),
          });
        }
      }
    }

    // Recent activities strictly from DB documents
    const activityItems: Array<RecentActivity & { sortAt: number }> = [];

    for (const r of (recentReportsAll as ReportDoc[]).slice(0, 6)) {
      const ts = r.createdAt ? new Date(r.createdAt).getTime() : Date.now();
      const type: RecentActivity["type"] = r.delivered
        ? "delivery"
        : r.approved
        ? "approval"
        : "report";
      activityItems.push({
        id: `rpt-${r.reportId}`,
        type,
        title: r.delivered
          ? `Report Delivered (${r.reportId})`
          : r.approved
          ? `Report Approved (${r.reportId})`
          : `Report ${r.status === "completed" ? "Completed" : "Created"} (${r.reportId})`,
        description: `${r.patientName} — ${r.testName}`,
        actor: r.doctor || "Lab Staff",
        branch: r.branch || "Dehradun Main Lab",
        time: r.collectionDate || toYmd(new Date(ts)),
        sortAt: ts,
      });
    }

    for (const p of recentPatients) {
      const ts = p.registeredAt ? new Date(String(p.registeredAt)).getTime() : 0;
      activityItems.push({
        id: `pat-${p.id}`,
        type: "registration",
        title: `Patient Registered (${p.id})`,
        description: `${p.firstName} ${p.lastName}`,
        actor: "Front Desk",
        branch: (p.city as string) || "Dehradun Main Lab",
        time: String(p.registeredAt || "").slice(0, 10) || todayStr,
        sortAt: ts,
      });
    }

    for (const u of recentUsers as Array<{ _id: unknown; name: string; patientId: string; createdAt?: Date }>) {
      const ts = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      activityItems.push({
        id: `usr-${String(u._id)}`,
        type: "registration",
        title: `Online Account Registered (${u.patientId})`,
        description: u.name,
        actor: "Patient Portal",
        branch: "Online",
        time: u.createdAt ? toYmd(new Date(u.createdAt)) : todayStr,
        sortAt: ts,
      });
    }

    for (const h of recentHome) {
      const ts = h.createdAt ? new Date(String(h.createdAt)).getTime() : 0;
      activityItems.push({
        id: `hsc-${h.id}`,
        type: "collection",
        title: `Home Collection ${h.status} (${h.id})`,
        description: `${h.patientName} — ${Array.isArray(h.tests) ? h.tests.join(", ") : ""}`,
        actor: (h.phlebotomist as string) || "Unassigned",
        branch: (h.branch as string) || "Dehradun Main Lab",
        time: `${h.date || todayStr} ${h.slot || ""}`.trim(),
        sortAt: ts,
      });
    }

    for (const a of recentAppts as unknown as Array<{
      _id: unknown;
      patientName: string;
      testType: string;
      status: string;
      preferredDate: string;
      branch?: string;
      createdAt?: Date;
    }>) {
      const ts = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      activityItems.push({
        id: `appt-${String(a._id)}`,
        type: "collection",
        title: `Appointment ${a.status}`,
        description: `${a.patientName} — ${a.testType}`,
        actor: "Booking Desk",
        branch: a.branch || "Dehradun Main Lab",
        time: a.preferredDate,
        sortAt: ts,
      });
    }

    for (const e of recentExpenses) {
      const ts = e.createdAt ? new Date(String(e.createdAt)).getTime() : 0;
      activityItems.push({
        id: `exp-${e.id}`,
        type: "payment",
        title: `Expense Logged (${e.category})`,
        description: `${e.description} — ₹${e.amount}`,
        actor: "Accounts",
        branch: (e.branch as string) || "Dehradun Main Lab",
        time: (e.date as string) || todayStr,
        sortAt: ts,
      });
    }

    const recentActivities: RecentActivity[] = activityItems
      .sort((a, b) => b.sortAt - a.sortAt)
      .slice(0, 12)
      .map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        description: item.description,
        actor: item.actor,
        branch: item.branch,
        time: item.time,
      }));

    const data: DashboardAnalyticsResponse = {
      range: { from, to, branch, days },
      source: "live",
      kpis: {
        totalPatients,
        totalTestsConducted,
        todaysRegistrations,
        todaysSampleCollections,
        pendingSamples,
        testsInProgress,
        reportsPending,
        reportsCompleted,
        reportsApproved,
        reportsDelivered,
        todaysRevenue,
        monthlyRevenue,
        outstandingPayments,
        outstandingInvoices,
        totalExpenses,
        activeDoctors: doctorsCount,
        activeTechnicians: distinctPhlebotomists.length,
      },
      paymentBreakdown,
      branchPerformance,
      testAnalytics,
      revenueSeries,
      sampleRejections: {
        totalSamples,
        rejectedSamples,
        rejectionRate,
        reasons,
      },
      criticalAlerts: criticalAlerts.slice(0, 10),
      recentActivities,
    };

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("GET /api/analytics", err);
    return NextResponse.json(
      { success: false, message: "Failed to load dashboard analytics" },
      { status: 500 }
    );
  }
}

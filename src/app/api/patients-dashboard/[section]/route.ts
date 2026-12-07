import { NextRequest, NextResponse } from "next/server";
import type { Document } from "mongodb";
import type { PipelineStage } from "mongoose";
import { connectDB } from "@/lib/db";
import { getDb, escapeRegex } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { todayInLab } from "@/lib/validation";
import { Report } from "@/lib/models/Report";
import { Appointment } from "@/lib/models/Appointment";
import HomeCollection from "@/lib/models/HomeCollection";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ section: string }> };
type DateRange = { from: string; to: string };

const sections = new Set([
  "overview", "total-patients", "todays-patients", "new-patients", "returning-patients",
  "male-patients", "female-patients", "corporate-patients", "outstanding-payments",
  "recent-registrations", "recent-visits", "growth-analytics", "statistics",
]);
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
const shiftDate = (value: string, days: number) => {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const localStart = (value: string) => new Date(`${value}T00:00:00+05:30`);
const localEndExclusive = (value: string) => new Date(`${shiftDate(value, 1)}T00:00:00+05:30`);

function requestRange(params: URLSearchParams, defaults: DateRange): DateRange {
  const rawFrom = params.get("from") || defaults.from;
  const rawTo = params.get("to") || defaults.to;
  let from = isDate(rawFrom) ? rawFrom : defaults.from;
  let to = isDate(rawTo) ? rawTo : defaults.to;
  if (from > to) [from, to] = [to, from];
  const earliestAllowed = shiftDate(to, -365);
  if (from < earliestAllowed) from = earliestAllowed;
  return { from, to };
}

function pageOptions(params: URLSearchParams) {
  return {
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(params.get("limit") || "20", 10) || 20)),
    search: (params.get("search") || "").trim().slice(0, 100),
  };
}

function registrationDateExpression() {
  return { $convert: { input: "$registeredAt", to: "date", onError: null, onNull: null } };
}
function reportPaidExpression() {
  return { $cond: [{ $eq: ["$paymentStatus", "paid"] }, { $ifNull: ["$amount", 0] }, { $ifNull: ["$paidAmount", 0] }] };
}
function reportBalanceExpression() {
  return { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 0, { $max: [0, { $subtract: [{ $ifNull: ["$amount", 0] }, { $ifNull: ["$paidAmount", 0] }] }] }] };
}

async function patientSummary(db: Awaited<ReturnType<typeof getDb>>) {
  const today = todayInLab();
  const yesterday = shiftDate(today, -1);
  const reportingStart = shiftDate(today, -29);
  const previousPeriodStart = shiftDate(today, -59);
  const previousPeriodEnd = shiftDate(today, -30);
  const [aggregates] = await db.collection("patients").aggregate([
    { $addFields: { __registeredAt: registrationDateExpression() } },
    { $group: {
      _id: null,
      totalPatients: { $sum: 1 },
      malePatients: { $sum: { $cond: [{ $eq: ["$gender", "Male"] }, 1, 0] } },
      femalePatients: { $sum: { $cond: [{ $eq: ["$gender", "Female"] }, 1, 0] } },
      otherGenderPatients: { $sum: { $cond: [{ $eq: ["$gender", "Other"] }, 1, 0] } },
      corporatePatients: { $sum: { $cond: [{ $eq: ["$patientCategory", "Corporate"] }, 1, 0] } },
      today: { $sum: { $cond: [{ $and: [{ $gte: ["$__registeredAt", localStart(today)] }, { $lt: ["$__registeredAt", localEndExclusive(today)] }] }, 1, 0] } },
      yesterday: { $sum: { $cond: [{ $and: [{ $gte: ["$__registeredAt", localStart(yesterday)] }, { $lt: ["$__registeredAt", localEndExclusive(yesterday)] }] }, 1, 0] } },
      newPeriod: { $sum: { $cond: [{ $and: [{ $gte: ["$__registeredAt", localStart(reportingStart)] }, { $lt: ["$__registeredAt", localEndExclusive(today)] }] }, 1, 0] } },
      previousPeriod: { $sum: { $cond: [{ $and: [{ $gte: ["$__registeredAt", localStart(previousPeriodStart)] }, { $lt: ["$__registeredAt", localEndExclusive(previousPeriodEnd)] }] }, 1, 0] } },
    } },
  ]).toArray();

  await connectDB();
  const [reportPatients, collectionPatients, appointmentPatients, balances] = await Promise.all([
    Report.aggregate([{ $group: { _id: "$patientId", count: { $sum: 1 } } }, { $match: { count: { $gte: 2 } } }]).exec(),
    HomeCollection.aggregate([{ $match: { patientId: { $ne: "" } } }, { $group: { _id: "$patientId", count: { $sum: 1 } } }, { $match: { count: { $gte: 2 } } }]).exec(),
    Appointment.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: "$phone", count: { $sum: 1 } } }, { $match: { count: { $gte: 2 } } }]).exec(),
    Report.aggregate([
      { $match: { rejected: { $ne: true } } },
      { $group: {
        _id: "$patientId",
        balance: { $sum: reportBalanceExpression() },
        unpaidReports: { $sum: { $cond: [{ $and: [{ $gt: [reportBalanceExpression(), 0] }, { $lte: [reportPaidExpression(), 0] }] }, 1, 0] } },
        partialReports: { $sum: { $cond: [{ $and: [{ $gt: [reportBalanceExpression(), 0] }, { $gt: [reportPaidExpression(), 0] }] }, 1, 0] } },
      } },
      { $match: { balance: { $gt: 0 } } },
      { $group: { _id: null, outstandingBalance: { $sum: "$balance" }, patientsWithDues: { $sum: 1 }, unpaidPatients: { $sum: { $cond: [{ $gt: ["$unpaidReports", 0] }, 1, 0] } }, partialPatients: { $sum: { $cond: [{ $gt: ["$partialReports", 0] }, 1, 0] } } } },
    ]).exec(),
  ]);
  const returningIds = Array.from(new Set([...reportPatients.map((item: { _id: string }) => item._id), ...collectionPatients.map((item: { _id: string }) => item._id)].filter((id): id is string => typeof id === "string" && Boolean(id))));
  const returningPhones = appointmentPatients.map((item: { _id: string }) => item._id).filter((phone): phone is string => typeof phone === "string" && Boolean(phone));
  const returningFilter: Document[] = [];
  if (returningIds.length) returningFilter.push({ id: { $in: returningIds } });
  if (returningPhones.length) returningFilter.push({ phone: { $in: returningPhones } });
  const returningPatients = returningFilter.length
    ? await db.collection("patients").countDocuments({ $or: returningFilter })
    : 0;
  const s = aggregates || {};
  const due = balances[0] || {};
  return {
    totalPatients: s.totalPatients || 0,
    todayPatients: s.today || 0,
    yesterdayPatients: s.yesterday || 0,
    newPatients: s.newPeriod || 0,
    previousPeriodPatients: s.previousPeriod || 0,
    returningPatients,
    malePatients: s.malePatients || 0,
    femalePatients: s.femalePatients || 0,
    otherGenderPatients: s.otherGenderPatients || 0,
    corporatePatients: s.corporatePatients || 0,
    individualPatients: Math.max(0, (s.totalPatients || 0) - (s.corporatePatients || 0)),
    outstandingBalance: Number(due.outstandingBalance || 0),
    patientsWithDues: due.patientsWithDues || 0,
    unpaidPatients: due.unpaidPatients || 0,
    partiallyPaidPatients: due.partialPatients || 0,
    returningIds,
    returningPhones,
  };
}

async function loadPatientRows(
  db: Awaited<ReturnType<typeof getDb>>,
  filter: Document,
  params: URLSearchParams,
  range?: DateRange,
) {
  const { page, limit, search } = pageOptions(params);
  const query: Document = { ...filter };
  if (range) query.__registeredAt = { $gte: localStart(range.from), $lt: localEndExclusive(range.to) };
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: "i" };
    query.$and = [
      ...(Array.isArray(query.$and) ? query.$and : []),
      { $or: [{ id: rx }, { firstName: rx }, { lastName: rx }, { phone: rx }, { email: rx }, { city: rx }, { "corporate.companyName": rx }] },
    ];
  }
  const [result] = await db.collection("patients").aggregate([
    { $addFields: { __registeredAt: registrationDateExpression() } },
    { $match: query },
    { $sort: { __registeredAt: -1, id: 1 } },
    { $facet: {
      rows: [
        { $skip: (page - 1) * limit }, { $limit: limit },
        { $project: {
          _id: 0, id: 1, firstName: 1, lastName: 1, dob: 1, gender: 1, phone: 1, email: 1, city: 1,
          patientCategory: { $ifNull: ["$patientCategory", "Individual"] },
          companyName: "$corporate.companyName",
          corporateId: "$corporate.corporateId",
          employeeId: "$corporate.employeeId",
          corporate: 1, referringDoctor: 1, registeredAt: "$__registeredAt",
        } },
      ],
      total: [{ $count: "value" }],
    } },
  ]).toArray();
  const rows = result?.rows || [];
  return { rows, meta: { total: result?.total?.[0]?.value || 0, page, limit, totalPages: Math.max(1, Math.ceil((result?.total?.[0]?.value || 0) / limit)) } };
}

async function loadReturningRows(db: Awaited<ReturnType<typeof getDb>>, summary: Awaited<ReturnType<typeof patientSummary>>, params: URLSearchParams) {
  const clauses: Document[] = [];
  if (summary.returningIds.length) clauses.push({ id: { $in: summary.returningIds } });
  if (summary.returningPhones.length) clauses.push({ phone: { $in: summary.returningPhones } });
  if (!clauses.length) {
    const { page, limit } = pageOptions(params);
    return { rows: [], meta: { total: 0, page, limit, totalPages: 1 } };
  }
  const result = await loadPatientRows(db, { $or: clauses }, params);
  const ids = result.rows.map((row: { id: string }) => row.id);
  const phones = result.rows.map((row: { phone: string }) => row.phone);
  const [testCounts, collections, appointments] = await Promise.all([
    Report.aggregate([{ $match: { patientId: { $in: ids } } }, { $group: { _id: "$patientId", count: { $sum: 1 }, latestTest: { $max: "$collectionDate" } } }]).exec(),
    HomeCollection.find({ $or: [{ patientId: { $in: ids } }, { phone: { $in: phones } }] }).select("patientId phone date").lean(),
    Appointment.find({ phone: { $in: phones }, status: { $ne: "cancelled" } }).select("phone preferredDate").lean(),
  ]);
  const testMap = new Map(testCounts.map((item: { _id: string; count: number; latestTest?: string }) => [item._id, item]));
  const visitMap = new Map<string, string[]>();
  for (const visit of [...collections.map((v) => ({ phone: v.phone, date: v.date })), ...appointments.map((v) => ({ phone: v.phone, date: v.preferredDate }))]) {
    if (!visit.phone) continue;
    const list = visitMap.get(visit.phone) || [];
    list.push(visit.date);
    visitMap.set(visit.phone, list);
  }
  const rows = result.rows.map((patient: { id: string; phone: string }) => {
    const dates = (visitMap.get(patient.phone) || []).sort().reverse();
    const tests = testMap.get(patient.id) as { count?: number; latestTest?: string } | undefined;
    return { ...patient, totalVisits: dates.length, latestVisitDate: dates[0] || null, previousVisitDate: dates[1] || null, totalTests: tests?.count || 0, lastTestDate: tests?.latestTest || null };
  });
  return { ...result, rows };
}

async function enrichPatientActivity(rows: Document[]) {
  if (!rows.length) return rows;
  const ids = rows.map((row) => String(row.id || "")).filter(Boolean);
  const phones = rows.map((row) => String(row.phone || "")).filter(Boolean);
  const [tests, appointments, collections] = await Promise.all([
    Report.aggregate([{ $match: { patientId: { $in: ids } } }, { $group: { _id: "$patientId", count: { $sum: 1 }, lastTest: { $max: "$collectionDate" } } }]).exec(),
    Appointment.find({ phone: { $in: phones }, status: { $ne: "cancelled" } }).select("phone preferredDate").lean(),
    HomeCollection.find({ $or: [{ patientId: { $in: ids } }, { phone: { $in: phones } }], status: { $ne: "Cancelled" } }).select("patientId phone date").lean(),
  ]);
  const testMap = new Map(tests.map((item: { _id: string; count: number; lastTest?: string }) => [item._id, item]));
  const visitsByPhone = new Map<string, string[]>();
  for (const visit of [...appointments.map((item) => ({ phone: item.phone, date: item.preferredDate })), ...collections.map((item) => ({ phone: item.phone, date: item.date }))]) {
    if (!visit.phone) continue;
    const dates = visitsByPhone.get(visit.phone) || [];
    dates.push(visit.date);
    visitsByPhone.set(visit.phone, dates);
  }
  return rows.map((row) => {
    const dates = (visitsByPhone.get(String(row.phone || "")) || []).sort().reverse();
    const test = testMap.get(String(row.id || ""));
    return { ...row, totalVisits: dates.length, latestVisitDate: dates[0] || null, totalTests: test?.count || 0, lastTestDate: test?.lastTest || null };
  });
}

async function loadVisitRows(db: Awaited<ReturnType<typeof getDb>>, params: URLSearchParams, range: DateRange) {
  const { page, limit, search } = pageOptions(params);
  const pattern = search ? { $regex: escapeRegex(search), $options: "i" } : null;
  const appointmentMatch: Document = { preferredDate: { $gte: range.from, $lte: range.to } };
  const collectionMatch: Document = { date: { $gte: range.from, $lte: range.to } };
  if (pattern) {
    appointmentMatch.$or = [{ patientName: pattern }, { phone: pattern }, { testType: pattern }];
    collectionMatch.$or = [{ patientName: pattern }, { phone: pattern }, { id: pattern }, { tests: pattern }];
  }
  const appointmentRows: Document[] = [
    { $match: appointmentMatch },
    { $lookup: { from: "patients", let: { phone: "$phone" }, pipeline: [{ $match: { $expr: { $eq: ["$phone", "$$phone"] } } }, { $sort: { registeredAt: -1 } }, { $limit: 1 }, { $project: { id: 1, patientCategory: 1 } }], as: "patient" } },
    { $project: { _id: 0, id: { $toString: "$_id" }, patientId: { $ifNull: [{ $arrayElemAt: ["$patient.id", 0] }, ""] }, patientName: 1, phone: 1, visitDate: "$preferredDate", visitTime: "$preferredTime", visitType: "$collectionType", tests: ["$testType"], doctor: "", status: 1, paymentStatus: 1, source: { $literal: "Appointment" } } },
  ];
  const collectionRows: Document[] = [
    { $match: collectionMatch },
    { $project: { _id: 0, id: 1, patientId: 1, patientName: 1, phone: 1, visitDate: "$date", visitTime: "$slot", visitType: { $literal: "Home collection" }, tests: 1, doctor: "$phlebotomist", status: 1, paymentStatus: { $literal: "Not recorded" }, source: { $literal: "Home collection" } } },
  ];
  const [result] = await db.collection("appointments").aggregate([
    ...appointmentRows,
    { $unionWith: { coll: "home_collections", pipeline: collectionRows } },
    { $sort: { visitDate: -1, visitTime: -1 } },
    { $facet: { rows: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: "value" }] } },
  ]).toArray();
  return { rows: result?.rows || [], meta: { total: result?.total?.[0]?.value || 0, page, limit, totalPages: Math.max(1, Math.ceil((result?.total?.[0]?.value || 0) / limit)) } };
}

async function loadOutstandingRows(params: URLSearchParams) {
  const { page, limit, search } = pageOptions(params);
  const pipeline: PipelineStage[] = [
    { $match: { rejected: { $ne: true } } },
    { $group: { _id: "$patientId", reportCount: { $sum: 1 }, totalAmount: { $sum: { $ifNull: ["$amount", 0] } }, paidAmount: { $sum: reportPaidExpression() }, balance: { $sum: reportBalanceExpression() } } },
    { $match: { balance: { $gt: 0 } } },
    { $lookup: { from: "patients", localField: "_id", foreignField: "id", as: "patient" } },
    { $unwind: "$patient" },
  ];
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: "i" };
    pipeline.push({ $match: { $or: [{ "patient.id": rx }, { "patient.firstName": rx }, { "patient.lastName": rx }, { "patient.phone": rx }, { "patient.corporate.companyName": rx }] } });
  }
  pipeline.push(
    { $sort: { balance: -1, "patient.lastName": 1 } },
    { $facet: {
      rows: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { _id: 0, patientId: "$patient.id", patientName: { $concat: ["$patient.firstName", " ", "$patient.lastName"] }, phone: "$patient.phone", patientCategory: { $ifNull: ["$patient.patientCategory", "Individual"] }, companyName: "$patient.corporate.companyName", reportCount: 1, totalAmount: 1, paidAmount: 1, balance: 1 } }],
      total: [{ $count: "value" }],
    } },
  );
  const [result] = await Report.aggregate(pipeline).exec();
  const total = result?.total?.[0]?.value || 0;
  return { rows: result?.rows || [], meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

async function loadGrowth(db: Awaited<ReturnType<typeof getDb>>, range: DateRange, summary?: Awaited<ReturnType<typeof patientSummary>>) {
  const start = localStart(range.from);
  const end = localEndExclusive(range.to);
  const registrations = db.collection("patients");
  const base = [
    { $addFields: { __registeredAt: registrationDateExpression() } },
    { $match: { __registeredAt: { $gte: start, $lt: end } } },
  ];
  const [daily, monthly, weekly, quarterly, yearly, visitCounts, outstandingTrend, genderCounts, typeCounts] = await Promise.all([
    registrations.aggregate([...base, { $group: { _id: { $dateToString: { date: "$__registeredAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } }, registrations: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray(),
    registrations.aggregate([...base, { $group: { _id: { $dateToString: { date: "$__registeredAt", format: "%Y-%m", timezone: "Asia/Kolkata" } }, registrations: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray(),
    registrations.aggregate([...base, { $group: { _id: { $dateToString: { date: "$__registeredAt", format: "%G-W%V", timezone: "Asia/Kolkata" } }, registrations: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray(),
    registrations.aggregate([...base, { $group: { _id: { year: { $year: { date: "$__registeredAt", timezone: "Asia/Kolkata" } }, quarter: { $ceil: { $divide: [{ $month: { date: "$__registeredAt", timezone: "Asia/Kolkata" } }, 3] } } }, registrations: { $sum: 1 } } }, { $project: { period: { $concat: [{ $toString: "$_id.year" }, " Q", { $toString: "$_id.quarter" }] }, registrations: 1 } }, { $sort: { period: 1 } }]).toArray(),
    registrations.aggregate([...base, { $group: { _id: { $year: { date: "$__registeredAt", timezone: "Asia/Kolkata" } }, registrations: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray(),
    Promise.all([
      Appointment.aggregate([{ $match: { preferredDate: { $gte: range.from, $lte: range.to }, status: { $ne: "cancelled" } } }, { $group: { _id: "$preferredDate", visits: { $sum: 1 } } }]).exec(),
      HomeCollection.aggregate([{ $match: { date: { $gte: range.from, $lte: range.to }, status: { $ne: "Cancelled" } } }, { $group: { _id: "$date", visits: { $sum: 1 } } }]).exec(),
    ]),
    Report.aggregate([
      { $match: { rejected: { $ne: true }, createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } }, outstanding: { $sum: reportBalanceExpression() } } },
      { $sort: { _id: 1 } },
    ]).exec(),
    registrations.aggregate([...base, { $group: { _id: "$gender", patients: { $sum: 1 } } }]).toArray(),
    registrations.aggregate([...base, { $group: { _id: { $cond: [{ $eq: ["$patientCategory", "Corporate"] }, "Corporate", "Individual"] }, patients: { $sum: 1 } } }]).toArray(),
  ]);
  const visitsByDate = new Map<string, number>();
  for (const row of [...visitCounts[0], ...visitCounts[1]]) visitsByDate.set(row._id, (visitsByDate.get(row._id) || 0) + row.visits);
  const currentSummary = summary || await patientSummary(db);
  return {
    daily: daily.map((row) => ({ date: row._id, registrations: row.registrations })),
    monthly: monthly.map((row) => ({ month: row._id, registrations: row.registrations })),
    weekly: weekly.map((row) => ({ week: row._id, registrations: row.registrations })),
    quarterly: quarterly.map((row) => ({ quarter: row.period, registrations: row.registrations })),
    yearly: yearly.map((row) => ({ year: row._id, registrations: row.registrations })),
    gender: ["Male", "Female", "Other"].map((name) => ({ name, value: genderCounts.find((row) => row._id === name)?.patients || 0 })),
    patientType: ["Corporate", "Individual"].map((name) => ({ name, value: typeCounts.find((row) => row._id === name)?.patients || 0 })),
    visitTrends: Array.from(visitsByDate.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, visits]) => ({ date, visits })),
    outstandingTrend: outstandingTrend.map((row: { _id: string; outstanding: number }) => ({ date: row._id, outstanding: row.outstanding })),
    returningPatients: currentSummary.returningPatients,
    newPatients: currentSummary.newPatients,
    newVsReturning: [{ name: "Registered in last 30 days", patients: currentSummary.newPatients }, { name: "2+ visits or tests", patients: currentSummary.returningPatients }],
  };
}

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const { section: requestedSection } = await params;
  if (!sections.has(requestedSection)) return NextResponse.json({ success: false, message: "Unknown patient dashboard section" }, { status: 404 });

  try {
    const { searchParams } = req.nextUrl;
    const today = todayInLab();
    const defaultRange = requestedSection === "new-patients"
      ? { from: shiftDate(today, -29), to: today }
      : { from: today, to: today };
    const range = requestRange(searchParams, defaultRange);
    const db = await getDb();
    const [summary, recentRegistrationData] = await Promise.all([
      patientSummary(db),
      loadPatientRows(db, {}, new URLSearchParams("page=1&limit=8")),
    ]);
    const registrations = recentRegistrationData.rows;
    const stats = Object.fromEntries(Object.entries(summary).filter(([key]) => key !== "returningIds" && key !== "returningPhones")) as Record<string, number>;
    let rows: unknown[] = [];
    let meta = { total: 0, page: 1, limit: 20, totalPages: 1 };
    let analytics: Record<string, unknown> | undefined;

    switch (requestedSection) {
      case "total-patients":
        ({ rows, meta } = await loadPatientRows(db, {}, searchParams));
        break;
      case "todays-patients":
        ({ rows, meta } = await loadPatientRows(db, {}, searchParams, range));
        {
          const todayVisits = await loadVisitRows(db, new URLSearchParams(`page=1&limit=8&from=${range.from}&to=${range.to}`), range);
          analytics = { todayVisits: todayVisits.rows, todayVisitCount: todayVisits.meta.total };
        }
        break;
      case "new-patients":
        ({ rows, meta } = await loadPatientRows(db, {}, searchParams, range));
        break;
      case "recent-registrations":
        if (searchParams.has("from") || searchParams.has("to")) {
          ({ rows, meta } = await loadPatientRows(db, {}, searchParams, range));
        } else {
          ({ rows, meta } = await loadPatientRows(db, {}, searchParams));
        }
        break;
      case "male-patients":
        ({ rows, meta } = await loadPatientRows(db, { gender: "Male" }, searchParams));
        rows = await enrichPatientActivity(rows as Document[]);
        break;
      case "female-patients":
        ({ rows, meta } = await loadPatientRows(db, { gender: "Female" }, searchParams));
        rows = await enrichPatientActivity(rows as Document[]);
        break;
      case "corporate-patients":
        ({ rows, meta } = await loadPatientRows(db, { patientCategory: "Corporate" }, searchParams));
        rows = await enrichPatientActivity(rows as Document[]);
        break;
      case "returning-patients":
        ({ rows, meta } = await loadReturningRows(db, summary, searchParams));
        break;
      case "outstanding-payments":
        ({ rows, meta } = await loadOutstandingRows(searchParams));
        break;
      case "recent-visits":
        ({ rows, meta } = await loadVisitRows(db, searchParams, range));
        break;
      case "growth-analytics":
        analytics = await loadGrowth(db, range, summary);
        break;
      case "overview":
      case "statistics": {
        const [overviewTrend, recentVisits, corporateRecent, outstanding] = await Promise.all([
          loadGrowth(db, { from: shiftDate(today, -364), to: today }, summary),
          loadVisitRows(db, new URLSearchParams("page=1&limit=8"), { from: shiftDate(today, -29), to: today }),
          loadPatientRows(db, { patientCategory: "Corporate" }, new URLSearchParams("page=1&limit=5")),
          loadOutstandingRows(new URLSearchParams("page=1&limit=5")),
        ]);
        analytics = {
          ...overviewTrend,
          daily: (overviewTrend.daily as Array<Record<string, unknown>>).slice(-30),
          recentRegistrations: registrations,
          recentVisits: recentVisits.rows,
          recentCorporatePatients: corporateRecent.rows,
          outstandingPatients: outstanding.rows,
        };
        break;
      }
    }
    return NextResponse.json({ success: true, data: { stats, rows, meta, range, analytics } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET patient dashboard", error);
    return NextResponse.json({ success: false, message: "Failed to load patient dashboard data" }, { status: 500 });
  }
}

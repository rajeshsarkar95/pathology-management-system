import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/lib/models/Report";
import { requireAuth } from "@/lib/auth";
import { generateReportId } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DEFAULT_PRICES: Record<string, number> = {
  cbc: 350,
  thyroid: 650,
  liver: 750,
  kidney: 700,
  diabetes: 550,
  vitamin: 1450,
  lipid: 600,
  fullbody: 1999,
};

function inferCategory(testName: string, provided?: string): string {
  if (provided && provided.trim()) return provided.trim().toLowerCase();
  const n = testName.toLowerCase();
  if (n.includes("cbc") || n.includes("blood count")) return "cbc";
  if (n.includes("thyroid")) return "thyroid";
  if (n.includes("liver") || n.includes("lft")) return "liver";
  if (n.includes("kidney") || n.includes("kft")) return "kidney";
  if (n.includes("diabetes") || n.includes("hba1c") || n.includes("sugar")) return "diabetes";
  if (n.includes("vitamin")) return "vitamin";
  if (n.includes("lipid")) return "lipid";
  if (n.includes("full body")) return "fullbody";
  return "other";
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const { payload } = auth;

  try {
    await connectDB();
    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const branch = (searchParams.get("branch") || "").trim();
    const from = (searchParams.get("from") || "").trim();
    const to = (searchParams.get("to") || "").trim();
    const scope = searchParams.get("scope") || "";
    const patientIdParam = (searchParams.get("patientId") || "").trim();
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));

    if (scope === "all" && payload.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Forbidden: admin access required for all reports" },
        { status: 403 }
      );
    }

    const query: Record<string, unknown> = {};
    if (payload.role === "admin") {
      if (patientIdParam) query.patientId = patientIdParam;
    } else {
      query.patientId = payload.patientId;
    }

    if (status && status !== "all") query.status = status;
    if (branch && branch !== "all") query.branch = branch;

    if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const dateCond: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) dateCond.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) dateCond.$lte = to;
      query.collectionDate = dateCond;
    }

    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      query.$or = [
        { reportId: rx },
        { patientId: rx },
        { patientName: rx },
        { testName: rx },
        { doctor: rx },
        { collectionDate: rx },
      ];
    }

    const allowedSort = new Set(["createdAt", "collectionDate", "testName", "status", "reportId"]);
    const sortField = allowedSort.has(sortBy) ? sortBy : "createdAt";
    const skip = (page - 1) * limit;

    const baseScopeQuery = payload.role === "admin" ? {} : { patientId: payload.patientId };

    const [reports, total, completedCount, processingCount, pendingCount] = await Promise.all([
      Report.find(query)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments(query),
      Report.countDocuments({ ...baseScopeQuery, status: "completed" }),
      Report.countDocuments({ ...baseScopeQuery, status: "processing" }),
      Report.countDocuments({ ...baseScopeQuery, status: "pending" }),
    ]);

    return NextResponse.json({
      success: true,
      data: reports,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        counts: {
          total: completedCount + processingCount + pendingCount,
          completed: completedCount,
          processing: processingCount,
          pending: pendingCount,
        },
      },
    });
  } catch (error) {
    console.error("Get reports error:", error);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
    }

    const patientId = typeof body.patientId === "string" ? body.patientId.trim() : "";
    const patientName = typeof body.patientName === "string" ? body.patientName.trim() : "";
    const testName = typeof body.testName === "string" ? body.testName.trim() : "";
    const collectionDate =
      typeof body.collectionDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.collectionDate)
        ? body.collectionDate
        : new Date().toISOString().slice(0, 10);

    if (!patientId || !patientName || !testName) {
      return NextResponse.json(
        { success: false, message: "Patient ID, patient name, and test name are required" },
        { status: 400 }
      );
    }

    const testCategory = inferCategory(
      testName,
      typeof body.testCategory === "string" ? body.testCategory : undefined
    );
    const status =
      body.status === "completed" || body.status === "processing" || body.status === "pending"
        ? body.status
        : "pending";
    const amount =
      typeof body.amount === "number" && body.amount >= 0
        ? body.amount
        : DEFAULT_PRICES[testCategory] ?? 650;
    const paidAmount =
      typeof body.paidAmount === "number" && body.paidAmount >= 0 ? body.paidAmount : amount;

    const report = await Report.create({
      reportId: generateReportId(),
      patientId,
      patientName,
      testName,
      testCategory,
      status,
      collectionDate,
      reportDate: status === "completed" ? new Date().toISOString().slice(0, 10) : undefined,
      doctor: typeof body.doctor === "string" && body.doctor.trim() ? body.doctor.trim() : "Pending",
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
      parameters: Array.isArray(body.parameters) ? body.parameters : undefined,
      branch:
        typeof body.branch === "string" && body.branch.trim()
          ? body.branch.trim()
          : "Dehradun Main Lab",
      amount,
      paidAmount,
      paymentStatus: paidAmount >= amount ? "paid" : paidAmount > 0 ? "partial" : "pending",
      paymentMethod:
        body.paymentMethod === "Cash" ||
        body.paymentMethod === "Card" ||
        body.paymentMethod === "Corporate"
          ? body.paymentMethod
          : "UPI",
      approved: status === "completed" && body.approved === true,
      delivered: status === "completed" && body.delivered === true,
    });

    return NextResponse.json(
      { success: true, data: report, message: `Report ${report.reportId} created` },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create report error:", error);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Appointment } from "@/lib/models/Appointment";
import { requireAuth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
    }
    const { patientName, phone, preferredDate } = body;
    if (!patientName || !phone || !preferredDate || !body.testType) {
      return NextResponse.json(
        { success: false, message: "Name, phone, test and date are required" },
        { status: 400 }
      );
    }
    const testCode = typeof body.testCode === "string" ? body.testCode.trim().toUpperCase() : "";
    const catalogTest = testCode
      ? await (await getDb()).collection("tests").findOne({ code: testCode, status: "active" })
      : null;
    if (testCode && !catalogTest) {
      return NextResponse.json({ success: false, message: "Selected test is unavailable" }, { status: 400 });
    }
    const appointment = await Appointment.create({
      ...body,
      testType: catalogTest?.name || body.testType,
      testCode: catalogTest?.code || undefined,
      amount: catalogTest
        ? Math.round(Number(catalogTest.price) * (1 - Number(catalogTest.discount || 0) / 100))
        : typeof body.amount === "number" ? body.amount : 650,
    });
    return NextResponse.json({ success: true, data: appointment }, { status: 201 });
  } catch (error) {
    console.error("Appointment error:", error);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = req.nextUrl;
    const date = (searchParams.get("date") || "").trim();
    const from = (searchParams.get("from") || "").trim();
    const to = (searchParams.get("to") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const collectionType = (searchParams.get("collectionType") || "").trim();
    const search = (searchParams.get("search") || "").trim();
    const sortBy = searchParams.get("sortBy") || "preferredDate";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? -1 : 1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));

    await connectDB();

    const query: Record<string, unknown> = {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      query.preferredDate = date;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const cond: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) cond.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) cond.$lte = to;
      query.preferredDate = cond;
    }
    if (status && status !== "all") query.status = status;
    if (collectionType && collectionType !== "all") query.collectionType = collectionType;
    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      query.$or = [{ patientName: rx }, { phone: rx }, { testType: rx }, { email: rx }];
    }

    const allowedSort = new Set(["preferredDate", "createdAt", "patientName", "status"]);
    const sortField = allowedSort.has(sortBy) ? sortBy : "preferredDate";
    const skip = (page - 1) * limit;

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .sort({ [sortField]: sortOrder, preferredTime: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      data: appointments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

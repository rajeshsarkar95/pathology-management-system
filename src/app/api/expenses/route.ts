import { NextRequest, NextResponse } from "next/server";
import { Document, Filter } from "mongodb";
import { getDb, nextSequence } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = req.nextUrl;
    const from = (searchParams.get("from") || "").trim();
    const to = (searchParams.get("to") || "").trim();
    const branch = (searchParams.get("branch") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10) || 25));

    const filter: Filter<Document> = {};
    if (branch && branch !== "all") filter.branch = branch;
    if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const cond: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) cond.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) cond.$lte = to;
      filter.date = cond;
    }

    const db = await getDb();
    const col = db.collection("expenses");
    const skip = (page - 1) * limit;

    const [expenses, total, agg] = await Promise.all([
      col
        .find(filter, { projection: { _id: 0 } })
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      col.countDocuments(filter),
      col
        .aggregate([{ $match: filter }, { $group: { _id: null, totalAmount: { $sum: "$amount" } } }])
        .toArray(),
    ]);

    return NextResponse.json({
      success: true,
      data: expenses,
      meta: {
        total,
        totalAmount: agg[0]?.totalAmount ?? 0,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("GET /api/expenses", err);
    return NextResponse.json(
      { success: false, message: "Failed to load expenses" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
    }

    const category = typeof body.category === "string" ? body.category.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const amount = Number(body.amount);
    const branch =
      typeof body.branch === "string" && body.branch.trim()
        ? body.branch.trim()
        : "Dehradun Main Lab";
    const date =
      typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : new Date().toISOString().slice(0, 10);

    if (!category || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Valid category and positive amount are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const seq = await nextSequence("expenses");
    const expense = {
      id: `EXP-${String(seq).padStart(6, "0")}`,
      category,
      description: description || category,
      amount: Math.round(amount),
      branch,
      date,
      recordedBy: auth.payload.patientId || auth.payload.userId,
      createdAt: new Date().toISOString(),
    };

    await db.collection("expenses").insertOne({ ...expense });

    return NextResponse.json(
      { success: true, data: expense, message: "Expense recorded" },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/expenses", err);
    return NextResponse.json(
      { success: false, message: "Failed to record expense" },
      { status: 500 }
    );
  }
}

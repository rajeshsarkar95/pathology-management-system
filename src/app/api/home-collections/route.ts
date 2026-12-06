import { NextRequest, NextResponse } from "next/server";
import { Document, Filter, Sort } from "mongodb";
import { getDb, escapeRegex, nextSequence } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { MAX_PER_SLOT, STATUSES, parseCollection } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = req.nextUrl;
    const date = searchParams.get("date") || "";
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const status = searchParams.get("status") || "";
    const search = (searchParams.get("search") || "").trim();
    const sortBy = searchParams.get("sortBy") || "date";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? -1 : 1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));

    const filter: Filter<Document> = {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      filter.date = date;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const dateCond: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) dateCond.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) dateCond.$lte = to;
      filter.date = dateCond;
    }

    if ((STATUSES as readonly string[]).includes(status)) filter.status = status;
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: "i" };
      filter.$or = [
        { id: rx },
        { patientName: rx },
        { phone: rx },
        { pincode: rx },
        { city: rx },
      ];
    }

    const allowedSort = new Set(["date", "createdAt", "patientName", "status", "id"]);
    const sortField = allowedSort.has(sortBy) ? sortBy : "date";
    const sort: Sort =
      sortField === "date" ? { date: sortOrder, slot: 1 } : { [sortField]: sortOrder };

    const db = await getDb();
    const col = db.collection("home_collections");
    const skip = (page - 1) * limit;

    const todayStr = new Date().toISOString().slice(0, 10);

    const [bookings, total, todayCount, scheduledCount, onTheWayCount, collectedCount] =
      await Promise.all([
        col
          .find(filter, { projection: { _id: 0 } })
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .toArray(),
        col.countDocuments(filter),
        col.countDocuments({ date: todayStr, status: { $ne: "Cancelled" } }),
        col.countDocuments({ status: "Scheduled" }),
        col.countDocuments({ status: "On the way" }),
        col.countDocuments({ status: "Collected" }),
      ]);

    return NextResponse.json({
      success: true,
      data: bookings,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        stats: {
          today: todayCount,
          scheduled: scheduledCount,
          onTheWay: onTheWayCount,
          collected: collectedCount,
        },
      },
    });
  } catch (err) {
    console.error("GET /api/home-collections", err);
    return NextResponse.json(
      { success: false, message: "Failed to load bookings" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = parseCollection(body);
    if (parsed.errors) {
      const firstErr = Object.values(parsed.errors)[0] || "Validation failed";
      return NextResponse.json(
        { success: false, message: firstErr, fields: parsed.errors },
        { status: 400 }
      );
    }

    const db = await getDb();
    const col = db.collection("home_collections");
    const taken = await col.countDocuments({
      date: parsed.data.date,
      slot: parsed.data.slot,
      status: { $ne: "Cancelled" },
    });
    if (taken >= MAX_PER_SLOT) {
      return NextResponse.json(
        {
          success: false,
          message: "This slot is full, pick another",
          fields: { slot: "This slot is full" },
        },
        { status: 409 }
      );
    }

    const seq = await nextSequence("home_collections");
    const rawBody = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const branch =
      typeof rawBody.branch === "string" && rawBody.branch.trim()
        ? rawBody.branch.trim()
        : "Dehradun Main Lab";
    const amount =
      typeof rawBody.amount === "number" && rawBody.amount >= 0
        ? rawBody.amount
        : parsed.data.tests.length * 550;

    const booking = {
      ...parsed.data,
      id: `HSC-${String(seq).padStart(6, "0")}`,
      status: "Scheduled",
      branch,
      amount,
      paidAmount: 0,
      paymentStatus: "pending",
      createdAt: new Date().toISOString(),
    };
    await col.insertOne({ ...booking });

    return NextResponse.json(
      { success: true, data: booking, message: `Collection scheduled: ${booking.id}` },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/home-collections", err);
    return NextResponse.json(
      { success: false, message: "Failed to schedule collection" },
      { status: 500 }
    );
  }
}

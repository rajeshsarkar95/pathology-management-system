import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { MAX_PER_SLOT, STATUSES, BookingStatus, parseCollection } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const CLOSED: BookingStatus[] = ["Collected", "Cancelled"];

const NEXT_STATUS: Record<BookingStatus, BookingStatus[]> = {
  Scheduled: ["On the way", "Cancelled"],
  "On the way": ["Collected", "Cancelled"],
  Collected: [],
  Cancelled: [],
};

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const db = await getDb();
    const booking = await db
      .collection("home_collections")
      .findOne({ id }, { projection: { _id: 0 } });
    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: booking });
  } catch (err) {
    console.error("GET /api/home-collections/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to load booking" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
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

    const existing = await col.findOne({ id }, { projection: { _id: 0, status: 1 } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }
    if (CLOSED.includes(existing.status as BookingStatus)) {
      return NextResponse.json(
        { success: false, message: `A ${existing.status} booking cannot be edited` },
        { status: 409 }
      );
    }

    const taken = await col.countDocuments({
      id: { $ne: id },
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

    const booking = await col.findOneAndUpdate(
      { id },
      { $set: parsed.data },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return NextResponse.json({ success: true, data: booking });
  } catch (err) {
    console.error("PUT /api/home-collections/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to update booking" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as {
      status?: unknown;
      phlebotomist?: unknown;
      rejectionReason?: unknown;
    } | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
    }

    const db = await getDb();
    const col = db.collection("home_collections");
    const existing = await col.findOne({ id }, { projection: { _id: 0, status: 1, amount: 1 } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }

    const update: Record<string, unknown> = {};

    if (body.status !== undefined) {
      const status = body.status as BookingStatus;
      if (!(STATUSES as readonly string[]).includes(status)) {
        return NextResponse.json({ success: false, message: "Invalid status" }, { status: 400 });
      }
      if (
        status !== existing.status &&
        !NEXT_STATUS[existing.status as BookingStatus].includes(status)
      ) {
        return NextResponse.json(
          { success: false, message: `Cannot change status from ${existing.status} to ${status}` },
          { status: 409 }
        );
      }
      update.status = status;
      if (status === "Collected") {
        update.collectedAt = new Date().toISOString();
        update.paymentStatus = "paid";
        update.paidAmount = typeof existing.amount === "number" ? existing.amount : 550;
      }
      if (status === "Cancelled" && typeof body.rejectionReason === "string" && body.rejectionReason.trim()) {
        update.rejectionReason = body.rejectionReason.trim().slice(0, 200);
      }
    }

    if (body.phlebotomist !== undefined) {
      if (CLOSED.includes(existing.status as BookingStatus)) {
        return NextResponse.json(
          { success: false, message: `A ${existing.status} booking cannot be reassigned` },
          { status: 409 }
        );
      }
      update.phlebotomist =
        typeof body.phlebotomist === "string"
          ? body.phlebotomist.trim().slice(0, 100) || "Unassigned"
          : "Unassigned";
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ success: false, message: "Nothing to update" }, { status: 400 });
    }

    const booking = await col.findOneAndUpdate(
      { id },
      { $set: update },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return NextResponse.json({ success: true, data: booking });
  } catch (err) {
    console.error("PATCH /api/home-collections/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to update booking" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const db = await getDb();
    const result = await db.collection("home_collections").deleteOne({ id });
    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { id }, message: "Booking deleted" });
  } catch (err) {
    console.error("DELETE /api/home-collections/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete booking" },
      { status: 500 }
    );
  }
}

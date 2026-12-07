import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { parsePatient } from "@/lib/validation";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const db = await getDb();
    const patient = await db.collection("patients").findOne({ id }, { projection: { _id: 0 } });
    if (!patient) {
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    }
    if (auth.payload.role !== "admin" && auth.payload.patientId !== id) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ success: true, data: patient });
  } catch (err) {
    console.error("GET /api/patients/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to load patient" },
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
    const parsed = parsePatient(body);
    if (parsed.errors) {
      const firstErr = Object.values(parsed.errors)[0] || "Validation failed";
      return NextResponse.json(
        { success: false, message: firstErr, fields: parsed.errors },
        { status: 400 }
      );
    }

    const db = await getDb();
    if (auth.payload.role !== "admin") {
      if (auth.payload.patientId !== id) {
        return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
      }
      await connectDB();
      const user = await User.findById(auth.payload.userId).select("phone").lean() as unknown as { phone: string } | null;
      if (!user || user.phone !== parsed.data.phone) {
        return NextResponse.json({ success: false, message: "Your account mobile number cannot be changed here" }, { status: 403 });
      }
    }
    const patient = await db
      .collection("patients")
      .findOneAndUpdate(
        { id },
        { $set: parsed.data },
        { returnDocument: "after", projection: { _id: 0 } }
      );

    if (!patient) {
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: patient });
  } catch (err) {
    console.error("PUT /api/patients/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to update patient" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const db = await getDb();

    const active = await db.collection("home_collections").countDocuments({
      patientId: id,
      status: { $in: ["Scheduled", "On the way"] },
    });
    if (active > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient has active home-collection bookings. Cancel them first.",
        },
        { status: 409 }
      );
    }

    const result = await db.collection("patients").deleteOne({ id });
    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { id }, message: "Patient deleted" });
  } catch (err) {
    console.error("DELETE /api/patients/[id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete patient" },
      { status: 500 }
    );
  }
}

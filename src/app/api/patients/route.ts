import { NextRequest, NextResponse } from "next/server";
import { Document, Filter, Sort } from "mongodb";
import { getDb, escapeRegex, nextSequence } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { parsePatient } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const gender = (searchParams.get("gender") || "").trim();
    const bloodGroup = (searchParams.get("bloodGroup") || "").trim();
    const from = (searchParams.get("from") || "").trim();
    const to = (searchParams.get("to") || "").trim();
    const sortBy = searchParams.get("sortBy") || "registeredAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    const filter: Filter<Document> = {};
    if (gender && gender !== "all") filter.gender = gender;
    if (bloodGroup && bloodGroup !== "all") filter.bloodGroup = bloodGroup;
    if (/^\d{4}-\d{2}-\d{2}$/.test(from) || /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      const dateCond: Record<string, Date> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) dateCond.$gte = new Date(`${from}T00:00:00.000Z`);
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) dateCond.$lte = new Date(`${to}T23:59:59.999Z`);
      filter.registeredAt = dateCond;
    }
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: "i" };
      filter.$or = [
        { id: rx },
        { firstName: rx },
        { lastName: rx },
        { phone: rx },
        { email: rx },
        { city: rx },
      ];
    }

    const allowedSortFields = new Set(["registeredAt", "firstName", "lastName", "id", "dob"]);
    const sortField = allowedSortFields.has(sortBy) ? sortBy : "registeredAt";
    const sort: Sort = { [sortField]: sortOrder };

    const db = await getDb();
    const col = db.collection("patients");
    const skip = (page - 1) * limit;

    const [patients, total] = await Promise.all([
      col
        .find(filter, { projection: { _id: 0 } })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .toArray(),
      col.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: patients,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("GET /api/patients", err);
    return NextResponse.json(
      { success: false, message: "Failed to load patients" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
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
    const col = db.collection("patients");
    const seq = await nextSequence("patients");
    const patient = {
      ...parsed.data,
      id: `PAT-${String(seq).padStart(6, "0")}`,
      registeredAt: new Date().toISOString(),
    };

    await col.insertOne({ ...patient });

    return NextResponse.json(
      { success: true, data: patient, message: `Patient registered with ID ${patient.id}` },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/patients", err);
    return NextResponse.json(
      { success: false, message: "Failed to register patient" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { Document, Filter, Sort } from "mongodb";
import { getDb, escapeRegex, nextSequence } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { parsePatient } from "@/lib/validation";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";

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
    const ageMin = Number.parseInt(searchParams.get("ageMin") || "", 10);
    const ageMax = Number.parseInt(searchParams.get("ageMax") || "", 10);
    const exportCsv = searchParams.get("export") === "csv";
    const sortBy = searchParams.get("sortBy") || "registeredAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    const filter: Filter<Document> = {};
    if (auth.payload.role !== "admin") filter.id = auth.payload.patientId;
    if (gender && gender !== "all") filter.gender = gender;
    if (bloodGroup && bloodGroup !== "all") filter.bloodGroup = bloodGroup;
    if (Number.isInteger(ageMin) || Number.isInteger(ageMax)) {
      const today = new Date();
      const latestBirth = (age: number) => {
        const date = new Date(today.getFullYear() - age, today.getMonth(), today.getDate());
        return date.toISOString().slice(0, 10);
      };
      const oldestAge = Number.isInteger(ageMax) ? ageMax : ageMin;
      const youngestAge = Number.isInteger(ageMin) ? ageMin : ageMax;
      if (oldestAge >= 0 && youngestAge >= oldestAge) {
        filter.dob = { $gte: latestBirth(youngestAge), $lte: latestBirth(oldestAge) };
      }
    }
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

    if (exportCsv) {
      const rows = await col.find(filter, { projection: { _id: 0 } }).sort(sort).limit(10000).toArray();
      const columns = ["id", "firstName", "lastName", "phone", "email", "dob", "gender", "bloodGroup", "city", "registeredAt"];
      const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const csv = [columns.join(","), ...rows.map((row) => columns.map((column) => csvCell(row[column])).join(","))].join("\r\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=patients.csv",
          "Cache-Control": "no-store",
        },
      });
    }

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
    if (auth.payload.role !== "admin") {
      await connectDB();
      const account = await User.findById(auth.payload.userId).select("phone").lean() as unknown as { phone: string } | null;
      if (!account || account.phone !== parsed.data.phone) {
        return NextResponse.json({ success: false, message: "Use the mobile number linked to your account" }, { status: 403 });
      }
    }
    const normalizedBody = body as Record<string, unknown>;
    const allowDuplicate = auth.payload.role === "admin" && normalizedBody.allowDuplicate === true;
    const duplicateConditions: Record<string, unknown>[] = [
      { phone: parsed.data.phone },
      { firstName: { $regex: `^${escapeRegex(parsed.data.firstName)}$`, $options: "i" }, lastName: { $regex: `^${escapeRegex(parsed.data.lastName)}$`, $options: "i" }, dob: parsed.data.dob },
    ];
    if (parsed.data.email) duplicateConditions.push({ email: parsed.data.email });
    const duplicates = await col.find(
      { $or: duplicateConditions },
      { projection: { _id: 0, id: 1, firstName: 1, lastName: 1, phone: 1, email: 1, dob: 1, registeredAt: 1 } }
    ).limit(5).toArray();
    if (duplicates.length && !allowDuplicate) {
      const duplicateDetails = auth.payload.role === "admin" ? { duplicates } : {};
      return NextResponse.json(
        { success: false, code: "POSSIBLE_DUPLICATE", message: auth.payload.role === "admin" ? "Possible duplicate patient records found" : "A patient record may already exist. Contact laboratory staff.", ...duplicateDetails },
        { status: 409 }
      );
    }
    let patientId: string;
    if (auth.payload.role === "admin") {
      const seq = await nextSequence("patients");
      patientId = `PAT-${String(seq).padStart(6, "0")}`;
    } else {
      patientId = auth.payload.patientId;
      if (await col.findOne({ id: patientId }, { projection: { _id: 1 } })) {
        return NextResponse.json({ success: false, message: "Your patient profile already exists" }, { status: 409 });
      }
    }
    const patient = {
      ...parsed.data,
      id: patientId,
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

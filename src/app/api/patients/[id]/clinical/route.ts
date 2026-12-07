import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
type ClinicalType = "medicalHistory" | "allergyRecords";

function clean(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function clinicalRecord(type: ClinicalType, body: Record<string, unknown>, existing?: Record<string, unknown>) {
  const now = new Date().toISOString();
  if (type === "medicalHistory") {
    const condition = clean(body.condition, 150);
    if (!condition) return { error: "Medical condition is required" };
    return {
      recordId: typeof existing?.recordId === "string" ? existing.recordId : randomUUID(),
      condition,
      description: clean(body.description, 1000),
      diagnosisDate: clean(body.diagnosisDate, 10),
      treatment: clean(body.treatment, 1000),
      medications: clean(body.medications, 1000),
      doctor: clean(body.doctor, 150),
      notes: clean(body.notes, 1000),
      createdAt: typeof existing?.createdAt === "string" ? existing.createdAt : now,
      updatedAt: now,
    };
  }

  const name = clean(body.name, 150);
  const severity = clean(body.severity, 20);
  if (!name) return { error: "Allergy name is required" };
  if (!["Mild", "Moderate", "Severe", "Critical"].includes(severity)) {
    return { error: "Choose a valid allergy severity" };
  }
  return {
    recordId: typeof existing?.recordId === "string" ? existing.recordId : randomUUID(),
    name,
    category: clean(body.category, 100),
    severity,
    reaction: clean(body.reaction, 500),
    diagnosisDate: clean(body.diagnosisDate, 10),
    notes: clean(body.notes, 1000),
    createdAt: typeof existing?.createdAt === "string" ? existing.createdAt : now,
    updatedAt: now,
  };
}

function validType(value: unknown): value is ClinicalType {
  return value === "medicalHistory" || value === "allergyRecords";
}

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const patient = await (await getDb()).collection("patients").findOne(
      { id },
      { projection: { _id: 0, medicalHistory: 1, allergyRecords: 1 } }
    );
    if (!patient) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    return NextResponse.json({
      success: true,
      data: {
        medicalHistory: Array.isArray(patient.medicalHistory) ? patient.medicalHistory : [],
        allergyRecords: Array.isArray(patient.allergyRecords) ? patient.allergyRecords : [],
      },
    });
  } catch (error) {
    console.error("GET patient clinical history", error);
    return NextResponse.json({ success: false, message: "Failed to load clinical history" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || !validType(body.type)) {
      return NextResponse.json({ success: false, message: "Choose medical history or allergy" }, { status: 400 });
    }
    const record = clinicalRecord(body.type, body);
    if ("error" in record) return NextResponse.json({ success: false, message: record.error }, { status: 400 });
    const result = await (await getDb()).collection("patients").updateOne(
      { id },
      { $push: { [body.type]: record } as never }
    );
    if (!result.matchedCount) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error("POST patient clinical history", error);
    return NextResponse.json({ success: false, message: "Failed to save clinical record" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || !validType(body.type) || typeof body.recordId !== "string") {
      return NextResponse.json({ success: false, message: "Clinical record details are required" }, { status: 400 });
    }
    const db = await getDb();
    const patient = await db.collection("patients").findOne({ id }, { projection: { [body.type]: 1 } });
    if (!patient) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    const records = Array.isArray(patient[body.type]) ? patient[body.type] as Record<string, unknown>[] : [];
    const existing = records.find((entry) => entry.recordId === body.recordId);
    if (!existing) return NextResponse.json({ success: false, message: "Clinical record not found" }, { status: 404 });
    const record = clinicalRecord(body.type, body, existing);
    if ("error" in record) return NextResponse.json({ success: false, message: record.error }, { status: 400 });
    await db.collection("patients").updateOne(
      { id, [`${body.type}.recordId`]: body.recordId },
      { $set: { [`${body.type}.$`]: record } }
    );
    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error("PUT patient clinical history", error);
    return NextResponse.json({ success: false, message: "Failed to update clinical record" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const type = req.nextUrl.searchParams.get("type");
    const recordId = req.nextUrl.searchParams.get("recordId");
    if (!validType(type) || !recordId) {
      return NextResponse.json({ success: false, message: "Clinical record details are required" }, { status: 400 });
    }
    const result = await (await getDb()).collection("patients").updateOne(
      { id, [`${type}.recordId`]: recordId },
      { $pull: { [type]: { recordId } } as never }
    );
    if (!result.matchedCount) return NextResponse.json({ success: false, message: "Clinical record not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: { recordId } });
  } catch (error) {
    console.error("DELETE patient clinical history", error);
    return NextResponse.json({ success: false, message: "Failed to delete clinical record" }, { status: 500 });
  }
}

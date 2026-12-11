import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/auth";
import { escapeRegex, getDb } from "@/lib/mongodb";
import { ADMIN_MODULES, isAdminModuleFeature, isAdminModuleId, type AdminFieldDefinition } from "@/lib/admin-module-config";

export const dynamic = "force-dynamic";

type JsonRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is JsonRecord {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null));
}

function cleanFields(moduleId: keyof typeof ADMIN_MODULES, input: unknown): { fields?: JsonRecord; error?: string } {
  if (!isPlainRecord(input)) return { error: "Record fields must be an object" };
  const definitions = ADMIN_MODULES[moduleId].fields;
  const allowed = new Map(definitions.map((field) => [field.key, field]));
  const keys = Object.keys(input);
  if (keys.some((key) => !allowed.has(key) || key.startsWith("$") || key.includes("."))) return { error: "Record contains unsupported fields" };

  const fields: JsonRecord = {};
  for (const definition of definitions) {
    const raw = input[definition.key];
    if (raw === undefined || raw === null || raw === "") {
      if (definition.required) return { error: `${definition.label} is required` };
      continue;
    }
    const value = cleanValue(definition, raw);
    if (value.error) return { error: `${definition.label}: ${value.error}` };
    fields[definition.key] = value.value;
  }
  return { fields };
}

function cleanValue(definition: AdminFieldDefinition, value: unknown): { value?: string | number; error?: string } {
  if (definition.type === "number") {
    const number = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(number)) return { error: "enter a valid number" };
    if (definition.min !== undefined && number < definition.min) return { error: `must be at least ${definition.min}` };
    if (definition.max !== undefined && number > definition.max) return { error: `must be no more than ${definition.max}` };
    return { value: number };
  }
  if (typeof value !== "string") return { error: "enter text" };
  const normalized = value.trim();
  if (normalized.length > 2000) return { error: "must be 2,000 characters or fewer" };
  if (definition.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return { error: "use a valid date" };
  if (definition.type === "email" && normalized && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { error: "enter a valid email" };
  if (definition.type === "select" && definition.options && !definition.options.includes(normalized)) return { error: "choose one of the listed options" };
  return { value: normalized };
}

function applyWorkflowRules(moduleId: keyof typeof ADMIN_MODULES, fields: JsonRecord): JsonRecord {
  const next = { ...fields };
  if (moduleId === "inventory") {
    const quantity = Number(next.quantity);
    const reorderLevel = Number(next.reorderLevel);
    const expiryDate = typeof next.expiryDate === "string" ? next.expiryDate : "";
    const today = new Date().toISOString().slice(0, 10);
    if (expiryDate && expiryDate < today) next.status = "Expired";
    else if (quantity <= 0) next.status = "Out of stock";
    else if (Number.isFinite(reorderLevel) && next.reorderLevel !== undefined && quantity <= reorderLevel) next.status = "Low stock";
    else if (!["On order", "Inactive"].includes(String(next.status))) next.status = "In stock";
  }
  if (moduleId === "billing") {
    const amount = Number(next.amount);
    const paidAmount = Number(next.paidAmount);
    if (paidAmount > amount) return { ...next, __validationError: "Amount paid cannot exceed the invoice amount" };
    if (!["Draft", "Cancelled", "Refund requested", "Refunded"].includes(String(next.status))) {
      if (amount > 0 && paidAmount >= amount) next.status = "Paid";
      else if (paidAmount > 0) next.status = "Partially paid";
      else if (typeof next.dueDate === "string" && next.dueDate < new Date().toISOString().slice(0, 10)) next.status = "Overdue";
      else next.status = "Pending";
    }
  }
  return next;
}

function workflowFields(moduleId: keyof typeof ADMIN_MODULES, fields: JsonRecord) {
  const normalized = applyWorkflowRules(moduleId, fields);
  if (typeof normalized.__validationError === "string") return { error: normalized.__validationError };
  delete normalized.__validationError;
  return { fields: normalized };
}

function getModuleId(value: string) {
  return isAdminModuleId(value) ? value : null;
}

async function validateLinkedRecords(moduleId: keyof typeof ADMIN_MODULES, fields: JsonRecord) {
  if (moduleId === "doctors") {
    const db = await getDb();
    const doctorId = typeof fields.doctorId === "string" ? fields.doctorId.trim() : "";
    if (doctorId) {
      const doctor = await db.collection("doctors").findOne({ doctorId, archivedAt: null }, { projection: { _id: 1 } });
      if (!doctor) return "Doctor ID does not match an active doctor";
    } else if (!fields.doctorName) return "Provide a doctor ID or doctor name";
    const patientId = typeof fields.patientId === "string" ? fields.patientId.trim() : "";
    if (patientId) {
      const patient = await db.collection("patients").findOne({ id: patientId }, { projection: { _id: 1 } });
      if (!patient) return "Patient ID does not match a registered patient";
    }
  }
  if (moduleId !== "patients" && moduleId !== "billing") return null;
  const patientId = fields.patientId;
  if (typeof patientId !== "string" || !patientId.trim()) return "Patient ID is required";
  const patient = await (await getDb()).collection("patients").findOne({ id: patientId.trim() }, { projection: { _id: 1 } });
  return patient ? null : "Patient ID does not match a registered patient";
}

const UNIQUE_FIELDS: Partial<Record<keyof typeof ADMIN_MODULES, string[]>> = {
  samples: ["sampleId"], billing: ["reference"], inventory: ["sku"], staff: ["staffId"], branches: ["branchCode"], settings: ["settingKey"],
};

let recordsIndexPromise: Promise<ReturnType<Awaited<ReturnType<typeof getDb>>["collection"]>> | null = null;

async function getRecordsCollection() {
  if (!recordsIndexPromise) {
    recordsIndexPromise = (async () => {
      const collection = (await getDb()).collection("admin_module_records");
      await collection.createIndex({ module: 1, featureId: 1, updatedAt: -1 });
      for (const [moduleId, fields] of Object.entries(UNIQUE_FIELDS)) {
        for (const field of fields || []) {
          await collection.createIndex(
            { module: 1, [`fields.${field}`]: 1 },
            { unique: true, partialFilterExpression: { module: moduleId, [`fields.${field}`]: { $type: "string" } } },
          );
        }
      }
      return collection;
    })().catch((error) => {
      recordsIndexPromise = null;
      throw error;
    });
  }
  return recordsIndexPromise;
}

async function findDuplicate(moduleId: keyof typeof ADMIN_MODULES, fields: JsonRecord, excludeId?: string) {
  const collection = await getRecordsCollection();
  for (const key of UNIQUE_FIELDS[moduleId] || []) {
    const value = fields[key];
    if (typeof value !== "string" || !value) continue;
    const existing = await collection.findOne({ module: moduleId, [`fields.${key}`]: value, ...(excludeId ? { _id: { $ne: new ObjectId(excludeId) } } : {}) }, { projection: { _id: 1 } });
    if (existing) return `${key} already exists in this module`;
  }
  return null;
}

export async function GET(request: NextRequest, context: { params: { module: string } }) {
  const auth = requireAuth(request, ["admin"]);
  if (auth.error) return auth.error;
  const moduleId = getModuleId(context.params.module);
  if (!moduleId) return NextResponse.json({ success: false, message: "Unknown module" }, { status: 404 });

  const featureId = request.nextUrl.searchParams.get("feature") || "";
  if (featureId && !isAdminModuleFeature(moduleId, featureId)) return NextResponse.json({ success: false, message: "Unknown module feature" }, { status: 400 });
  const status = request.nextUrl.searchParams.get("status") || "all";
  const statuses = ADMIN_MODULES[moduleId].fields.find((field) => field.key === "status")?.options || [];
  if (status !== "all" && !statuses.includes(status)) return NextResponse.json({ success: false, message: "Invalid status filter" }, { status: 400 });
  const search = (request.nextUrl.searchParams.get("search") || "").trim().slice(0, 100);
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 50) || 50));
  const query: JsonRecord = { module: moduleId };
  if (featureId) query.featureId = featureId;
  if (status !== "all") query.status = status;
  if (search) {
    const escaped = escapeRegex(search);
    query.$or = ADMIN_MODULES[moduleId].fields.map((field) => ({ [`fields.${field.key}`]: { $regex: escaped, $options: "i" } }));
  }

  try {
    const collection = await getRecordsCollection();
    const [records, total] = await Promise.all([
      collection.find(query).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      collection.countDocuments(query),
    ]);
    return NextResponse.json({ success: true, data: records.map((record) => ({ ...record, _id: String(record._id) })), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    console.error("Admin module list failed:", error);
    return NextResponse.json({ success: false, message: "Failed to load module records" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: { params: { module: string } }) {
  const auth = requireAuth(request, ["admin"]);
  if (auth.error) return auth.error;
  const moduleId = getModuleId(context.params.module);
  if (!moduleId) return NextResponse.json({ success: false, message: "Unknown module" }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!isPlainRecord(body) || typeof body.featureId !== "string" || !isAdminModuleFeature(moduleId, body.featureId)) {
    return NextResponse.json({ success: false, message: "Choose a valid feature" }, { status: 400 });
  }
  const result = cleanFields(moduleId, body.fields);
  if (result.error || !result.fields) return NextResponse.json({ success: false, message: result.error || "Invalid record" }, { status: 400 });
  const normalized = workflowFields(moduleId, result.fields);
  if (normalized.error || !normalized.fields) return NextResponse.json({ success: false, message: normalized.error || "Invalid record" }, { status: 400 });
  try {
    const linkError = await validateLinkedRecords(moduleId, normalized.fields);
    if (linkError) return NextResponse.json({ success: false, message: linkError }, { status: 400 });
    const duplicate = await findDuplicate(moduleId, normalized.fields);
    if (duplicate) return NextResponse.json({ success: false, message: duplicate }, { status: 409 });
    const now = new Date();
    const document = { module: moduleId, featureId: body.featureId, fields: normalized.fields, status: String(normalized.fields.status || "Open"), createdBy: auth.payload.userId, createdAt: now, updatedAt: now };
    const insert = await (await getRecordsCollection()).insertOne(document);
    return NextResponse.json({ success: true, data: { ...document, _id: String(insert.insertedId) } }, { status: 201 });
  } catch (error) {
    console.error("Admin module create failed:", error);
    return NextResponse.json({ success: false, message: "Failed to save module record" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: { module: string } }) {
  const auth = requireAuth(request, ["admin"]);
  if (auth.error) return auth.error;
  const moduleId = getModuleId(context.params.module);
  if (!moduleId) return NextResponse.json({ success: false, message: "Unknown module" }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!isPlainRecord(body) || typeof body.id !== "string" || !ObjectId.isValid(body.id) || typeof body.featureId !== "string" || !isAdminModuleFeature(moduleId, body.featureId)) {
    return NextResponse.json({ success: false, message: "Invalid record details" }, { status: 400 });
  }
  const result = cleanFields(moduleId, body.fields);
  if (result.error || !result.fields) return NextResponse.json({ success: false, message: result.error || "Invalid record" }, { status: 400 });
  const normalized = workflowFields(moduleId, result.fields);
  if (normalized.error || !normalized.fields) return NextResponse.json({ success: false, message: normalized.error || "Invalid record" }, { status: 400 });
  try {
    const linkError = await validateLinkedRecords(moduleId, normalized.fields);
    if (linkError) return NextResponse.json({ success: false, message: linkError }, { status: 400 });
    const duplicate = await findDuplicate(moduleId, normalized.fields, body.id);
    if (duplicate) return NextResponse.json({ success: false, message: duplicate }, { status: 409 });
    const collection = await getRecordsCollection();
    const updated = await collection.findOneAndUpdate(
      { _id: new ObjectId(body.id), module: moduleId },
      { $set: { featureId: body.featureId, fields: normalized.fields, status: String(normalized.fields.status || "Open"), updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!updated) return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: { ...updated, _id: String(updated._id) } });
  } catch (error) {
    console.error("Admin module update failed:", error);
    return NextResponse.json({ success: false, message: "Failed to update module record" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: { module: string } }) {
  const auth = requireAuth(request, ["admin"]);
  if (auth.error) return auth.error;
  const moduleId = getModuleId(context.params.module);
  if (!moduleId) return NextResponse.json({ success: false, message: "Unknown module" }, { status: 404 });
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!ObjectId.isValid(id)) return NextResponse.json({ success: false, message: "Invalid record ID" }, { status: 400 });
  try {
    const result = await (await getRecordsCollection()).deleteOne({ _id: new ObjectId(id), module: moduleId });
    if (!result.deletedCount) return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
    return NextResponse.json({ success: true, message: "Record deleted" });
  } catch (error) {
    console.error("Admin module delete failed:", error);
    return NextResponse.json({ success: false, message: "Failed to delete module record" }, { status: 500 });
  }
}

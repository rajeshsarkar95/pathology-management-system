import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { getAuthFromRequest, requireAuth } from "@/lib/auth";
import { parseTestCatalogItem } from "@/lib/test-catalog";

export const dynamic = "force-dynamic";
type Context = { params: { id: string } };

function validId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export async function GET(req: NextRequest, { params }: Context) {
  const id = validId(params.id);
  if (!id) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
  try {
    const test = await (await getDb()).collection("tests").findOne({ _id: id });
    if (!test) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
    if (test.status === "inactive" && getAuthFromRequest(req)?.role !== "admin") {
      return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: test });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load test" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const id = validId(params.id);
  if (!id) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ success: false, message: "Invalid test details" }, { status: 400 });
  try {
    const db = await getDb();
    const collection = db.collection("tests");
    await collection.createIndex({ code: 1 }, { unique: true });
    const current = await collection.findOne({ _id: id });
    if (!current) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
    const candidate = { ...current, ...body };
    const editable = Object.fromEntries(
      Object.entries(candidate).filter(([key]) => !["_id", "createdAt", "updatedAt"].includes(key))
    );
    const parsed = parseTestCatalogItem(editable);
    if (!parsed) return NextResponse.json({ success: false, message: "Invalid test details" }, { status: 400 });
    if (parsed.isPackage && parsed.packageTestCodes.length === 0) {
      return NextResponse.json({ success: false, message: "A package must include at least one test code" }, { status: 400 });
    }
    const conflict = await collection.findOne({ code: parsed.code, _id: { $ne: id } });
    if (conflict) return NextResponse.json({ success: false, message: "Test code already exists" }, { status: 409 });
    const references = parsed.packageTestCodes.filter((code) => code !== parsed.code);
    const referencedCount = references.length ? await collection.countDocuments({ code: { $in: references }, _id: { $ne: id } }) : 0;
    if (references.length !== parsed.packageTestCodes.length || referencedCount !== references.length) {
      return NextResponse.json({ success: false, message: "Package test codes must refer to existing, different tests" }, { status: 400 });
    }
    await collection.updateOne({ _id: id }, { $set: { ...parsed, updatedAt: new Date().toISOString() } });
    return NextResponse.json({ success: true, data: await collection.findOne({ _id: id }) });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ success: false, message: "Test code already exists" }, { status: 409 });
    }
    return NextResponse.json({ success: false, message: "Failed to update test" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const id = validId(params.id);
  if (!id) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
  try {
    const collection = (await getDb()).collection("tests");
    const result = await collection.updateOne({ _id: id }, { $set: { status: "inactive", updatedAt: new Date().toISOString() } });
    if (!result.matchedCount) return NextResponse.json({ success: false, message: "Test not found" }, { status: 404 });
    return NextResponse.json({ success: true, message: "Test archived" });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to archive test" }, { status: 500 });
  }
}

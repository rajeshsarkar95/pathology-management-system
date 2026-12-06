import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { parseTestCatalogItem } from "@/lib/test-catalog";

export const dynamic = "force-dynamic";

function cleanText(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const status = searchParams.get("status") || "active";
  if (status !== "active" && status !== "inactive" && status !== "all") {
    return NextResponse.json({ success: false, message: "Invalid status filter" }, { status: 400 });
  }
  if (status !== "active") {
    const auth = requireAuth(req, ["admin"]);
    if (auth.error) return auth.error;
  }
  try {
    const db = await getDb();
    const query: Record<string, unknown> = {};
    if (status !== "all") query.status = status;
    const category = cleanText(searchParams.get("category"), 80);
    if (category && category !== "all") query.category = category;
    const search = cleanText(searchParams.get("search"), 100);
    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      query.$or = [{ code: rx }, { name: rx }, { category: rx }, { subcategory: rx }];
    }
    const tests = await db.collection("tests").find(query).sort({ category: 1, name: 1 }).toArray();
    return NextResponse.json({ success: true, data: tests, meta: { total: tests.length } });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to load tests" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  const test = parseTestCatalogItem(await req.json().catch(() => null));
  if (!test) return NextResponse.json({ success: false, message: "Invalid test details" }, { status: 400 });
  if (test.isPackage && test.packageTestCodes.length === 0) {
    return NextResponse.json({ success: false, message: "A package must include at least one test code" }, { status: 400 });
  }
  try {
    const db = await getDb();
    const collection = db.collection("tests");
    await collection.createIndex({ code: 1 }, { unique: true });
    const existing = await collection.findOne({ code: test.code });
    if (existing) return NextResponse.json({ success: false, message: "Test code already exists" }, { status: 409 });
    const references = test.packageTestCodes.filter((code) => code !== test.code);
    const referencedCount = references.length ? await collection.countDocuments({ code: { $in: references } }) : 0;
    if (references.length !== test.packageTestCodes.length || referencedCount !== references.length) {
      return NextResponse.json({ success: false, message: "Package test codes must refer to existing, different tests" }, { status: 400 });
    }
    const now = new Date().toISOString();
    const result = await collection.insertOne({ ...test, createdAt: now, updatedAt: now });
    const saved = await collection.findOne({ _id: result.insertedId });
    return NextResponse.json({ success: true, data: saved }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ success: false, message: "Test code already exists" }, { status: 409 });
    }
    return NextResponse.json({ success: false, message: "Failed to create test" }, { status: 500 });
  }
}


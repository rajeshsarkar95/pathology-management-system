import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const fields = ["companyName", "corporateId", "employeeId", "department", "designation", "contactPerson", "contactNumber", "billingAddress", "paymentTerms"] as const;
const text = (value: unknown, length = 200) => typeof value === "string" ? value.trim().slice(0, length) : "";

export async function PUT(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || !body.corporate || typeof body.corporate !== "object") {
      return NextResponse.json({ success: false, message: "Corporate details are required" }, { status: 400 });
    }
    const source = body.corporate as Record<string, unknown>;
    const corporate = Object.fromEntries(fields.map((field) => [field, text(source[field], field === "billingAddress" || field === "paymentTerms" ? 500 : 200)]));
    const category = source.patientCategory === "Corporate" ? "Corporate" : "Individual";
    const rawInsurance = Array.isArray(body.insuranceRecords) ? body.insuranceRecords.slice(0, 20) : [];
    const insuranceRecords = [];
    for (const raw of rawInsurance) {
      if (!raw || typeof raw !== "object") continue;
      const record = raw as Record<string, unknown>;
      const provider = text(record.provider, 150);
      const policyNumber = text(record.policyNumber, 100);
      const status = text(record.status, 20);
      const coverageAmount = Number(record.coverageAmount || 0);
      const remainingCoverage = Number(record.remainingCoverage || 0);
      if (!provider || !policyNumber || !["Active", "Expired", "Pending"].includes(status) || !Number.isFinite(coverageAmount) || !Number.isFinite(remainingCoverage) || coverageAmount < 0 || remainingCoverage < 0 || remainingCoverage > coverageAmount) {
        return NextResponse.json({ success: false, message: "Review insurance provider, policy, status, and coverage values" }, { status: 400 });
      }
      insuranceRecords.push({
        recordId: text(record.recordId, 100) || randomUUID(),
        provider,
        policyNumber,
        policyHolderName: text(record.policyHolderName, 150),
        policyType: text(record.policyType, 100),
        validUntil: text(record.validUntil, 10),
        coverageAmount,
        remainingCoverage,
        status,
        notes: text(record.notes, 1000),
        updatedAt: new Date().toISOString(),
      });
    }
    const result = await (await getDb()).collection("patients").updateOne(
      { id },
      { $set: { patientCategory: category, corporate, insuranceRecords } }
    );
    if (!result.matchedCount) return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: { patientCategory: category, corporate, insuranceRecords } });
  } catch (error) {
    console.error("PUT patient business profile", error);
    return NextResponse.json({ success: false, message: "Failed to save corporate and insurance details" }, { status: 500 });
  }
}

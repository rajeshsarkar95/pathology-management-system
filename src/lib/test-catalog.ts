import type { TestCatalogItem, TestReferenceRange } from "@/lib/models/TestCatalog";

function cleanText(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function parseTestCatalogItem(input: unknown): Omit<TestCatalogItem, "_id" | "createdAt" | "updatedAt"> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const body = input as Record<string, unknown>;
  const code = cleanText(body.code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const name = cleanText(body.name, 120);
  const category = cleanText(body.category, 80);
  const price = Number(body.price);
  const discount = Number(body.discount ?? 0);
  const durationMinutes = Number(body.durationMinutes ?? 0);
  if (body.referenceRanges !== undefined && !Array.isArray(body.referenceRanges)) return null;
  const ranges = Array.isArray(body.referenceRanges) ? body.referenceRanges : [];
  let invalidRange = false;
  const referenceRanges: TestReferenceRange[] = ranges.slice(0, 100).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const range = entry as Record<string, unknown>;
    const parameterName = cleanText(range.parameterName, 120);
    if (range.gender !== undefined && !["all", "male", "female"].includes(String(range.gender))) {
      invalidRange = true;
      return [];
    }
    const gender = range.gender === "male" || range.gender === "female" ? range.gender : "all";
    const minAge = range.minAge === "" || range.minAge == null ? undefined : Number(range.minAge);
    const maxAge = range.maxAge === "" || range.maxAge == null ? undefined : Number(range.maxAge);
    const low = range.low === "" || range.low == null ? undefined : Number(range.low);
    const high = range.high === "" || range.high == null ? undefined : Number(range.high);
    const criticalLow = range.criticalLow === "" || range.criticalLow == null ? undefined : Number(range.criticalLow);
    const criticalHigh = range.criticalHigh === "" || range.criticalHigh == null ? undefined : Number(range.criticalHigh);
    if (!parameterName || [minAge, maxAge, low, high, criticalLow, criticalHigh].some((n) => n !== undefined && (!Number.isFinite(n) || n < 0)) ||
      (minAge !== undefined && maxAge !== undefined && maxAge < minAge) ||
      (low !== undefined && high !== undefined && high < low) ||
      (criticalLow !== undefined && criticalHigh !== undefined && criticalHigh < criticalLow)) {
      invalidRange = true;
      return [];
    }
    return [{ parameterName, gender, minAge, maxAge, low, high, criticalLow, criticalHigh, unit: cleanText(range.unit, 40), text: cleanText(range.text, 160) }];
  });
  const criticalLow = body.criticalLow === "" || body.criticalLow == null ? undefined : Number(body.criticalLow);
  const criticalHigh = body.criticalHigh === "" || body.criticalHigh == null ? undefined : Number(body.criticalHigh);
  if (!code || !name || !category || !Number.isFinite(price) || price < 0 || !Number.isFinite(discount) || discount < 0 || discount > 100 || !Number.isFinite(durationMinutes) || durationMinutes < 0 || invalidRange) return null;
  if ([criticalLow, criticalHigh].some((n) => n !== undefined && !Number.isFinite(n))) return null;
  if (criticalLow !== undefined && criticalHigh !== undefined && criticalHigh < criticalLow) return null;
  return {
    code, name, category, subcategory: cleanText(body.subcategory, 80),
    description: cleanText(body.description, 2000), sampleType: cleanText(body.sampleType, 100),
    sampleContainer: cleanText(body.sampleContainer, 100), sampleVolume: cleanText(body.sampleVolume, 80),
    collectionInstructions: cleanText(body.collectionInstructions, 2000),
    preparationInstructions: cleanText(body.preparationInstructions, 2000), price, discount,
    durationMinutes, referenceRanges, criticalLow, criticalHigh, isPackage: body.isPackage === true,
    methodology: cleanText(body.methodology, 200), department: cleanText(body.department, 100),
    status: body.status === "inactive" ? "inactive" : "active",
    packageTestCodes: Array.isArray(body.packageTestCodes) ? Array.from(new Set(body.packageTestCodes.map((v) => cleanText(v, 40).toUpperCase()).filter(Boolean))).slice(0, 100) : [],
  };
}

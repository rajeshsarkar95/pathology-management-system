export const TEST_STATUSES = ["active", "inactive"] as const;
export const REFERENCE_GENDERS = ["all", "male", "female"] as const;

export interface TestReferenceRange {
  parameterName: string;
  gender: (typeof REFERENCE_GENDERS)[number];
  minAge?: number;
  maxAge?: number;
  low?: number;
  high?: number;
  criticalLow?: number;
  criticalHigh?: number;
  unit?: string;
  text?: string;
}

export interface TestCatalogItem {
  _id?: string;
  code: string;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  sampleType: string;
  sampleContainer: string;
  sampleVolume: string;
  collectionInstructions: string;
  preparationInstructions: string;
  price: number;
  discount: number;
  durationMinutes: number;
  referenceRanges: TestReferenceRange[];
  criticalLow?: number;
  criticalHigh?: number;
  isPackage: boolean;
  methodology: string;
  department: string;
  status: (typeof TEST_STATUSES)[number];
  packageTestCodes: string[];
  createdAt: string;
  updatedAt: string;
}

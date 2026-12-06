// ─── User & Auth ───────────────────────────────────────────────────────────────
export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
  role: "patient" | "admin";
  patientId: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export type ReportStatus = "pending" | "processing" | "completed";

export interface ReportParameter {
  name: string;
  value: string;
  unit: string;
  normalRange: string;
  status: "normal" | "high" | "low";
  critical?: boolean;
  percentile?: number;
}

export interface Report {
  _id: string;
  reportId: string;
  patientId: string;
  patientName: string;
  testName: string;
  testCode?: string;
  testCategory: TestCategory;
  status: ReportStatus;
  collectionDate: string;
  reportDate?: string;
  doctor: string;
  parameters?: ReportParameter[];
  pdfUrl?: string;
  notes?: string;
  branch?: string;
  amount?: number;
  paidAmount?: number;
  paymentStatus?: "paid" | "partial" | "pending";
  paymentMethod?: "UPI" | "Cash" | "Card" | "Corporate";
  approved?: boolean;
  approvedBy?: string;
  approvedAt?: string;
  delivered?: boolean;
  deliveredAt?: string;
  rejected?: boolean;
  rejectionReason?: string;
  createdAt: string;
}

// ─── Tests ────────────────────────────────────────────────────────────────────
export type TestCategory =
  | "cbc"
  | "thyroid"
  | "liver"
  | "kidney"
  | "diabetes"
  | "vitamin"
  | "lipid"
  | "fullbody"
  | "other";

export interface TestType {
  id: TestCategory;
  code?: string;
  category?: string;
  subcategory?: string;
  name: string;
  description: string;
  sampleType?: string;
  sampleContainer?: string;
  sampleVolume?: string;
  collectionInstructions?: string;
  preparationInstructions?: string;
  parameters: number;
  price: number;
  discount?: number;
  durationMinutes?: number;
  referenceRanges?: Array<{ parameterName: string; gender: "all" | "male" | "female"; minAge?: number; maxAge?: number; low?: number; high?: number; criticalLow?: number; criticalHigh?: number; unit?: string; text?: string }>;
  criticalLow?: number;
  criticalHigh?: number;
  methodology?: string;
  department?: string;
  status?: "active" | "inactive";
  isPackage?: boolean;
  packageTestCodes?: string[];
  icon: string;
  color: string;
  bgColor: string;
  turnaround: string;
}

// ─── Appointments ─────────────────────────────────────────────────────────────
export type CollectionType = "home" | "lab";

export interface Appointment {
  _id: string;
  patientName: string;
  phone: string;
  email?: string;
  testType: string;
  testCode?: string;
  collectionType: CollectionType;
  preferredDate: string;
  preferredTime: string;
  address?: string;
  notes?: string;
  status: "booked" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export interface DashboardStats {
  totalReports: number;
  completedReports: number;
  processingReports: number;
  pendingReports: number;
  abnormalCount: number;
}

// ─── Admin Stats ──────────────────────────────────────────────────────────────
export interface AdminStats {
  totalPatients: number;
  totalReports: number;
  todayAppointments: number;
  pendingReports: number;
  reportsThisMonth: number;
}

// ─── API Responses ────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

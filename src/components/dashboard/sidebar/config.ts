import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock3,
  ClipboardList,
  Copy,
  CreditCard,
  FileText,
  FlaskConical,
  FolderOpen,
  Home,
  LayoutDashboard,
  QrCode,
  Settings,
  ShieldCheck,
  Stethoscope,
  StickyNote,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { DashboardMenuItem, DashboardView } from "./types";

type PatientMenuGroup = {
  id: string;
  label: string;
  icon: NonNullable<DashboardMenuItem["icon"]>;
  view: DashboardView;
  items: string[];
};

const slug = (label: string) => label.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const patientMenuGroups: PatientMenuGroup[] = [
  { id: "patients-dashboard", label: "Patient Dashboard", icon: Activity, view: "overview", items: ["Overview", "Total Patients", "Today's Patients", "New Patients", "Returning Patients", "Male Patients", "Female Patients", "Corporate Patients", "Outstanding Payments", "Recent Registrations", "Recent Visits", "Patient Growth Analytics"] },
  { id: "patients-registration", label: "Patient Registration", icon: UserPlus, view: "Patientregistration", items: ["Patient Records", "Register New Patient", "Add New Patient", "Quick Patient Registration", "Walk-in Patient Registration", "Corporate Patient Registration", "Emergency Patient Registration", "Bulk Patient Import", "Import Patients from Excel", "Patient Registration History"] },
  { id: "patients-all", label: "All Patients", icon: Users, view: "Patientregistration", items: ["All Patients", "Active Patients", "Inactive Patients", "New Patients", "Returning Patients", "Regular Patients", "Corporate Patients", "Senior Citizen Patients", "Pediatric Patients", "Patients with Outstanding Balance", "Archived Patients", "Advanced Patient Search"] },
  { id: "patients-profiles", label: "Patient Profiles", icon: UserCircle, view: "Patientregistration", items: ["View Patient Profile", "Personal Information", "Contact Information", "Demographics", "Medical Information", "Family Medical History", "Patient Allergies", "Current Medications", "Previous Diseases", "Patient Documents", "Patient Notes", "Patient Activity Timeline", "Edit Patient Profile"] },
  { id: "patients-visits", label: "Patient Visits", icon: CalendarCheck, view: "HomeSampleCollection", items: ["All Visits", "New Visit Registration", "Today's Visits", "Upcoming Visits", "Completed Visits", "Cancelled Visits", "Walk-in Visits", "Follow-up Visits", "Visit History", "Visit Details"] },
  { id: "patients-medical-records", label: "Medical Records", icon: ClipboardList, view: "Patientregistration", items: ["Medical History", "Previous Diseases", "Chronic Conditions", "Past Surgeries", "Hospitalization History", "Current Medications", "Previous Medications", "Family Medical History", "Doctor Recommendations", "Medical Notes", "Clinical Observations"] },
  { id: "patients-test-history", label: "Patient Test History", icon: FlaskConical, view: "history", items: ["All Tests", "Today's Tests", "Previous Tests", "Pending Tests", "Completed Tests", "Cancelled Tests", "Test Details", "Test Results", "Test Trends", "Test History by Date", "Test History by Category"] },
  { id: "patients-reports", label: "Patient Reports", icon: FileText, view: "reports", items: ["All Reports", "Recent Reports", "Pending Reports", "Verified Reports", "Delivered Reports", "Previous Reports", "Download Reports", "Print Reports", "Report History", "Report Sharing History"] },
  { id: "patients-documents", label: "Patient Documents", icon: FolderOpen, view: "Patientregistration", items: ["All Documents", "Upload Documents", "Identity Documents", "Medical Prescriptions", "Previous Laboratory Reports", "Medical Records", "Insurance Documents", "Other Documents", "Document Categories", "Document History"] },
  { id: "patients-allergies", label: "Allergy Management", icon: AlertTriangle, view: "Patientregistration", items: ["All Allergies", "Add New Allergy", "Drug Allergies", "Food Allergies", "Environmental Allergies", "Chemical Allergies", "Mild Allergies", "Moderate Allergies", "Severe Allergies", "Critical Allergies", "Allergy History"] },
  { id: "patients-corporate", label: "Corporate Patients", icon: Building2, view: "Patientregistration", items: ["All Corporate Patients", "Add Corporate Patient", "Corporate Companies", "Company Employees", "Employee Registration", "Corporate Patient History", "Corporate Test History", "Corporate Billing", "Corporate Reports"] },
  { id: "patients-insurance", label: "Insurance Management", icon: ShieldCheck, view: "Patientregistration", items: ["All Insurance Records", "Add Insurance", "Insurance Providers", "Insurance Policies", "Active Insurance", "Expired Insurance", "Insurance Claims", "Coverage Details", "Insurance Documents", "Insurance History"] },
  { id: "patients-payments", label: "Patient Payments", icon: CreditCard, view: "reports", items: ["All Payments", "Payment History", "Paid Payments", "Pending Payments", "Partial Payments", "Refund History", "Payment Receipts", "Payment Methods", "Patient Invoices"] },
  { id: "patients-outstanding", label: "Outstanding Balances", icon: Wallet, view: "reports", items: ["All Outstanding Balances", "Pending Payments", "Partial Balances", "Overdue Payments", "Patient-wise Outstanding", "Corporate Outstanding", "Payment Reminders", "Collection History"] },
  { id: "patients-qr-barcode", label: "Patient QR & Barcode", icon: QrCode, view: "Patientregistration", items: ["Generate Patient QR Code", "Generate Patient Barcode", "Scan Patient QR", "Scan Patient Barcode", "Print Patient ID Card", "Download Patient ID Card", "Reprint Patient ID Card"] },
  { id: "patients-duplicates", label: "Duplicate Patient Management", icon: Copy, view: "Patientregistration", items: ["Duplicate Patient Detection", "Potential Duplicates", "Compare Patient Records", "Merge Patient Records", "Merged Patient History", "Merge Audit History"] },
  { id: "patients-notes", label: "Patient Notes", icon: StickyNote, view: "Patientregistration", items: ["All Notes", "Add New Note", "Medical Notes", "Administrative Notes", "Follow-up Notes", "Internal Staff Notes", "Important Notes", "Notes History"] },
  { id: "patients-analytics", label: "Patient Analytics & Reports", icon: BarChart3, view: "overview", items: ["Patient Registration Report", "Daily Patient Report", "Monthly Patient Report", "Yearly Patient Report", "Gender Distribution", "Age Group Distribution", "New vs Returning Patients", "Corporate Patient Report", "Patient Visit Report", "Patient Test Report", "Outstanding Balance Report", "Patient Retention Report"] },
  { id: "patients-settings", label: "Patient Settings", icon: Settings, view: "Patientregistration", items: ["Patient ID Configuration", "Patient Categories", "Patient Types", "Blood Groups", "Gender Options", "Document Categories", "Visit Types", "Patient Tags", "QR Code Settings", "Barcode Settings", "Duplicate Detection Rules", "Patient Data Export", "Patient Data Retention", "Patient Permissions", "Audit Logs"] },
];

const patientManagementItems: DashboardMenuItem[] = patientMenuGroups.map((group) => ({
  id: group.id,
  label: group.label,
  icon: group.icon,
  children: group.items.map((label) => ({
    id: `${group.id}-${slug(label)}`,
    label,
    view: group.view,
    intent: slug(label),
  })),
}));

export const DASHBOARD_NAVIGATION = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
  {
    id: "Doctor",
    label: "Doctor",
    icon: Stethoscope,
    children: [
      { id: "doctor-directory", label: "Doctor directory", view: "Doctor", intent: "directory" },
      { id: "add-doctor", label: "Add doctor", view: "Doctor", intent: "add" },
    ],
  },
  {
    id: "reports",
    label: "My Reports",
    icon: FileText,
    children: [
      { id: "all-reports", label: "All reports", view: "reports", intent: "all" },
      { id: "pending-reports", label: "Pending reports", view: "reports", intent: "pending" },
      { id: "completed-reports", label: "Completed reports", view: "reports", intent: "completed" },
    ],
  },
  {
    id: "history",
    label: "Test History",
    icon: Clock3,
    children: [
      { id: "all-history", label: "All test history", view: "history", intent: "all" },
      { id: "pending-history", label: "Pending tests", view: "history", intent: "pending" },
      { id: "completed-history", label: "Completed tests", view: "history", intent: "completed" },
    ],
  },
  ...patientManagementItems,
  {
    id: "HomeSampleCollection",
    label: "Home collection",
    icon: Home,
    children: [
      { id: "collection-schedule", label: "Collection schedule", view: "HomeSampleCollection", intent: "schedule" },
      { id: "new-collection-request", label: "New collection request", view: "HomeSampleCollection", intent: "new" },
    ],
  },
  { id: "book-test", label: "Book Test", icon: CalendarDays, href: "/#booking" },
] satisfies DashboardMenuItem[];

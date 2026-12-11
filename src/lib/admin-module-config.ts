export type AdminModuleId =
  | "patients" | "samples" | "home-collection" | "lab-operations" | "reports" | "doctors"
  | "billing" | "inventory" | "staff" | "quality" | "communication"
  | "branches" | "settings" | "system";

export type AdminFieldType = "text" | "textarea" | "date" | "number" | "email" | "tel" | "select";

export interface AdminFieldDefinition {
  key: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface AdminModuleDefinition {
  id: AdminModuleId;
  label: string;
  description: string;
  featureIds: string[];
  fields: AdminFieldDefinition[];
}

const status = (options: string[]) => ({
  key: "status", label: "Status", type: "select" as const, required: true, options,
});
const text = (key: string, label: string, required = true) => ({ key, label, type: "text" as const, required });
const note = { key: "notes", label: "Notes", type: "textarea" as const };

export const ADMIN_MODULES: Record<AdminModuleId, AdminModuleDefinition> = {
  patients: {
    id: "patients", label: "Patient Management", description: "Maintain patient history notes, profile updates, document references, and group membership records.",
    featureIds: ["patient-history", "patient-profile", "patient-documents", "patient-groups"],
    fields: [text("patientId", "Patient ID"), text("patientName", "Patient name"), { key: "recordType", label: "Record type", type: "select", required: true, options: ["History", "Profile update", "Document", "Group membership"] }, text("title", "Title"), { key: "documentReference", label: "Document reference / URL", type: "text", required: false }, { key: "date", label: "Record date", type: "date", required: true }, status(["Active", "Archived", "Needs review"]), note],
  },
  samples: {
    id: "samples", label: "Sample Management", description: "Register samples and move them through collection, receipt, processing, and storage.",
    featureIds: ["all-samples", "sample-registration", "sample-collection", "sample-receiving", "sample-processing", "sample-tracking", "sample-rejection", "sample-recollection", "sample-transfer", "sample-storage"],
    fields: [text("sampleId", "Sample ID"), text("patientName", "Patient name"), text("patientId", "Patient ID", false), text("testName", "Test"), text("sampleType", "Sample type"), { key: "collectedAt", label: "Collection date", type: "date", required: true }, { key: "receivedAt", label: "Received date", type: "date" }, { key: "priority", label: "Priority", type: "select", options: ["Routine", "Urgent", "STAT"], required: true }, status(["Registered", "Collected", "Received", "Processing", "Completed", "Rejected", "Recollection required", "Transferred", "Stored"]), note],
  },
  "home-collection": {
    id: "home-collection", label: "Home Collection", description: "Coordinate collection work, assign staff, and track routes and charges.",
    featureIds: ["collection-routes", "collection-charges"],
    fields: [text("recordId", "Record ID"), text("title", "Route / charge name"), text("patientName", "Patient name", false), { key: "scheduledAt", label: "Scheduled date", type: "date" }, text("address", "Collection address", false), text("phlebotomist", "Assigned phlebotomist", false), { key: "route", label: "Route", type: "text", required: false }, { key: "charge", label: "Collection charge", type: "number", required: false, min: 0 }, status(["Requested", "Assigned", "Scheduled", "In progress", "Completed", "Cancelled"]), note],
  },
  "lab-operations": {
    id: "lab-operations", label: "Laboratory Operations", description: "Manage worklists, assignments, equipment, reagents, and operational quality records.",
    featureIds: ["worklist", "pending-tests", "in-progress-tests", "completed-tests", "test-allocation", "technician-assignment", "quality-control-ops", "equipment-management", "reagent-management"],
    fields: [text("recordId", "Work item ID"), text("testName", "Test / equipment / reagent"), text("patientName", "Patient or owner", false), text("department", "Department", false), text("assignedTo", "Assigned to", false), { key: "dueDate", label: "Due date", type: "date" }, status(["Pending", "Assigned", "In progress", "On hold", "Completed", "Maintenance"]), note],
  },
  reports: {
    id: "reports", label: "Report Management", description: "Maintain report templates, signature records, and correction requests.",
    featureIds: ["report-templates", "digital-signatures", "report-corrections"],
    fields: [text("recordId", "Record ID"), text("reportId", "Report ID", false), text("patientName", "Patient", false), text("title", "Title / reason"), text("owner", "Assigned reviewer", false), { key: "requestedAt", label: "Date", type: "date", required: true }, status(["Draft", "Pending review", "Verified", "Approved", "Published", "Rejected", "Completed"]), note],
  },
  doctors: {
    id: "doctors", label: "Doctor Management", description: "Track referrals, commission statements, and doctor performance records.",
    featureIds: ["doctor-referrals", "referring-doctors", "doctor-commissions", "doctor-statements", "doctor-appointments", "doctor-schedules", "doctor-payments", "doctor-leave", "doctor-notes", "doctor-documents", "doctor-account-management", "doctor-activity", "doctor-reports", "doctor-settings"],
    fields: [text("doctorName", "Doctor name", false), text("doctorId", "Doctor ID", false), text("patientId", "Patient ID", false), text("patientName", "Patient / referral name", false), text("reference", "Reference / test", false), text("period", "Statement period", false), text("time", "Time", false), text("method", "Payment method", false), { key: "amount", label: "Amount / commission", type: "number", required: false, min: 0 }, { key: "rate", label: "Commission rate (%)", type: "number", required: false, min: 0, max: 100 }, { key: "date", label: "Date", type: "date", required: true }, status(["Pending", "Reviewed", "Approved", "Paid", "On hold", "Scheduled", "Completed", "Cancelled", "Archived", "Active", "Inactive"]), note],
  },
  billing: {
    id: "billing", label: "Billing & Payments", description: "Create and track invoices, payments, balances, discounts, taxes, and refunds.",
    featureIds: ["all-invoices", "create-invoice", "patient-billing", "payment-collection", "pending-payments", "due-payments", "refund-management", "discounts", "payment-history", "tax-management"],
    fields: [text("reference", "Invoice / payment reference"), text("patientName", "Patient name"), text("patientId", "Patient ID"), { key: "amount", label: "Amount", type: "number", required: true, min: 0 }, { key: "paidAmount", label: "Amount paid", type: "number", required: true, min: 0 }, { key: "dueDate", label: "Due date", type: "date" }, { key: "method", label: "Payment method", type: "select", options: ["Cash", "UPI", "Card", "Bank transfer", "Insurance", "Other"] }, status(["Draft", "Pending", "Partially paid", "Paid", "Overdue", "Refund requested", "Refunded", "Cancelled"]), note],
  },
  inventory: {
    id: "inventory", label: "Inventory Management", description: "Track laboratory stock, suppliers, purchase orders, adjustments, and expiry.",
    featureIds: ["inventory-dashboard", "all-inventory", "reagents", "chemicals", "lab-consumables", "equipment", "suppliers", "purchase-orders", "stock-management", "low-stock", "expiry-tracking", "stock-adjustments"],
    fields: [text("itemName", "Item name"), text("sku", "SKU / item code"), text("category", "Category"), { key: "quantity", label: "Quantity", type: "number", required: true, min: 0 }, text("unit", "Unit", false), { key: "reorderLevel", label: "Reorder level", type: "number", required: false, min: 0 }, text("supplier", "Supplier", false), { key: "expiryDate", label: "Expiry date", type: "date" }, status(["In stock", "Low stock", "Out of stock", "On order", "Expired", "Inactive"]), note],
  },
  staff: {
    id: "staff", label: "Staff Management", description: "Maintain staff records, assignments, roles, and attendance.",
    featureIds: ["all-staff", "add-staff", "pathologists", "lab-technicians", "phlebotomists", "receptionists", "accountants", "roles-permissions", "staff-attendance", "staff-performance", "collection-staff"],
    fields: [text("fullName", "Full name"), text("staffId", "Staff ID"), text("role", "Role"), { key: "phone", label: "Phone", type: "tel", required: false }, { key: "email", label: "Email", type: "email", required: false }, text("branch", "Branch", false), { key: "date", label: "Date / shift", type: "date" }, status(["Active", "On leave", "Inactive", "Pending"]), note],
  },
  quality: {
    id: "quality", label: "Quality Management", description: "Record internal and external quality checks, calibration, errors, and corrective actions.",
    featureIds: ["quality-control", "internal-quality", "external-quality", "calibration-records", "quality-reports", "error-tracking", "non-conformance", "quality-audit-logs"],
    fields: [text("recordId", "Record ID"), text("recordType", "Record type"), text("testOrEquipment", "Test / equipment", false), text("result", "Result", false), text("targetRange", "Target range", false), text("reviewedBy", "Reviewed by", false), { key: "date", label: "Review date", type: "date", required: true }, status(["Open", "Pass", "Fail", "Corrective action", "Closed"]), note],
  },
  communication: {
    id: "communication", label: "Communication", description: "Log patient communications and track delivery status across channels.",
    featureIds: ["sms-notifications", "whatsapp-notifications", "email-notifications", "patient-notifications", "report-notifications", "notification-templates", "communication-history"],
    fields: [{ key: "channel", label: "Channel", type: "select", required: true, options: ["SMS", "WhatsApp", "Email", "Phone", "Portal"] }, text("recipient", "Recipient"), text("subject", "Subject", false), { key: "message", label: "Message", type: "textarea", required: true }, { key: "sentAt", label: "Sent date", type: "date" }, status(["Draft", "Queued", "Sent", "Delivered", "Failed", "Read"]), note],
  },
  branches: {
    id: "branches", label: "Branch Management", description: "Maintain branch profiles, staffing, inventory, and operational status.",
    featureIds: ["all-branches", "add-branch", "branch-configuration", "branch-staff", "branch-inventory", "branch-reports", "branch-performance"],
    fields: [text("branchName", "Branch name"), text("branchCode", "Branch code"), text("address", "Address"), text("city", "City"), { key: "phone", label: "Phone", type: "tel", required: false }, text("manager", "Branch manager", false), status(["Active", "Setup", "Temporarily closed", "Inactive"]), note],
  },
  settings: {
    id: "settings", label: "Settings", description: "Store auditable laboratory configuration and operational settings.",
    featureIds: ["laboratory-profile", "general-settings", "test-configuration", "report-configuration", "billing-settings", "notification-settings", "payment-gateway", "api-integrations", "backup-restore", "security-settings"],
    fields: [text("settingKey", "Setting name"), text("category", "Category"), { key: "settingValue", label: "Value", type: "textarea", required: true }, text("description", "Description", false), status(["Active", "Inactive", "Needs review"]), note],
  },
  system: {
    id: "system", label: "System Administration", description: "Keep an administrative register of user access, audit events, and system operations.",
    featureIds: ["user-management", "system-roles", "activity-logs", "audit-logs", "system-logs", "subscription-management", "database-management"],
    fields: [text("eventType", "Event / record type"), text("actor", "User / actor", false), text("action", "Action", false), text("target", "Target", false), { key: "date", label: "Date", type: "date", required: true }, status(["Recorded", "Under review", "Resolved", "Archived"]), note],
  },
};

export function isAdminModuleId(value: string): value is AdminModuleId {
  return Object.prototype.hasOwnProperty.call(ADMIN_MODULES, value);
}

export function isAdminModuleFeature(moduleId: AdminModuleId, featureId: string): boolean {
  return ADMIN_MODULES[moduleId].featureIds.includes(featureId);
}

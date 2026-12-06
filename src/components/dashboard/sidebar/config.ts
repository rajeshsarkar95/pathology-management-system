import {
  CalendarDays,
  Clock3,
  FileText,
  Home,
  LayoutDashboard,
  Stethoscope,
  UserRound,
} from "lucide-react";
import type { DashboardMenuItem } from "./types";

export const DASHBOARD_NAVIGATION: DashboardMenuItem[] = [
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
  {
    id: "Patientregistration",
    label: "Patient Registration",
    icon: UserRound,
    children: [
      { id: "patient-records", label: "Patient records", view: "Patientregistration", intent: "records" },
      { id: "register-patient", label: "Register new patient", view: "Patientregistration", intent: "register" },
    ],
  },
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
];

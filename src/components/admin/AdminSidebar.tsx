"use client";

import { useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";
import {
  Activity, BadgeDollarSign, BarChart3, Beaker, Bell, Building2, CalendarDays,
  ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, ClipboardList, Clock3, FileText,
  FlaskConical, FolderKanban, Gauge, Home, Layers3, Microscope, Package, PackageCheck,
  Search, Settings2, ShieldCheck, Stethoscope, TestTube2, UserCog, Users, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminView = "analytics" | "upload" | "reports" | "patients" | "patient-dashboard" | "appointments" | "tests" | "doctors" | "module";

export interface NavigationNode {
  id: string;
  label: string;
  icon: ElementType;
  view?: AdminView;
  children?: NavigationNode[];
}

type LeafSpec = readonly [id: string, label: string, view?: AdminView];

function section(id: string, label: string, icon: ElementType, entries: readonly LeafSpec[]): NavigationNode {
  return {
    id,
    label,
    icon,
    children: entries.map(([childId, childLabel, view]) => ({ id: childId, label: childLabel, icon, view })),
  };
}

export const ADMIN_NAVIGATION: NavigationNode[] = [
  section("dashboard", "Dashboard", BarChart3, [
    ["overview", "Overview", "analytics"], ["analytics-reports", "Analytics & Reports", "analytics"],
    ["todays-appointments", "Today's Appointments", "appointments"], ["todays-samples", "Today's Sample Collection", "appointments"],
    ["pending-reports", "Pending Reports", "reports"], ["revenue-overview", "Revenue Overview", "analytics"],
    ["recent-activities", "Recent Activities", "analytics"],
  ]),
  section("patients", "Patient Management", Users, [
    ["all-patients", "All Patients", "patients"], ["add-patient", "Add New Patient", "patients"],
    ["patient-registration", "Patient Registration", "patients"], ["patient-history", "Patient History"],
    ["patient-profile", "Patient Profile"], ["patient-documents", "Patient Documents"], ["patient-groups", "Patient Groups"],
  ]),
  section("patient-dashboard", "Patient Dashboard", Users, [
    ["patients-dashboard-overview", "Overview", "patient-dashboard"],
    ["patients-dashboard-total-patients", "Total Patients", "patient-dashboard"],
    ["patients-dashboard-todays-patients", "Today's Patients", "patient-dashboard"],
    ["patients-dashboard-new-patients", "New Patients", "patient-dashboard"],
    ["patients-dashboard-returning-patients", "Returning Patients", "patient-dashboard"],
    ["patients-dashboard-male-patients", "Male Patients", "patient-dashboard"],
    ["patients-dashboard-female-patients", "Female Patients", "patient-dashboard"],
    ["patients-dashboard-corporate-patients", "Corporate Patients", "patient-dashboard"],
    ["patients-dashboard-outstanding-payments", "Outstanding Payments", "patient-dashboard"],
    ["patients-dashboard-recent-registrations", "Recent Registrations", "patient-dashboard"],
    ["patients-dashboard-recent-visits", "Recent Visits", "patient-dashboard"],
    ["patients-dashboard-growth-analytics", "Patient Growth Analytics", "patient-dashboard"],
  ]),
  section("appointments", "Appointment Management", CalendarDays, [
    ["all-appointments", "All Appointments", "appointments"], ["book-appointment", "Book Appointment", "appointments"],
    ["upcoming-appointments", "Upcoming Appointments", "appointments"], ["completed-appointments", "Completed Appointments", "appointments"],
    ["cancelled-appointments", "Cancelled Appointments", "appointments"], ["walk-in-patients", "Walk-in Patients", "appointments"],
    ["appointment-calendar", "Appointment Calendar", "appointments"],
  ]),
  {
    id: "tests", label: "Test Management", icon: FlaskConical, children: [
      { id: "all-tests", label: "All Tests", icon: FlaskConical, view: "tests" },
      { id: "add-test", label: "Add New Test", icon: Beaker, view: "tests" },
      { id: "test-categories", label: "Test Categories", icon: Layers3, view: "tests", children: [
        { id: "test-subcategories", label: "Test Subcategories", icon: FolderKanban, view: "tests" },
      ] },
      { id: "test-packages", label: "Test Packages", icon: PackageCheck, view: "tests" },
      { id: "test-parameters", label: "Test Parameters", icon: ClipboardList, view: "tests", children: [
        { id: "reference-ranges", label: "Reference Ranges", icon: Gauge, view: "tests", children: [
          { id: "gender-reference-ranges", label: "Gender-specific Ranges", icon: Users, view: "tests" },
          { id: "age-reference-ranges", label: "Age-specific Ranges", icon: Clock3, view: "tests" },
        ] },
        { id: "critical-values", label: "Critical Values", icon: Bell, view: "tests" },
      ] },
      { id: "test-methods", label: "Test Methods", icon: Microscope, view: "tests" },
      { id: "test-pricing", label: "Test Pricing", icon: BadgeDollarSign, view: "tests" },
    ],
  },
  section("samples", "Sample Management", TestTube2, [
    ["all-samples", "All Samples"], ["sample-registration", "Sample Registration"], ["sample-collection", "Sample Collection"],
    ["sample-receiving", "Sample Receiving"], ["sample-processing", "Sample Processing"], ["sample-tracking", "Sample Tracking"],
    ["sample-rejection", "Sample Rejection"], ["sample-recollection", "Sample Recollection"], ["sample-transfer", "Sample Transfer"], ["sample-storage", "Sample Storage"],
  ]),
  section("home-collection", "Home Collection", Home, [
    ["collection-dashboard", "Home Collection Dashboard", "appointments"], ["new-collection", "New Collection Request", "appointments"],
    ["collection-appointments", "Collection Appointments", "appointments"], ["assign-phlebotomist", "Assign Phlebotomist", "appointments"],
    ["collection-staff", "Collection Staff"], ["collection-tracking", "Collection Tracking", "appointments"],
    ["collection-routes", "Collection Routes"], ["collection-charges", "Collection Charges"], ["completed-collections", "Completed Collections", "appointments"],
  ]),
  section("lab-operations", "Laboratory Operations", Microscope, [
    ["worklist", "Worklist"], ["pending-tests", "Pending Tests"], ["in-progress-tests", "In-Progress Tests"],
    ["completed-tests", "Completed Tests"], ["test-allocation", "Test Allocation"], ["technician-assignment", "Lab Technician Assignment"],
    ["quality-control-ops", "Quality Control"], ["equipment-management", "Equipment Management"], ["reagent-management", "Reagent Management"],
  ]),
  section("reports", "Report Management", FileText, [
    ["all-reports", "All Reports", "reports"], ["create-report", "Create Report", "upload"], ["reports-pending", "Pending Reports", "reports"],
    ["draft-reports", "Draft Reports", "reports"], ["verified-reports", "Verified Reports", "reports"], ["approved-reports", "Approved Reports", "reports"],
    ["published-reports", "Published Reports", "reports"], ["report-templates", "Report Templates"], ["digital-signatures", "Digital Signatures"],
    ["report-corrections", "Report Corrections"], ["download-reports", "Download Reports", "reports"],
  ]),
  section("doctors", "Doctor Management", Stethoscope, [
    ["all-doctors", "All Doctors", "doctors"], ["add-doctor", "Add Doctor", "doctors"], ["doctor-referrals", "Doctor Referrals"],
    ["referring-doctors", "Referring Doctors"], ["doctor-appointments", "Doctor Appointments"], ["doctor-schedules", "Doctor Schedules"],
    ["doctor-commissions", "Doctor Commissions"], ["doctor-statements", "Doctor Statements"], ["doctor-payments", "Doctor Payments"],
    ["doctor-leave", "Leave Management"], ["doctor-notes", "Doctor Notes"], ["doctor-documents", "Doctor Documents"],
    ["doctor-account-management", "Doctor Accounts"], ["doctor-activity", "Activity Timeline"], ["doctor-reports", "Doctor Reports"], ["doctor-settings", "Doctor Settings"],
    ["doctor-performance", "Doctor Performance", "analytics"],
  ]),
  section("billing", "Billing & Payments", Wallet, [
    ["all-invoices", "All Invoices"], ["create-invoice", "Create Invoice"], ["patient-billing", "Patient Billing"],
    ["payment-collection", "Payment Collection"], ["pending-payments", "Pending Payments"], ["due-payments", "Due Payments"],
    ["refund-management", "Refund Management"], ["discounts", "Discounts"], ["payment-history", "Payment History"], ["tax-management", "Tax Management"],
  ]),
  section("inventory", "Inventory Management", Package, [
    ["inventory-dashboard", "Inventory Dashboard"], ["all-inventory", "All Inventory"], ["reagents", "Reagents"], ["chemicals", "Chemicals"],
    ["lab-consumables", "Laboratory Consumables"], ["equipment", "Equipment"], ["suppliers", "Suppliers"], ["purchase-orders", "Purchase Orders"],
    ["stock-management", "Stock Management"], ["low-stock", "Low Stock Alerts"], ["expiry-tracking", "Expiry Tracking"], ["stock-adjustments", "Stock Adjustments"],
  ]),
  section("staff", "Staff Management", UserCog, [
    ["all-staff", "All Staff"], ["add-staff", "Add Staff"], ["pathologists", "Pathologists"],
    ["lab-technicians", "Lab Technicians"], ["phlebotomists", "Phlebotomists"], ["receptionists", "Receptionists"],
    ["accountants", "Accountants"], ["roles-permissions", "Roles & Permissions"], ["staff-attendance", "Attendance"], ["staff-performance", "Staff Performance"],
  ]),
  section("quality", "Quality Management", ShieldCheck, [
    ["quality-control", "Quality Control"], ["internal-quality", "Internal Quality Control"], ["external-quality", "External Quality Assessment"],
    ["calibration-records", "Calibration Records"], ["quality-reports", "Quality Reports"], ["error-tracking", "Error Tracking"],
    ["non-conformance", "Non-Conformance Reports"], ["quality-audit-logs", "Audit Logs"],
  ]),
  section("analytics", "Reports & Analytics", BarChart3, [
    ["revenue-reports", "Revenue Reports", "analytics"], ["patient-reports", "Patient Reports", "analytics"], ["test-reports", "Test Reports", "analytics"],
    ["sample-reports", "Sample Reports", "analytics"], ["doctor-reports", "Doctor Reports", "analytics"], ["home-collection-reports", "Home Collection Reports", "analytics"],
    ["inventory-reports", "Inventory Reports", "analytics"], ["staff-reports", "Staff Reports", "analytics"], ["financial-reports", "Financial Reports", "analytics"],
    ["performance-analytics", "Performance Analytics", "analytics"],
  ]),
  section("communication", "Communication", Bell, [
    ["sms-notifications", "SMS Notifications"], ["whatsapp-notifications", "WhatsApp Notifications"], ["email-notifications", "Email Notifications"],
    ["patient-notifications", "Patient Notifications"], ["report-notifications", "Report Notifications"], ["notification-templates", "Notification Templates"],
    ["communication-history", "Communication History"],
  ]),
  section("branches", "Branch Management", Building2, [
    ["all-branches", "All Branches"], ["add-branch", "Add Branch"], ["branch-configuration", "Branch Configuration"],
    ["branch-staff", "Branch Staff"], ["branch-inventory", "Branch Inventory"], ["branch-reports", "Branch Reports"],
    ["branch-performance", "Branch Performance"],
  ]),
  section("settings", "Settings", Settings2, [
    ["laboratory-profile", "Laboratory Profile"], ["general-settings", "General Settings"], ["test-configuration", "Test Configuration"],
    ["report-configuration", "Report Configuration"], ["billing-settings", "Billing Settings"], ["notification-settings", "Notification Settings"],
    ["payment-gateway", "Payment Gateway"], ["api-integrations", "API Integrations"], ["backup-restore", "Backup & Restore"], ["security-settings", "Security Settings"],
  ]),
  section("system", "System Administration", ClipboardCheck, [
    ["user-management", "User Management"], ["system-roles", "Roles & Permissions"], ["activity-logs", "Activity Logs"],
    ["audit-logs", "Audit Logs"], ["system-logs", "System Logs"], ["subscription-management", "Subscription Management"], ["database-management", "Database Management"],
  ]),
];

function containsActive(node: NavigationNode, activeId: string): boolean {
  return node.id === activeId || Boolean(node.children?.some((child) => containsActive(child, activeId)));
}

function filterTree(nodes: NavigationNode[], query: string): NavigationNode[] {
  if (!query) return nodes;
  const normalized = query.toLowerCase();
  return nodes.flatMap((node) => {
    const children = node.children ? filterTree(node.children, query) : undefined;
    if (node.label.toLowerCase().includes(normalized)) return [{ ...node }];
    return children?.length ? [{ ...node, children }] : [];
  });
}

interface NavigationItemProps {
  node: NavigationNode;
  activeId: string;
  expanded: Set<string>;
  searchActive: boolean;
  depth: number;
  onToggle: (id: string) => void;
  onSelect: (node: NavigationNode, path: string[]) => void;
  parentPath: string[];
  onClose: () => void;
  collapsed: boolean;
  onExpandSidebar: () => void;
}

function NavigationItem({ node, activeId, expanded, searchActive, depth, onToggle, onSelect, parentPath, onClose, collapsed, onExpandSidebar }: NavigationItemProps) {
  const hasChildren = Boolean(node.children?.length);
  const open = searchActive || expanded.has(node.id) || containsActive(node, activeId);
  const active = containsActive(node, activeId);
  const Icon = node.icon;
  const path = [...parentPath, node.label];

  return (
    <div className="relative">
      <button
        type="button"
        title={collapsed || depth > 0 ? node.label : undefined}
        aria-expanded={hasChildren ? open : undefined}
        aria-controls={hasChildren ? `nav-children-${node.id}` : undefined}
        onClick={() => {
          if (collapsed) onExpandSidebar();
          if (hasChildren) onToggle(node.id);
          else { onSelect(node, path); onClose(); }
        }}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl py-2.5 pr-3 text-left text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
          collapsed && depth === 0 ? "justify-center px-0" : depth === 0 ? "pl-3" : depth === 1 ? "pl-8" : "pl-12",
          active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        )}
      >
        <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600")} />
        <span className={cn("min-w-0 flex-1 truncate", collapsed && "md:hidden")}>{node.label}</span>
        {hasChildren && !collapsed && <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} />}
      </button>
      {hasChildren && !collapsed && (
        <div id={`nav-children-${node.id}`} className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} aria-hidden={!open}>
          <div className="min-h-0 overflow-hidden">
            <div className="ml-5 border-l border-slate-200/80 py-1">
              {node.children?.map((child) => <NavigationItem key={child.id} node={child} activeId={activeId} expanded={expanded} searchActive={searchActive} depth={depth + 1} onToggle={onToggle} onSelect={onSelect} parentPath={path} onClose={onClose} collapsed={collapsed} onExpandSidebar={onExpandSidebar} />)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AdminSidebarProps {
  activeId: string;
  adminName: string;
  mobileOpen: boolean;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onClose: () => void;
  onSelect: (node: NavigationNode, breadcrumb: string[]) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export default function AdminSidebar({ activeId, adminName, mobileOpen, searchValue, onSearchChange, onClose, onSelect, collapsed, onToggleCollapsed }: AdminSidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["dashboard"]));
  const filtered = useMemo(() => filterTree(ADMIN_NAVIGATION, searchValue.trim()), [searchValue]);

  useEffect(() => {
    if (!activeId) return;
    const path = new Set<string>();
    function find(nodes: NavigationNode[], parents: string[] = []): boolean {
      for (const node of nodes) {
        const nextParents = [...parents, node.id];
        if (node.id === activeId) {
          nextParents.slice(0, -1).forEach((id) => path.add(id));
          return true;
        }
        if (node.children && find(node.children, nextParents)) return true;
      }
      return false;
    }
    find(ADMIN_NAVIGATION);
    setExpanded((current) => new Set([...Array.from(current), ...Array.from(path)]));
  }, [activeId]);

  const toggle = (id: string) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const initials = adminName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "AD";

  return (
    <>
      {mobileOpen && <button type="button" className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden" aria-label="Close navigation" onClick={onClose} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white shadow-2xl shadow-slate-900/10 transition-all duration-200 md:z-30 md:shadow-none", collapsed ? "md:w-20" : "md:w-[17rem]", mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0")} aria-label="Admin navigation">
        <div className={cn("flex items-center gap-3 border-b border-slate-100 px-5 py-4", collapsed && "md:justify-center md:px-2")}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-900/20"><Activity className="h-5 w-5" /></span>
          <div className={cn("min-w-0 flex-1", collapsed && "md:hidden")}><p className="truncate text-sm font-bold tracking-tight text-slate-900">LAL Pathology</p><p className="text-[11px] font-medium text-slate-500">Laboratory workspace</p></div>
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700", collapsed && "md:hidden")} title={adminName}>{initials}</span>
        </div>
        <div className={cn("px-3 pb-2 pt-3", collapsed && "md:px-2")}>
          {collapsed && <button type="button" title="Expand sidebar to search" aria-label="Expand sidebar to search" onClick={onToggleCollapsed} className="mb-2 hidden h-10 w-full items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 md:flex"><Search className="h-4 w-4" /></button>}
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={searchValue} onChange={(event) => onSearchChange(event.target.value)} className={cn("w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50", collapsed && "md:hidden")} placeholder="Search navigation" aria-label="Search navigation" />
            {searchValue && <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-1 text-[10px] text-slate-400 hover:bg-slate-200" onClick={() => onSearchChange("")}>Clear</button>}
          </label>
        </div>
        <nav className={cn("flex-1 space-y-0.5 overflow-y-auto px-3 pb-4 pt-1", collapsed && "md:px-2")} aria-label="Laboratory modules">
          {filtered.length ? filtered.map((node) => <NavigationItem key={node.id} node={node} activeId={activeId} expanded={expanded} searchActive={Boolean(searchValue.trim())} depth={0} onToggle={toggle} onSelect={onSelect} parentPath={[]} onClose={onClose} collapsed={collapsed} onExpandSidebar={onToggleCollapsed} />) : <p className="px-3 py-8 text-center text-xs text-slate-500">No navigation items match.</p>}
        </nav>
        <div className={cn("border-t border-slate-100 p-3", collapsed && "md:p-2")}>
          <button type="button" onClick={onToggleCollapsed} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="hidden h-10 w-full items-center justify-center gap-2 rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 md:flex">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /><span className="text-[10px] font-medium">Collapse sidebar</span></>}
          </button>
          {!collapsed && <p className="mt-1 rounded-xl bg-slate-50 px-3 py-2 text-[10px] font-medium text-slate-500 md:hidden">Laboratory operations · Admin</p>}
        </div>
      </aside>
    </>
  );
}

"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, Bell, ChevronDown, ChevronLeft, ChevronRight, FilePlus2, Home, LogOut, Menu, Search, UserCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DashboardAnalytics, { type QuickActionTarget } from "@/components/dashboard/DashboardAnalytics";
import AddDoctors from "@/components/dashboard/AddDoctors";
import AdminSidebar, { ADMIN_NAVIGATION, type AdminView, type NavigationNode } from "@/components/admin/AdminSidebar";
import AdminUpload from "@/components/admin/AdminUpload";
import AdminReports from "@/components/admin/AdminReports";
import AdminPatients from "@/components/admin/AdminPatients";
import PatientDashboardWorkspace from "@/components/admin/PatientDashboardWorkspace";
import AdminAppointments from "@/components/admin/AdminAppointments";
import AdminTests from "@/components/admin/AdminTests";
import AdminModuleWorkspace from "@/components/admin/AdminModuleWorkspace";
import { ADMIN_MODULES, type AdminModuleId } from "@/lib/admin-module-config";

const MODULE_DESCRIPTIONS: Record<string, string> = {
  samples: "Register and track laboratory samples through collection, receipt, processing, and storage.",
  "home-collection": "Coordinate patient collection requests, routes, and phlebotomist assignments.",
  "lab-operations": "Manage laboratory worklists, allocations, equipment, reagents, and quality control.",
  billing: "Manage invoices, payment collection, refunds, discounts, and financial records.",
  inventory: "Track laboratory supplies, stock levels, suppliers, purchase orders, and expiry dates.",
  staff: "Manage laboratory team members, roles, attendance, and performance.",
  quality: "Review quality control, calibration, non-conformance, and audit records.",
  communication: "Manage patient and report notifications and communication templates.",
  branches: "Configure laboratory branches and review their teams, inventory, and performance.",
  settings: "Configure laboratory, report, billing, notification, payment, and security settings.",
  system: "Manage users, permissions, audit records, subscriptions, and system operations.",
};

function findNode(nodes: NavigationNode[], id: string): NavigationNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = node.children && findNode(node.children, id);
    if (child) return child;
  }
}

function findPath(nodes: NavigationNode[], id: string, path: string[] = []): string[] | undefined {
  for (const node of nodes) {
    const next = [...path, node.label];
    if (node.id === id) return next;
    const childPath = node.children && findPath(node.children, id, next);
    if (childPath) return childPath;
  }
}

export default function AdminPage() {
  const router = useRouter();
  const [view, setView] = useState<AdminView>("analytics");
  const [activeId, setActiveId] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminName, setAdminName] = useState("Admin");
  const [navSearch, setNavSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [branch, setBranch] = useState("all");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationItems, setNotificationItems] = useState<Array<{ _id: string; fields: Record<string, string | number>; updatedAt: string }>>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  useEffect(() =>{
    let active = true;
    async function verifyAdmin() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/auth/me", { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.data?.user) {
          localStorage.removeItem("token"); localStorage.removeItem("user");
          document.cookie = "token=; path=/; max-age=0";
          if (active) router.replace("/login");
          return;
        }
        const user = json.data.user;
        localStorage.setItem("user", JSON.stringify(user));
        if (user.role !== "admin") { if (active) router.replace("/dashboard"); return; }
        if (active) { setAdminName(user.name || "Admin"); setCheckingAuth(false); }
      } catch { if (active) router.replace("/login"); }
    }
    verifyAdmin();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!notificationsOpen) return;
    let active = true;
    async function loadNotifications() {
      setNotificationsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("/api/admin/modules/communication?feature=communication-history&limit=5", { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        const json = await response.json();
        if (active && response.ok && json.success) setNotificationItems(json.data || []);
      } catch {
        if (active) setNotificationItems([]);
      } finally {
        if (active) setNotificationsLoading(false);
      }
    }
    void loadNotifications();
    return () => { active = false; };
  }, [notificationsOpen]);

  const activeNode = useMemo(() => findNode(ADMIN_NAVIGATION, activeId), [activeId]);
  const activeModule = useMemo(() => Object.values(ADMIN_MODULES).find((module) => module.featureIds.includes(activeId)), [activeId]);
  const breadcrumb = useMemo(() => findPath(ADMIN_NAVIGATION, activeId) || ["Dashboard", "Overview"], [activeId]);

  const selectNode = (node: NavigationNode) => {
    setActiveId(node.id);
    setView(node.view || "module");
    setMobileMenuOpen(false);
    setGlobalSearch("");
  };

  const navigate = (target: QuickActionTarget) => {
    const idByTarget: Partial<Record<QuickActionTarget, string>> = {
      upload: "create-report", reports: "all-reports", patients: "all-patients",
      appointments: "all-appointments", tests: "all-tests",
    };
    const id = idByTarget[target];
    if (id) { const node = findNode(ADMIN_NAVIGATION, id); if (node) selectNode(node); }
  };

  const submitGlobalSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = globalSearch.trim().toLowerCase();
    if (!query) return;
    const match = (nodes: NavigationNode[]): NavigationNode | undefined => {
      for (const node of nodes){
        if (node.label.toLowerCase().includes(query) && !node.children?.length) return node;
        const child = node.children && match(node.children);
        if (child) return child;
      }
    };
    const node = match(ADMIN_NAVIGATION);
    if (node) selectNode(node);
    else setNavSearch(globalSearch);
  };

  const signOut = () => {
    localStorage.removeItem("token"); localStorage.removeItem("user");
    document.cookie = "token=; path=/; max-age=0";
    router.replace("/login");
  };

  if (checkingAuth) return <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><div className="flex flex-col items-center gap-3"><div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-xl bg-slate-900"><Activity className="h-5 w-5 text-white" /></div><p className="text-sm font-medium text-slate-600">Loading admin portal...</p></div></div>;

  const initials = adminName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "AD";
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar 
      activeId={activeId} 
      adminName={adminName} 
      mobileOpen={mobileMenuOpen} 
      searchValue={navSearch} 
      onSearchChange={setNavSearch} 
      onClose={() => setMobileMenuOpen(false)} 
      onSelect={(node) => 
      selectNode(node)} 
      collapsed={sidebarCollapsed} 
      onToggleCollapsed={() => 
      setSidebarCollapsed((collapsed) => !collapsed)} 
      />
      <main className={cn("min-h-screen transition-[margin] duration-200", sidebarCollapsed ? "md:ml-20" : "md:ml-[17rem]")}>
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-h-10 items-center gap-3">
            <button type="button" onClick={() => setMobileMenuOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
            <button type="button" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} className="hidden rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 md:inline-flex" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>{sidebarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}</button>
            <form onSubmit={submitGlobalSearch} className="relative hidden max-w-md flex-1 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search modules and pages" aria-label="Search modules and pages" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
            </form>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500"> <span className="hidden xl:inline">Branch</span>
                <select aria-label="Select branch" value={branch} onChange={(event) => setBranch(event.target.value)} className="max-w-28 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 outline-none focus:border-indigo-300 sm:max-w-36 sm:text-xs">
                  <option value="all">All branches</option><option>Dehradun Main Lab</option><option>Rajpur Road Center</option><option>Clement Town Hub</option><option>Rishikesh Diagnostics</option>
                </select>
              </label>
              <button type="button" onClick={() => navigate("upload")} className="hidden items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:flex"><FilePlus2 className="h-4 w-4" /><span className="hidden xl:inline">Create report</span></button>
              <div className="relative">

                <button type="button" 
                onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false); }} className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" aria-label="Notifications" aria-expanded={notificationsOpen}><Bell className="h-[18px] w-[18px]" /></button>
                
                {notificationsOpen && <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"><div className="flex items-center justify-between px-1 py-1"><p className="text-sm font-semibold text-slate-900">Communication history</p><button type="button" onClick={() => { const node = findNode(ADMIN_NAVIGATION, "communication-history"); if (node) selectNode(node); setNotificationsOpen(false); }} className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800">View all</button></div>{notificationsLoading ? <p className="px-1 py-4 text-xs text-slate-500">Loading recent records...</p> : notificationItems.length ? <div className="mt-1 divide-y divide-slate-100">{notificationItems.map((item) => <button key={item._id} type="button" onClick={() => { const node = findNode(ADMIN_NAVIGATION, "communication-history"); if (node) selectNode(node); setNotificationsOpen(false); }} className="block w-full rounded-lg px-2 py-2.5 text-left hover:bg-slate-50"><span className="flex items-center justify-between gap-3"><span className="truncate text-xs font-semibold text-slate-800">{String(item.fields.subject || item.fields.channel || "Communication")}</span><span className="shrink-0 text-[10px] text-slate-400">{item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : ""}</span></span><span className="mt-1 block truncate text-[11px] text-slate-500">{String(item.fields.recipient || "")}{item.fields.status ? ` · ${String(item.fields.status)}` : ""}</span></button>)}</div> : <p className="px-1 py-4 text-xs text-slate-500">No communication records yet.</p>}</div>}
              </div>
              <div className="relative">
                <button type="button" onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false); }} className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-slate-100" aria-expanded={profileOpen} aria-label="Open profile menu"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">{initials}</span><span className="hidden text-left sm:block"><span className="block max-w-28 truncate text-xs font-semibold text-slate-800">{adminName}</span><span className="block text-[10px] text-slate-500">Administrator</span></span><ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" /></button>
                {profileOpen && <div className="absolute right-0 top-12 z-50 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"><button type="button" onClick={() => { const node = findNode(ADMIN_NAVIGATION, "general-settings"); if (node) selectNode(node); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"><UserCircle2 className="h-4 w-4" />Settings</button><button type="button" onClick={() => router.push("/")} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"><Home className="h-4 w-4" />Back to site</button><button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"><LogOut className="h-4 w-4" />Sign out</button></div>}
              </div>
            </div>
          </div>
          <form onSubmit={submitGlobalSearch} className="relative mt-3 md:hidden"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search modules and pages" aria-label="Search modules and pages" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-300 focus:bg-white" /></form>
        </header>

        <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-400">{breadcrumb.map((part, index) => <span key={`${part}-${index}`} className="flex items-center gap-2"><span className={cn(index === breadcrumb.length - 1 && "font-semibold text-slate-700")}>{part}</span>{index < breadcrumb.length - 1 && <span aria-hidden="true">/</span>}</span>)}</nav>
          {view === "analytics" && <DashboardAnalytics userName={adminName} mode="admin" onNavigate={navigate} branchFilter={branch} />}
          {view === "upload" && <AdminUpload />}
          {view === "reports" && <AdminReports />}
          {view === "patients" && <AdminPatients />}
          {view === "patient-dashboard" && <PatientDashboardWorkspace section={activeId} onNavigate={(id) => { const node = findNode(ADMIN_NAVIGATION, id); if (node) selectNode(node); }} />}
          {view === "appointments" && <AdminAppointments />}
          {view === "tests" && <AdminTests />}
          {view === "doctors" && <AddDoctors />}
          {view === "module" && activeModule && <AdminModuleWorkspace moduleId={activeModule.id as AdminModuleId} featureId={activeId} featureLabel={activeNode?.label || activeId} />}
          {view === "module" && !activeModule && <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><UserCircle2 className="h-6 w-6" /></div><h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900">{activeNode?.label || "Laboratory module"}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{MODULE_DESCRIPTIONS[activeId] || `${activeNode?.label || "This section"} is part of the laboratory navigation.`}</p><div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">This module has no separate workflow configured.</div><button type="button" onClick={() => selectNode(findNode(ADMIN_NAVIGATION, "overview")!)} className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Return to dashboard</button></section>}
        </div>
      </main>
    </div>
  );
}

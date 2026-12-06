"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Upload,
  FileText,
  Users,
  Calendar,
  FlaskConical,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DashboardAnalytics, { type QuickActionTarget } from "@/components/dashboard/DashboardAnalytics";
import AdminUpload from "@/components/admin/AdminUpload";
import AdminReports from "@/components/admin/AdminReports";
import AdminPatients from "@/components/admin/AdminPatients";
import AdminAppointments from "@/components/admin/AdminAppointments";
import AdminTests from "@/components/admin/AdminTests";

type AdminView = "analytics" | "upload" | "reports" | "patients" | "appointments" | "tests";

const sidebarItems: { id: AdminView; label: string; icon: React.ElementType }[] = [
  { id: "analytics", label: "Dashboard & Analytics", icon: BarChart3 },
  { id: "upload", label: "Upload Report", icon: Upload },
  { id: "reports", label: "Manage Reports", icon: FileText },
  { id: "patients", label: "All Patients", icon: Users },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "tests", label: "Test Catalogue", icon: FlaskConical },
];

export default function AdminPage() {
  const router = useRouter();
  const [view, setView] = useState<AdminView>("analytics");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminName, setAdminName] = useState("Admin");

  useEffect(() => {
    let active = true;
    async function verifyAdmin() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/auth/me", {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.data?.user) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          document.cookie = "token=; path=/; max-age=0";
          if (active) router.replace("/login");
          return;
        }
        const user = json.data.user;
        localStorage.setItem("user", JSON.stringify(user));
        if (user.role !== "admin") {
          if (active) router.replace("/dashboard");
          return;
        }
        if (active) {
          setAdminName(user.name || "Admin");
          setCheckingAuth(false);
        }
      } catch {
        if (active) router.replace("/login");
      }
    }
    verifyAdmin();
    return () => {
      active = false;
    };
  }, [router]);

  const handleQuickNavigate = (target: QuickActionTarget) => {
    if (
      target === "upload" ||
      target === "reports" ||
      target === "patients" ||
      target === "appointments" ||
      target === "tests"
    ) {
      setView(target);
      setMobileMenuOpen(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center animate-pulse">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm font-medium text-slate-600">Loading admin portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {mobileMenuOpen && <button type="button" className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-900/20">
            <Activity className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-900">LAL Admin</span>
        </div>
        <span className="hidden text-xs font-medium text-slate-500 sm:block">{sidebarItems.find((item) => item.id === view)?.label || "Dashboard"}</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Toggle admin menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white shadow-2xl shadow-slate-900/10 transition-transform duration-200 md:z-30 md:w-64 md:shadow-none",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-900/20">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">LAL Admin</p>
              <p className="truncate text-xs text-slate-500">{adminName}</p>
            </div>
          </div>
          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          <p className="mb-2 mt-1 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Overview
          </p>
          {sidebarItems.slice(0, 1).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setView(id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all",
                view === id ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <p className="mb-2 mt-5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Reports
          </p>
          {sidebarItems.slice(1, 3).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setView(id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all",
                view === id ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <p className="mb-2 mt-5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Operations
          </p>
          {sidebarItems.slice(3).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setView(id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all",
                view === id ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 no-underline transition-all hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="w-4 h-4" />
            Back to Site
          </Link>
        </div>
      </aside>
      <main className="min-h-[calc(100vh-3.75rem)] md:ml-64">
        <div className="sticky top-[3.75rem] z-20 hidden border-b border-slate-200/80 bg-white/90 px-6 py-3 backdrop-blur-xl md:flex md:items-center md:justify-between lg:px-8">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Administration</p><p className="mt-0.5 text-sm font-semibold text-slate-900">{sidebarItems.find((item) => item.id === view)?.label || "Dashboard"}</p></div>
          <div className="flex items-center gap-3"><div className="text-right"><p className="text-xs font-semibold text-slate-800">{adminName}</p><p className="text-[11px] text-slate-500">Administrator</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{adminName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</div></div>
        </div>
        <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
        {view === "analytics" && (
          <DashboardAnalytics userName={adminName} mode="admin" onNavigate={handleQuickNavigate} />
        )}
        {view === "upload" && <AdminUpload />}
        {view === "reports" && <AdminReports />}
        {view === "patients" && <AdminPatients />}
        {view === "appointments" && <AdminAppointments />}
        {view === "tests" && <AdminTests />}
        </div>
      </main>
    </div>
  );
}

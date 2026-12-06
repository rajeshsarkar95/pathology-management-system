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

type AdminView = "analytics" | "upload" | "reports" | "patients" | "appointments";

const sidebarItems: { id: AdminView; label: string; icon: React.ElementType }[] = [
  { id: "analytics", label: "Dashboard & Analytics", icon: BarChart3 },
  { id: "upload", label: "Upload Report", icon: Upload },
  { id: "reports", label: "Manage Reports", icon: FileText },
  { id: "patients", label: "All Patients", icon: Users },
  { id: "appointments", label: "Appointments", icon: Calendar },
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
      target === "appointments"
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
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm">LAL Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-lg text-white/80 hover:bg-white/10"
          aria-label="Toggle admin menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      <aside
        className={cn(
          "w-56 bg-slate-900 flex-col fixed top-0 left-0 h-full z-40",
          mobileMenuOpen ? "flex" : "hidden md:flex"
        )}
      >
        <div className="p-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm">LAL Admin</p>
            <p className="text-white/40 text-xs truncate">{adminName}</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          <p className="text-white/30 text-xs uppercase tracking-wider font-semibold px-2 mb-2 mt-2">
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
                "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm transition-all",
                view === id ? "bg-white/10 text-white" : "text-white/50 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <p className="text-white/30 text-xs uppercase tracking-wider font-semibold px-2 mb-2 mt-4">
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
                "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm transition-all",
                view === id ? "bg-white/10 text-white" : "text-white/50 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <p className="text-white/30 text-xs uppercase tracking-wider font-semibold px-2 mb-2 mt-4">
            Patients
          </p>
          {sidebarItems.slice(3).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setView(id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm transition-all",
                view === id ? "bg-white/10 text-white" : "text-white/50 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2.5 text-white/50 hover:text-white text-sm rounded-xl hover:bg-white/5 transition-all no-underline"
          >
            <LogOut className="w-4 h-4" />
            Back to Site
          </Link>
        </div>
      </aside>
      <main className="md:ml-56 flex-1 bg-slate-50 min-h-screen p-4 sm:p-6">
        {view === "analytics" && (
          <DashboardAnalytics userName={adminName} mode="admin" onNavigate={handleQuickNavigate} />
        )}
        {view === "upload" && <AdminUpload />}
        {view === "reports" && <AdminReports />}
        {view === "patients" && <AdminPatients />}
        {view === "appointments" && <AdminAppointments />}
      </main>
    </div>
  );
}

"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Clock,
  Calendar,
  LogOut,
  Activity,
  User,
  Mouse,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DashboardOverview from "@/components/dashboard/DashboardOverview";
import ReportsList from "@/components/dashboard/ReportsList";
import TestHistory from "@/components/dashboard/TestHistory";
import AddDoctors from "@/components/dashboard/AddDoctors";
import Patientregistration from "@/components/dashboard/Patientregistration";
import HomeSampleCollection from "@/components/dashboard/Homesamplecollectionscheduling";

type DashView =
  | "overview"
  | "reports"
  | "history"
  | "Doctor"
  | "Patientregistration"
  | "HomeSampleCollection";

interface DashboardUser {
  name: string;
  patientId?: string;
}

const sidebarItems: { id: DashView; label: string; icon: React.ElementType }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "Doctor", label: "Doctor", icon: User },
  { id: "reports", label: "My Reports", icon: FileText },
  { id: "history", label: "Test History", icon: Clock },
  { id: "Patientregistration", label: "Patient Registration", icon: User },
  { id: "HomeSampleCollection", label: "Home collection", icon: Mouse },
];

function clearAuthSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "token=; path=/; max-age=0";
}

export default function DashboardPage() {
  const router = useRouter();
  const [view, setView] = useState<DashView>("overview");
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function resolveSession() {
      try {
        const stored = localStorage.getItem("user");
        if (stored) {
          const parsed = JSON.parse(stored) as DashboardUser | null;
          if (parsed && typeof parsed.name === "string" && parsed.name.trim()) {
            if (active) {
              setUser(parsed);
              setCheckingAuth(false);
            }
            return;
          }
        }
      } catch {
        localStorage.removeItem("user");
      }

      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/auth/me", {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success && json?.data?.user) {
          localStorage.setItem("user", JSON.stringify(json.data.user));
          if (active) {
            setUser(json.data.user);
            setCheckingAuth(false);
          }
          return;
        }
      } catch {
        // fallback to redirect below
      }

      clearAuthSession();
      if (active) {
        setCheckingAuth(false);
        router.replace("/login");
      }
    }

    resolveSession();
    return () => {
      active = false;
    };
  }, [router]);

  const logout = () => {
    clearAuthSession();
    router.push("/");
  };

  if (checkingAuth || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center animate-pulse">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm font-medium text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const displayName = user.name || "User";
  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "LP";

  const handleSelectView = (next: DashView) => {
    setView(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {mobileMenuOpen && <button type="button" className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-sm shadow-indigo-900/20">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-slate-900 text-sm">
            <span className="text-indigo-600">LAL</span> Pathology
          </span>
        </Link>
        <span className="hidden text-xs font-medium text-slate-500 sm:block">{sidebarItems.find((item) => item.id === view)?.label || "Overview"}</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white pt-0 shadow-2xl shadow-slate-900/10 transition-transform duration-200 md:z-30 md:w-64 md:shadow-none",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-sm shadow-indigo-900/20">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-slate-900 text-sm">
              <span className="text-indigo-600">LAL</span> Pathology
            </span>
          </Link>
          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X className="h-5 w-5" /></button>
        </div>
        <div className="mx-3 my-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{displayName}</p>
            <p className="text-slate-400 text-xs">{user.patientId || "Patient"}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Main Menu
          </p>
          {sidebarItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => handleSelectView(id)}
              className={cn("sidebar-item w-full text-left", view === id && "active")}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </button>
          ))}
          <Link href="/#booking" className={cn("sidebar-item w-full no-underline")}>
            <Calendar className="w-4 h-4 flex-shrink-0" />
            Book Test
          </Link>
        </nav>
        <div className="border-t border-slate-100 p-3">
          <button
            onClick={logout}
            className="sidebar-item w-full text-left text-red-500 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="min-h-[calc(100vh-3.75rem)] md:ml-64">
        <div className="sticky top-[3.75rem] z-20 hidden border-b border-slate-200/80 bg-white/90 px-6 py-3 backdrop-blur-xl md:flex md:items-center md:justify-between lg:px-8">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Patient portal</p><p className="mt-0.5 text-sm font-semibold text-slate-900">{sidebarItems.find((item) => item.id === view)?.label || "Overview"}</p></div>
          <div className="flex items-center gap-3"><div className="text-right"><p className="text-xs font-semibold text-slate-800">{displayName}</p><p className="text-[11px] text-slate-500">{user.patientId || "Patient"}</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</div></div>
        </div>
        <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
        {view === "overview" && <DashboardOverview user={{ name: displayName }} onNavigate={handleSelectView} />}
        {view === "reports" && <ReportsList />}
        {view === "history" && <TestHistory />}
        {view === "Doctor" && <AddDoctors />}
        {view === "Patientregistration" && <Patientregistration />}
        {view === "HomeSampleCollection" && <HomeSampleCollection />}
        </div>
      </main>
    </div>
  );
}

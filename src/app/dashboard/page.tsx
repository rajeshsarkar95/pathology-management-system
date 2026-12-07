"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Menu,
  X,
} from "lucide-react";
import DashboardOverview from "@/components/dashboard/DashboardOverview";
import ReportsList from "@/components/dashboard/ReportsList";
import TestHistory from "@/components/dashboard/TestHistory";
import AddDoctors from "@/components/dashboard/AddDoctors";
import Patientregistration from "@/components/dashboard/Patientregistration";
import HomeSampleCollection from "@/components/dashboard/Homesamplecollectionscheduling";
import DashboardSidebar from "@/components/dashboard/sidebar/DashboardSidebar";
import { DASHBOARD_NAVIGATION } from "@/components/dashboard/sidebar/config";
import type { DashboardMenuItem, DashboardView } from "@/components/dashboard/sidebar/types";

interface DashboardUser {
  name: string;
  patientId?: string;
  role?: string;
}

function findMenuItemLabel(itemId: string): string {
  const find = (items: DashboardMenuItem[]): string | undefined => {
    for (const item of items) {
      if (item.id === itemId) return item.label;
      const child = item.children && find(item.children);
      if (child) return child;
    }
  };
  return find(DASHBOARD_NAVIGATION) || "Overview";
}

function clearAuthSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "token=; path=/; max-age=0";
}

export default function DashboardPage() {
  const router = useRouter();
  const [view, setView] = useState<DashboardView>("overview");
  const [activeItemId, setActiveItemId] = useState("overview");
  const [viewIntent, setViewIntent] = useState("");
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
            if (parsed.role === "admin") {
              if (active) router.replace("/admin");
              return;
            }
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
          if (json.data.user.role === "admin") {
            if (active) router.replace("/admin");
            return;
          }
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

  const handleSelectView = (next: DashboardView, itemId?: string, intent?: string) => {
    setView(next);
    const fallbackIds: Record<DashboardView, string> = {
      overview: "overview",
      reports: "all-reports",
      history: "all-history",
      Doctor: "doctor-directory",
      Patientregistration: "patient-records",
      HomeSampleCollection: "collection-schedule",
    };
    setActiveItemId(itemId || fallbackIds[next]);
    setViewIntent(intent || "");
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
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
        <span className="hidden text-xs font-medium text-slate-500 sm:block">{findMenuItemLabel(activeItemId)}</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      <DashboardSidebar userName={displayName} patientId={user.patientId} activeItemId={activeItemId} mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} onSelect={handleSelectView} onLogout={logout} />

      <main className="min-h-[calc(100vh-3.75rem)] md:min-h-screen md:ml-64">
        <div className="sticky top-0 z-20 hidden border-b border-slate-200/80 bg-white/90 px-6 py-3 backdrop-blur-xl md:flex md:items-center md:justify-between lg:px-8">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">Patient portal</p><p className="mt-0.5 text-sm font-semibold text-slate-900">{findMenuItemLabel(activeItemId)}</p></div>
          <div className="flex items-center gap-3"><div className="text-right"><p className="text-xs font-semibold text-slate-800">{displayName}</p><p className="text-[11px] text-slate-500">{user.patientId || "Patient"}</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</div></div>
        </div>
        <div className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
        {view === "overview" && <DashboardOverview user={{ name: displayName }} onNavigate={handleSelectView} />}
        {view === "reports" && <ReportsList initialStatus={viewIntent === "pending" || viewIntent === "completed" ? viewIntent : "all"} />}
        {view === "history" && <TestHistory initialStatus={viewIntent === "pending" || viewIntent === "completed" ? viewIntent : "all"} />}
        {view === "Doctor" && <AddDoctors openOnStart={viewIntent === "add"} />}
        {view === "Patientregistration" && <Patientregistration />}
        {view === "HomeSampleCollection" && <HomeSampleCollection />}
        </div>
      </main>
    </div>
  );
}

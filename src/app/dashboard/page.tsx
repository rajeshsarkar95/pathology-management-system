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
  { id: "HomeSampleCollection", label: "HomeSampleCollection", icon: Mouse },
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
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-slate-900 text-sm">
            <span className="text-blue-600">LAL</span> Pathology
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "w-60 bg-white border-r border-slate-100 flex-col fixed top-0 left-0 h-full z-40 pt-0 transition-transform",
          mobileMenuOpen ? "flex translate-x-0" : "hidden md:flex"
        )}
      >
        <div className="p-4 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-slate-900 text-sm">
              <span className="text-blue-600">LAL</span> Pathology
            </span>
          </Link>
        </div>
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{displayName}</p>
            <p className="text-slate-400 text-xs">{user.patientId || "Patient"}</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider px-2 mb-2">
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
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={logout}
            className="sidebar-item w-full text-left text-red-500 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="md:ml-60 flex-1 bg-slate-50 min-h-screen p-4 sm:p-6">
        {view === "overview" && <DashboardOverview user={{ name: displayName }} onNavigate={handleSelectView} />}
        {view === "reports" && <ReportsList />}
        {view === "history" && <TestHistory />}
        {view === "Doctor" && <AddDoctors />}
        {view === "Patientregistration" && <Patientregistration />}
        {view === "HomeSampleCollection" && <HomeSampleCollection />}
      </main>
    </div>
  );
}

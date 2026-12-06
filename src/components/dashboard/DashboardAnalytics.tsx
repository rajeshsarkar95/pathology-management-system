"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  FlaskConical,
  IndianRupee,
  Microscope,
  Plus,
  RefreshCw,
  Send,
  Stethoscope,
  TestTube2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import { formatCurrency } from "@/lib/utils";
import type { Report } from "@/types";
import type { CriticalAlert, DashboardAnalyticsResponse } from "@/types/analytics";
import ReportModal from "./ReportModal";

export type QuickActionTarget =
  | "reports"
  | "history"
  | "Doctor"
  | "Patientregistration"
  | "HomeSampleCollection"
  | "upload"
  | "patients"
  | "appointments"
  | "tests";

interface DashboardAnalyticsProps {
  userName?: string;
  mode?: "dashboard" | "admin";
  onNavigate?: (target: QuickActionTarget) => void;
  branchFilter?: string;
}

type DatePreset = "today" | "week" | "month" | "year" | "custom";

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getPresetDates(preset: Exclude<DatePreset, "custom">): { from: string; to: string } {
  const now = new Date();
  const to = toIsoDate(now);
  const start = new Date(now);
  if (preset === "today") {
    return { from: to, to };
  }
  if (preset === "week") {
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday start
    start.setDate(start.getDate() - diff);
    return { from: toIsoDate(start), to };
  }
  if (preset === "year") {
    start.setMonth(0, 1);
    return { from: toIsoDate(start), to };
  }
  // This Month
  start.setDate(1);
  return { from: toIsoDate(start), to };
}

function alertToReport(alert: CriticalAlert): Report {
  return {
    _id: alert.id,
    reportId: alert.reportId,
    patientId: alert.patientId,
    patientName: alert.patientName,
    testName: alert.testName,
    testCategory: "other",
    status: "completed",
    collectionDate: alert.timestamp.slice(0, 10),
    reportDate: alert.timestamp.slice(0, 10),
    doctor: alert.doctor,
    createdAt: "",
    parameters: [
      {
        name: alert.parameter,
        value: alert.value.split(" ")[0] || alert.value,
        unit: alert.value.split(" ").slice(1).join(" "),
        normalRange: alert.normalRange,
        status: alert.severity === "low" ? "low" : "high",
      },
    ],
  };
}

export default function DashboardAnalytics({
  userName = "Admin",
  mode = "dashboard",
  onNavigate,
  branchFilter,
}: DashboardAnalyticsProps) {
  const initialRange = useMemo(() => getPresetDates("month"), []);
  const [preset, setPreset] = useState<DatePreset>("month");
  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);
  const [branch, setBranch] = useState(branchFilter ?? "all");
  const [data, setData] = useState<DashboardAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Record<string, boolean>>({});
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [testMetricView, setTestMetricView] = useState<"count" | "revenue">("count");

  // Expense modal state
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expCategory, setExpCategory] = useState("Reagents & Kits");
  const [expDescription, setExpDescription] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expBranch, setExpBranch] = useState("Dehradun Main Lab");
  const [expSaving, setExpSaving] = useState(false);

  useEffect(() => {
    if (branchFilter !== undefined) setBranch(branchFilter);
  }, [branchFilter]);

  const fetchAnalytics = useCallback(async (from: string, to: string, selectedBranch: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ from, to, branch: selectedBranch });
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`/api/analytics?${params.toString()}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load analytics");
      }
      setData(json.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load analytics";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(fromDate, toDate, branch);
  }, [fetchAnalytics, fromDate, toDate, branch]);

  const applyPreset = (nextPreset: Exclude<DatePreset, "custom">) => {
    const range = getPresetDates(nextPreset);
    setPreset(nextPreset);
    setFromDate(range.from);
    setToDate(range.to);
  };

  const handleSaveExpense = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid positive amount");
      return;
    }
    setExpSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          category: expCategory,
          description: expDescription.trim() || expCategory,
          amount: amt,
          branch: expBranch,
          date: toIsoDate(new Date()),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to record expense");
      }
      toast.success("Expense recorded");
      setExpenseOpen(false);
      setExpDescription("");
      setExpAmount("");
      fetchAnalytics(fromDate, toDate, branch);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save expense");
    } finally {
      setExpSaving(false);
    }
  };

  const kpis = data?.kpis ?? null;

  const exportCsv = () => {
    if (!data || !kpis) return;
    const rows = [
      ["Metric", "Value"],
      ["Date Range", `${data.range.from} to ${data.range.to}`],
      ["Branch", data.range.branch],
      ["Total Patients", String(kpis.totalPatients)],
      ["Total Tests Conducted", String(kpis.totalTestsConducted)],
      ["Today's Registrations", String(kpis.todaysRegistrations)],
      ["Today's Sample Collections", String(kpis.todaysSampleCollections)],
      ["Pending Samples", String(kpis.pendingSamples)],
      ["Tests in Progress", String(kpis.testsInProgress)],
      ["Reports Pending", String(kpis.reportsPending)],
      ["Reports Completed", String(kpis.reportsCompleted)],
      ["Reports Approved", String(kpis.reportsApproved)],
      ["Reports Delivered", String(kpis.reportsDelivered)],
      ["Today's Revenue", String(kpis.todaysRevenue)],
      ["Monthly Revenue", String(kpis.monthlyRevenue)],
      ["Outstanding Payments", String(kpis.outstandingPayments)],
      ["Total Expenses", String(kpis.totalExpenses)],
      ["Active Doctors", String(kpis.activeDoctors)],
      ["Active Technicians", String(kpis.activeTechnicians)],
      ["Sample Rejection Rate (%)", String(data.sampleRejections.rejectionRate)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pathology-analytics-${data.range.from}-to-${data.range.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Analytics CSV exported");
  };

  const firstName = userName.split(" ")[0] || "Admin";
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const netProfit = kpis ? kpis.monthlyRevenue - kpis.totalExpenses : 0;
  const profitMargin =
    kpis && kpis.monthlyRevenue > 0 ? Math.round((netProfit / kpis.monthlyRevenue) * 100) : 0;

  const branchOptions = useMemo(() => {
    const names = new Set<string>([
      "Dehradun Main Lab",
      "Rajpur Road Center",
      "Clement Town Hub",
      "Rishikesh Diagnostics",
    ]);
    for (const b of data?.branchPerformance ?? []) {
      if (b.name) names.add(b.name);
    }
    return Array.from(names);
  }, [data]);

  const quickActions: Array<{
    label: string;
    icon: React.ElementType;
    color: string;
    onClick: () => void;
  }> =
    mode === "admin"
      ? [
          {
            label: "Upload Report",
            icon: Plus,
            color: "bg-blue-600 text-white hover:bg-blue-700",
            onClick: () => onNavigate?.("upload"),
          },
          {
            label: "Manage Reports",
            icon: FileText,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("reports"),
          },
          {
            label: "All Patients",
            icon: Users,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("patients"),
          },
          {
            label: "Appointments",
            icon: Calendar,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("appointments"),
          },
          {
            label: "Log Expense",
            icon: Wallet,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => setExpenseOpen(true),
          },
          {
            label: "Export CSV",
            icon: Download,
            color: "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100",
            onClick: exportCsv,
          },
        ]
      : [
          {
            label: "Register Patient",
            icon: UserPlus,
            color: "bg-blue-600 text-white hover:bg-blue-700",
            onClick: () => onNavigate?.("Patientregistration"),
          },
          {
            label: "Schedule Collection",
            icon: TestTube2,
            color: "bg-teal-600 text-white hover:bg-teal-700",
            onClick: () => onNavigate?.("HomeSampleCollection"),
          },
          {
            label: "Add Doctor",
            icon: Stethoscope,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("Doctor"),
          },
          {
            label: "View Reports",
            icon: FileText,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("reports"),
          },
          {
            label: "Test History",
            icon: Clock,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => onNavigate?.("history"),
          },
          {
            label: "Log Expense",
            icon: Wallet,
            color: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
            onClick: () => setExpenseOpen(true),
          },
          {
            label: "Export CSV",
            icon: Download,
            color: "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100",
            onClick: exportCsv,
          },
        ];

  return (
    <div className="space-y-6">
      {/* Header + Custom Date-Range Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {mode === "admin"
                ? "Lab Command Center & Analytics"
                : `Welcome back, ${firstName}`}
            </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Database
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm">
            {todayLabel} • Real-time pathology operations, revenue & clinical analytics
          </p>
        </div>

        {/* Date-Range & Branch Filters */}
        <div className="card flex flex-wrap items-center gap-2.5 p-3 shadow-sm">
          <div className="flex flex-wrap items-center bg-slate-100 rounded-lg p-0.5">
            {(
              [
                { id: "today", label: "Today" },
                { id: "week", label: "This Week" },
                { id: "month", label: "This Month" },
                { id: "year", label: "This Year" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => (p.id === "custom" ? setPreset("custom") : applyPreset(p.id))}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition ${
                  preset === p.id
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              aria-label="Start date"
              value={fromDate}
              max={toDate}
              onChange={(e) => {
                setPreset("custom");
                setFromDate(e.target.value);
              }}
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:border-blue-500"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={toDate}
              min={fromDate}
              onChange={(e) => {
                setPreset("custom");
                setToDate(e.target.value);
              }}
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Filter by branch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Branches</option>
            {branchOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchAnalytics(fromDate, toDate, branch)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick Actions
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quickActions.map(({ label, icon: Icon, color, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${color}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="card p-4 border-red-200 bg-red-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-red-700 text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics(fromDate, toDate, branch)}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
              <div className="h-7 w-16 bg-slate-200 rounded mb-2" />
              <div className="h-2.5 w-28 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : !kpis || !data ? (
        <div className="card p-8 text-center text-sm text-slate-500">
          No analytics data available.
        </div>
      ) : (
        <>
          {/* Section 1: Core Volume & Today's Activity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Patients",
                value: kpis.totalPatients.toLocaleString("en-IN"),
                sub: "Registered accounts & records",
                icon: Users,
                bg: "bg-blue-50",
                color: "text-blue-600",
              },
              {
                label: "Total Tests Conducted",
                value: kpis.totalTestsConducted.toLocaleString("en-IN"),
                sub: `${data.range.days}-day selected window`,
                icon: FlaskConical,
                bg: "bg-indigo-50",
                color: "text-indigo-600",
              },
              {
                label: "Today's Registrations",
                value: kpis.todaysRegistrations.toLocaleString("en-IN"),
                sub: "Walk-in & online signups today",
                icon: UserPlus,
                bg: "bg-emerald-50",
                color: "text-emerald-600",
              },
              {
                label: "Today's Sample Collections",
                value: kpis.todaysSampleCollections.toLocaleString("en-IN"),
                sub: "Home & lab collection slots",
                icon: TestTube2,
                bg: "bg-teal-50",
                color: "text-teal-600",
              },
            ].map(({ label, value, sub, icon: Icon, bg, color }) => (
              <div key={label} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">{label}</p>
                    <p className="text-2xl font-bold text-slate-900">{value}</p>
                    <p className="text-xs text-emerald-600 mt-1.5 inline-flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      {sub}
                    </p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Section 2: Sample & Report Pipeline */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {[
              {
                label: "Pending Samples",
                value: kpis.pendingSamples,
                hint: "Scheduled / On the way",
                icon: Clock,
                badge: "bg-amber-50 text-amber-700",
              },
              {
                label: "Tests in Progress",
                value: kpis.testsInProgress,
                hint: "Processing in lab",
                icon: Microscope,
                badge: "bg-blue-50 text-blue-700",
              },
              {
                label: "Reports Pending",
                value: kpis.reportsPending,
                hint: "Awaiting entry",
                icon: FileText,
                badge: "bg-orange-50 text-orange-700",
              },
              {
                label: "Reports Completed",
                value: kpis.reportsCompleted,
                hint: "Results generated",
                icon: CheckCircle2,
                badge: "bg-emerald-50 text-emerald-700",
              },
              {
                label: "Reports Approved",
                value: kpis.reportsApproved,
                hint: "Pathologist signed",
                icon: ClipboardCheck,
                badge: "bg-indigo-50 text-indigo-700",
              },
              {
                label: "Reports Delivered",
                value: kpis.reportsDelivered,
                hint: "Dispatched to patient",
                icon: Send,
                badge: "bg-teal-50 text-teal-700",
              },
            ].map(({ label, value, hint, icon: Icon, badge }) => (
              <div key={label} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">{label}</span>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${badge}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <p className="text-xl font-bold text-slate-900">{value.toLocaleString("en-IN")}</p>
                <p className="text-[11px] text-slate-400 mt-1">{hint}</p>
              </div>
            ))}
          </div>

          {/* Section 3: Financials & Active Workforce */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Today&apos;s Revenue</span>
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xl font-bold text-slate-900">{formatCurrency(kpis.todaysRevenue)}</p>
              <p className="text-[11px] text-slate-400 mt-1">Collected today</p>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Monthly Revenue</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-xl font-bold text-slate-900">{formatCurrency(kpis.monthlyRevenue)}</p>
              <p className="text-[11px] text-slate-400 mt-1">Net margin: {profitMargin}%</p>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Outstanding Payments</span>
                <CreditCard className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xl font-bold text-amber-700">
                {formatCurrency(kpis.outstandingPayments)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpis.outstandingInvoices} pending invoices
              </p>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Total Expenses</span>
                <Wallet className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-xl font-bold text-slate-900">{formatCurrency(kpis.totalExpenses)}</p>
              <button
                type="button"
                onClick={() => setExpenseOpen(true)}
                className="text-[11px] text-blue-600 hover:underline mt-1 inline-flex items-center gap-0.5"
              >
                <ArrowDownRight className="w-3 h-3" />
                Log expense
              </button>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Active Doctors</span>
                <Stethoscope className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-xl font-bold text-slate-900">{kpis.activeDoctors}</p>
              <p className="text-[11px] text-slate-400 mt-1">Registered doctors</p>
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-500">Active Technicians</span>
                <UserCheck className="w-4 h-4 text-teal-600" />
              </div>
              <p className="text-xl font-bold text-slate-900">{kpis.activeTechnicians}</p>
              <p className="text-[11px] text-slate-400 mt-1">Assigned phlebotomists</p>
            </div>
          </div>

          {/* Section 4: Revenue Analytics & Test-Wise Analytics */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="card xl:col-span-7">
              <div className="card-header">
                <div>
                  <span className="card-title block">Revenue Analytics</span>
                  <span className="text-xs text-slate-400">
                    Revenue vs Expenses ({data.range.from} to {data.range.to})
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Net Operating Profit</p>
                  <p className="text-sm font-bold text-emerald-600">{formatCurrency(netProfit)}</p>
                </div>
              </div>
              <div className="p-5">
                {data.revenueSeries.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                    <TrendingUp className="w-8 h-8 mb-2 text-slate-300" />
                    No financial transactions recorded in this date range.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.revenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0a5ec0" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#0a5ec0" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.16} />
                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis
                          tick={{ fontSize: 11, fill: "#64748b" }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
                        />
                        <Tooltip
                          formatter={(val: number, name: string) => [
                            formatCurrency(val),
                            name === "revenue" ? "Revenue" : name === "expenses" ? "Expenses" : "Net Profit",
                          ]}
                          contentStyle={{
                            borderRadius: "10px",
                            border: "1px solid #e2e8f0",
                            fontSize: "12px",
                          }}
                        />
                        <Area type="monotone" dataKey="revenue" stroke="#0a5ec0" strokeWidth={2.2} fill="url(#revGrad)" />
                        <Area type="monotone" dataKey="expenses" stroke="#f43f5e" strokeWidth={1.8} fill="url(#expGrad)" />
                        <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={1.8} fill="none" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
                  {data.paymentBreakdown.map((pm) => (
                    <div key={pm.method} className="bg-slate-50 rounded-xl p-2.5">
                      <p className="text-[11px] text-slate-500">{pm.method}</p>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">
                        {formatCurrency(pm.amount)}
                      </p>
                      <p className="text-[11px] text-blue-600 font-medium">{pm.share}% share</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card xl:col-span-5">
              <div className="card-header">
                <div>
                  <span className="card-title block">Test-Wise Analytics</span>
                  <span className="text-xs text-slate-400">Volume, revenue & turnaround time</span>
                </div>
                <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setTestMetricView("count")}
                    className={`px-2 py-1 rounded-md font-medium ${
                      testMetricView === "count" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    Volume
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestMetricView("revenue")}
                    className={`px-2 py-1 rounded-md font-medium ${
                      testMetricView === "revenue" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    Revenue
                  </button>
                </div>
              </div>
              <div className="p-5">
                {data.testAnalytics.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                    <FlaskConical className="w-8 h-8 mb-2 text-slate-300" />
                    No tests recorded in this date range.
                  </div>
                ) : (
                  <>
                    <div className="h-48 w-full mb-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.testAnalytics.slice(0, 6)}
                          margin={{ top: 4, right: 8, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                          <XAxis
                            dataKey="testName"
                            tick={{ fontSize: 10, fill: "#64748b" }}
                            tickFormatter={(v: string) => v.split(" ")[0]}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 10, fill: "#64748b" }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v: number) =>
                              testMetricView === "revenue" ? `₹${Math.round(v / 1000)}k` : String(v)
                            }
                          />
                          <Tooltip
                            formatter={(val: number) => [
                              testMetricView === "revenue" ? formatCurrency(val) : `${val} tests`,
                              testMetricView === "revenue" ? "Revenue" : "Conducted",
                            ]}
                            contentStyle={{
                              borderRadius: "10px",
                              border: "1px solid #e2e8f0",
                              fontSize: "12px",
                            }}
                          />
                          <Bar
                            dataKey={testMetricView}
                            fill={testMetricView === "revenue" ? "#0d9488" : "#0a5ec0"}
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      {data.testAnalytics.map((t) => (
                        <div
                          key={t.testName}
                          className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-none"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="font-medium text-slate-800 truncate">{t.testName}</p>
                            <p className="text-[11px] text-slate-400">
                              {t.category} • Avg TAT {t.avgTatHours}h • Abnormal {t.abnormalRate}%
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-semibold text-slate-900">{t.count} tests</p>
                            <p className="text-[11px] text-emerald-600">{formatCurrency(t.revenue)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Section 5: Branch-Wise Performance & Sample Rejection Statistics */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="card xl:col-span-8">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span className="card-title">Branch-Wise Performance</span>
                </div>
                <span className="text-xs text-slate-400">Click a branch row to filter</span>
              </div>
              {data.branchPerformance.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No branch activity recorded in this date range.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table>
                    <thead>
                      <tr>
                        <th>Branch</th>
                        <th>Tests</th>
                        <th>Collections</th>
                        <th>Revenue</th>
                        <th>Avg TAT</th>
                        <th>Rejection</th>
                        <th>Staff (Dr / Tech)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.branchPerformance.map((b) => {
                        const active = branch === b.branchId;
                        return (
                          <tr
                            key={b.branchId}
                            onClick={() => setBranch(active ? "all" : b.branchId)}
                            className={`cursor-pointer transition ${active ? "bg-blue-50/70" : ""}`}
                          >
                            <td>
                              <p className="font-semibold text-slate-800 text-xs">{b.name}</p>
                              <p className="text-[11px] text-slate-400">{b.city}</p>
                            </td>
                            <td className="text-xs font-medium text-slate-700">
                              {b.testsConducted.toLocaleString("en-IN")}
                            </td>
                            <td className="text-xs text-slate-600">
                              {b.sampleCollections.toLocaleString("en-IN")}
                            </td>
                            <td className="text-xs font-semibold text-emerald-700">
                              {formatCurrency(b.revenue)}
                            </td>
                            <td className="text-xs text-slate-600">{b.avgTatHours}h</td>
                            <td>
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                  b.rejectionRate <= 2
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {b.rejectionRate}%
                              </span>
                            </td>
                            <td className="text-xs text-slate-600">
                              {b.activeDoctors} / {b.activeTechnicians}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card xl:col-span-4">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="card-title">Sample Rejection Statistics</span>
                </div>
                <span className="badge bg-red-50 text-red-700">
                  {data.sampleRejections.rejectionRate}% Rate
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl p-3 mb-4">
                  <div>
                    <p className="text-slate-400">Total Samples</p>
                    <p className="text-base font-bold text-slate-900">
                      {data.sampleRejections.totalSamples.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400">Rejected Samples</p>
                    <p className="text-base font-bold text-red-600">
                      {data.sampleRejections.rejectedSamples.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {data.sampleRejections.reasons.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No sample rejections in this date range.
                  </div>
                ) : (
                  <>
                    <div className="h-40 w-full mb-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.sampleRejections.reasons}
                            dataKey="count"
                            nameKey="reason"
                            innerRadius={38}
                            outerRadius={62}
                            paddingAngle={3}
                          >
                            {data.sampleRejections.reasons.map((entry) => (
                              <Cell key={entry.reason} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val: number, name: string) => [`${val} samples`, name]}
                            contentStyle={{
                              borderRadius: "10px",
                              border: "1px solid #e2e8f0",
                              fontSize: "12px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2">
                      {data.sampleRejections.reasons.map((r) => (
                        <div key={r.reason}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-600 flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full inline-block"
                                style={{ backgroundColor: r.color }}
                              />
                              {r.reason}
                            </span>
                            <span className="font-semibold text-slate-800">
                              {r.count} ({r.percentage}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${r.percentage}%`, backgroundColor: r.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Section 6: Critical Result Alerts & Recent Activities */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="card xl:col-span-6">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span className="card-title">Critical Result Alerts</span>
                </div>
                <span className="text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">
                  {data.criticalAlerts.filter((a) => !acknowledgedIds[a.id]).length} Active
                </span>
              </div>
              <div className="p-4 space-y-3">
                {data.criticalAlerts.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No abnormal or critical report parameters found in the database.
                  </p>
                ) : (
                  data.criticalAlerts.map((alert) => {
                    const isAck = !!acknowledgedIds[alert.id];
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-xl border p-3.5 transition ${
                          isAck
                            ? "bg-slate-50 border-slate-200 opacity-75"
                            : "bg-red-50/70 border-red-200"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <AlertOctagon
                                className={`w-4 h-4 ${isAck ? "text-slate-400" : "text-red-600"}`}
                              />
                              <span className="text-xs font-bold text-slate-900">
                                {alert.patientName} ({alert.patientId})
                              </span>
                              <span
                                className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                                  alert.severity === "critical"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {alert.severity}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 mt-1">
                              <strong>{alert.parameter}:</strong>{" "}
                              <span className="font-semibold text-red-700">{alert.value}</span>{" "}
                              <span className="text-slate-500">(Normal: {alert.normalRange})</span>
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {alert.testName} • {alert.branch} • {alert.doctor} • {alert.timestamp}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedReport(alertToReport(alert))}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View Report
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAcknowledgedIds((prev) => ({ ...prev, [alert.id]: !isAck }));
                                toast.success(
                                  isAck ? "Alert reopened" : `Alert for ${alert.patientName} acknowledged`
                                );
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                                isAck
                                  ? "bg-slate-200 text-slate-700"
                                  : "bg-red-600 text-white hover:bg-red-700"
                              }`}
                            >
                              {isAck ? "Acknowledged" : "Acknowledge"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="card xl:col-span-6">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-blue-600" />
                  <span className="card-title">Recent Activities</span>
                </div>
                <span className="text-xs text-slate-400">Latest database events</span>
              </div>
              <div className="p-4 divide-y divide-slate-100">
                {data.recentActivities.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No recent activity recorded yet.
                  </p>
                ) : (
                  data.recentActivities.map((act) => {
                    const badgeMap: Record<string, string> = {
                      registration: "bg-blue-50 text-blue-600",
                      collection: "bg-teal-50 text-teal-600",
                      report: "bg-indigo-50 text-indigo-600",
                      approval: "bg-emerald-50 text-emerald-600",
                      delivery: "bg-sky-50 text-sky-600",
                      payment: "bg-amber-50 text-amber-600",
                      alert: "bg-red-50 text-red-600",
                    };
                    return (
                      <div key={act.id} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold uppercase ${
                              badgeMap[act.type] || "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {act.type}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">{act.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{act.description}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {act.actor} • {act.branch}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">{act.time}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {selectedReport && (
        <ReportModal report={selectedReport} onClose={() => setSelectedReport(null)} />
      )}

      {/* Log Expense Modal */}
      {expenseOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpenseOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Log Lab Expense</h3>
              <button
                type="button"
                onClick={() => setExpenseOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-3">
              <div>
                <label className="form-label">Category</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="form-input"
                >
                  <option>Reagents &amp; Kits</option>
                  <option>Staff Salaries</option>
                  <option>Sample Logistics</option>
                  <option>Equipment Maintenance</option>
                  <option>Utilities &amp; Rent</option>
                </select>
              </div>
              <div>
                <label className="form-label">Branch</label>
                <select
                  value={expBranch}
                  onChange={(e) => setExpBranch(e.target.value)}
                  className="form-input"
                >
                  {branchOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Amount (INR) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="e.g. 4500"
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Description</label>
                <input
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Optional details..."
                  className="form-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpenseOpen(false)}
                  className="btn-outline py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={expSaving}
                  className="btn-primary py-2 px-4 text-xs disabled:opacity-60"
                >
                  {expSaving ? "Saving..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

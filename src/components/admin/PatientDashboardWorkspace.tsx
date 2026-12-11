"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight, ArrowUpRight, Building2, CalendarDays, Download,
  RefreshCw, Search, Users, Wallet, UserRound, UserPlus, User,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import toast from "react-hot-toast";

import AdminPatients from "@/components/admin/AdminPatients";

import { formatCurrency } from "@/lib/utils";

export const PATIENT_DASHBOARD_PAGES = [
  { id: "patients-dashboard-overview", slug: "overview", label: "Overview" },
  { id: "patients-dashboard-total-patients", slug: "total-patients", label: "Total Patients" },
  { id: "patients-dashboard-todays-patients", slug: "todays-patients", label: "Today's Patients" },
  { id: "patients-dashboard-new-patients", slug: "new-patients", label: "New Patients" },
  { id: "patients-dashboard-returning-patients", slug: "returning-patients", label: "Returning Patients" },
  { id: "patients-dashboard-male-patients", slug: "male-patients", label: "Male Patients" },
  { id: "patients-dashboard-female-patients", slug: "female-patients", label: "Female Patients" },
  { id: "patients-dashboard-corporate-patients", slug: "corporate-patients", label: "Corporate Patients" },
  { id: "patients-dashboard-outstanding-payments", slug: "outstanding-payments", label: "Outstanding Payments" },
  { id: "patients-dashboard-recent-registrations", slug: "recent-registrations", label: "Recent Registrations" },
  { id: "patients-dashboard-recent-visits", slug: "recent-visits", label: "Recent Visits" },
  { id: "patients-dashboard-growth-analytics", slug: "growth-analytics", label: "Patient Growth Analytics" },
] as const;

type PageSlug = (typeof PATIENT_DASHBOARD_PAGES)[number]["slug"];
type Row = Record<string, unknown>;
type DashboardData = {
  stats: Record<string, number>;
  rows: Row[];
  meta: { total: number; page: number; limit: number; totalPages: number };
  analytics?: Record<string, unknown>;
};

type Props = { section: string; onNavigate?: (id: string) => void };
type DatePreset = "today" | "last7" | "last30" | "last90" | "thisMonth" | "lastMonth" | "thisYear" | "custom";

const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b"];
const bySection = (value: string): PageSlug => {
  const page = PATIENT_DASHBOARD_PAGES.find((item) => item.id === value || item.slug === value);
  return page?.slug || "overview";
};

const pageBySlug = (slug: PageSlug) => PATIENT_DASHBOARD_PAGES.find((item) => item.slug === slug)!;
const localDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const initialFrom = () => {
  const date = new Date();
  date.setDate(date.getDate() - 29);
  return localDate(date);
};

function presetRange(preset: Exclude<DatePreset, "custom">) {
  const now = new Date();
  const today = localDate(now);
  if (preset === "today") return { from: today, to: today };
  if (preset === "thisMonth") return { from: `${today.slice(0, 7)}-01`, to: today };
  if (preset === "thisYear") return { from: `${today.slice(0, 4)}-01-01`, to: today };
  if (preset === "lastMonth") {
    const previous = new Date(`${today}T12:00:00Z`);
    previous.setUTCDate(0);
    const end = localDate(previous);
    return { from: `${end.slice(0, 7)}-01`, to: end };
  }
  const days = preset === "last7" ? 7 : preset === "last90" ? 90 : 30;
  const start = new Date(`${today}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { from: localDate(start), to: today };
}
const money = (value: unknown) => formatCurrency(Number(value || 0));
const string = (value: unknown) => typeof value === "string" || typeof value === "number" ? String(value) : "";
const nameOf = (row: Row) => string(row.patientName) || `${string(row.firstName)} ${string(row.lastName)}`.trim();
const dateText = (value: unknown) => value ? new Date(String(value)).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "—";
const ageOf = (value: unknown) => {
  if (typeof value !== "string") return "—";
  const birth = new Date(value);
  if (Number.isNaN(birth.getTime())) return "—";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age -= 1;
  return `${age}`;
};

function tokenHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientDashboardWorkspace({ section, onNavigate }: Props) {
  const router = useRouter();
  const currentSlug = bySection(section);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState(() => initialFrom());
  const [to, setTo] = useState(() => localDate(new Date()));
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [datePreset, setDatePreset] = useState<DatePreset>("last30");

  const load = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(targetPage), limit: "20" });
    if (search.trim()) params.set("search", search.trim());
    if (["todays-patients", "new-patients", "recent-registrations", "recent-visits", "growth-analytics"].includes(currentSlug)) {
      params.set("from", from);
      params.set("to", to);
    }
    
    try {
      const response = await fetch(`/api/patients-dashboard/${currentSlug}?${params}`, { cache: "no-store", headers: tokenHeaders() });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Could not load dashboard data");
      setData(result.data as DashboardData);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load dashboard data";
      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [currentSlug, from, search, to]);

  useEffect(() => {
    setPage(1);
    if (currentSlug === "todays-patients") { const today = localDate(new Date()); setFrom(today); setTo(today); }
    else if (["new-patients", "recent-visits", "growth-analytics", "recent-registrations"].includes(currentSlug)) { setFrom(initialFrom()); setTo(localDate(new Date())); if (currentSlug === "growth-analytics") setDatePreset("last30"); }
  }, [currentSlug]);

  useEffect(() => { setPage(1); void load(1); }, [currentSlug, from, to, search, load]);

  const title = pageBySlug(currentSlug).label;
  const isOverview = currentSlug === "overview";
  const isGrowth = currentSlug === "growth-analytics";
  const usesDateRange = ["todays-patients", "new-patients", "recent-registrations", "recent-visits", "growth-analytics"].includes(currentSlug);

  const goTo = (slug: PageSlug) => {
    const target = pageBySlug(slug);
    if (onNavigate) onNavigate(target.id);
    else router.push(`/patients-dashboard/${slug}`);
  };

  const exportCsv = async () => {
    if (!data) return;
    setExporting(true);
    try {
      const allRows: Row[] = [];
      if (isGrowth && data.analytics) {
        const series: Array<[string, string, string]> = [["daily", "date", "registrations"], ["weekly", "week", "registrations"], ["monthly", "month", "registrations"], ["quarterly", "quarter", "registrations"], ["yearly", "year", "registrations"], ["visitTrends", "date", "visits"], ["outstandingTrend", "date", "outstanding"]];
        for (const [key, periodKey, valueKey] of series) {
          const points = data.analytics[key];
          if (Array.isArray(points)) for (const point of points as Row[]) allRows.push({ series: key, period: point[periodKey], value: point[valueKey] });
        }
        for (const key of ["gender", "patientType", "newVsReturning"]) {
          const points = data.analytics[key];
          if (Array.isArray(points)) for (const point of points as Row[]) allRows.push({ series: key, period: point.name, value: point.value ?? point.patients });
        }
      }
      const firstParams = new URLSearchParams({ page: "1", limit: "100" });
      if (search.trim()) firstParams.set("search", search.trim());
      if (usesDateRange) { firstParams.set("from", from); firstParams.set("to", to); }
      if (!isGrowth) {
        const firstResponse = await fetch(`/api/patients-dashboard/${currentSlug}?${firstParams}`, { cache: "no-store", headers: tokenHeaders() });
        const firstResult = await firstResponse.json();
        if (!firstResponse.ok || !firstResult.success) throw new Error(firstResult.message || "Export failed");
        allRows.push(...(firstResult.data.rows || []));
        const totalPages = Math.min(100, Number(firstResult.data.meta?.totalPages || 1));
        for (let pageNumber = 2; pageNumber <= totalPages; pageNumber += 1) {
          const params = new URLSearchParams(firstParams);
          params.set("page", String(pageNumber));
          const response = await fetch(`/api/patients-dashboard/${currentSlug}?${params}`, { cache: "no-store", headers: tokenHeaders() });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || "Export failed");
          allRows.push(...(result.data.rows || []));
        }
      }
      if (!allRows.length) { toast.error("There are no rows to export"); return; }
      const columns = Array.from(new Set(allRows.flatMap((row) => Object.keys(row))));
      const cell = (value: unknown) => {
        const raw = Array.isArray(value) ? value.join(", ") : value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
        const safe = /^[\s]*[=+@-]/.test(raw) ? `'${raw}` : raw;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const csv = [columns.join(","), ...allRows.map((row) => columns.map((key) => cell(row[key])).join(","))].join("\r\n");
      const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${currentSlug}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      toast.error(exportError instanceof Error ? exportError.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const stats = data?.stats;
  const cards = useMemo(() => [
    { label: "Total patients", value: stats?.totalPatients, icon: Users, target: "total-patients" as PageSlug },
    { label: "Today's patients", value: stats?.todayPatients, comparison: stats ? stats.todayPatients - stats.yesterdayPatients : undefined, icon: CalendarDays, target: "todays-patients" as PageSlug },
    { label: "New (last 30 days)", value: stats?.newPatients, comparison: stats ? stats.newPatients - stats.previousPeriodPatients : undefined, icon: UserPlus, target: "new-patients" as PageSlug },
    { label: "Returning patients", value: stats?.returningPatients, icon: UserRound, target: "returning-patients" as PageSlug },
    { label: "Male patients", value: stats?.malePatients, icon: User, target: "male-patients" as PageSlug },
    { label: "Female patients", value: stats?.femalePatients, icon: User, target: "female-patients" as PageSlug },
    { label: "Corporate patients", value: stats?.corporatePatients, icon: Building2, target: "corporate-patients" as PageSlug },
    { label: "Outstanding balance", value: stats?.outstandingBalance, icon: Wallet, target: "outstanding-payments" as PageSlug, currency: true },
  ], [stats]);

  const chartData = data?.analytics || {};
  const rows = data?.rows || [];

  return <div className="space-y-6">
    <nav aria-label="Patient dashboard pages" className="flex gap-2 overflow-x-auto pb-1">{PATIENT_DASHBOARD_PAGES.map((item) => <button key={item.id} type="button" aria-current={currentSlug === item.slug ? "page" : undefined} onClick={() => goTo(item.slug)} className={`shrink-0 rounded-full px-3 py-2 text-[11px] font-semibold transition ${currentSlug === item.slug ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{item.label}</button>)}</nav>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">Patient management</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{title}</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">{isOverview ? "Live patient counts and activity from your registered patients, reports, appointments, and home collections." : currentSlug === "new-patients" ? "Patients registered during the selected reporting window (up to 30 days by default)." : currentSlug === "returning-patients" ? "Patients with multiple recorded tests, visits, or home collections." : "Live records from the existing patient and laboratory data."}</p></div>
      <div className="flex gap-2"><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</button>{!isOverview && currentSlug !== "total-patients" && <button type="button" onClick={() => void exportCsv()} disabled={exporting || loading} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><Download className="h-4 w-4" />{exporting ? "Exporting…" : "Export CSV"}</button>}</div>
    </div>

    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={() => void load()} className="font-semibold underline">Try again</button></div>}

    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => { const Icon = card.icon; return <button key={card.label} type="button" onClick={() => goTo(card.target)} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-indigo-200 hover:shadow-md"><span className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{card.label}</span><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon className="h-4 w-4" /></span></span><span className="mt-3 block text-2xl font-bold tracking-tight text-slate-900">{loading && !stats ? <span className="inline-block h-7 w-20 animate-pulse rounded bg-slate-100" /> : card.currency ? money(card.value) : Number(card.value || 0).toLocaleString("en-IN")}</span>{card.comparison !== undefined && <span className={`mt-1 inline-flex items-center gap-1 text-[11px] font-medium ${card.comparison >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{card.comparison >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{Math.abs(card.comparison)} vs previous period</span>}</button>; })}
    </section>

    {currentSlug === "outstanding-payments" && <section className="grid gap-3 sm:grid-cols-3"><MiniMetric label="Patients with outstanding balances" value={stats?.patientsWithDues} loading={loading} /><MiniMetric label="Unpaid patients" value={stats?.unpaidPatients} loading={loading} /><MiniMetric label="Partially paid patients" value={stats?.partiallyPaidPatients} loading={loading} /></section>}

    {(isOverview || isGrowth) && <>
      {isGrowth && <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        
    <label className="text-xs font-semibold text-slate-500">Date range<select value={datePreset} onChange={(event) => { const value = event.target.value as DatePreset; setDatePreset(value); if (value !== "custom") { const next = presetRange(value); setFrom(next.from); setTo(next.to); } }} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option value="today">Today</option><option value="last7">Last 7 days</option><option value="last30">Last 30 days</option><option value="last90">Last 90 days</option><option value="thisMonth">This month</option><option value="lastMonth">Last month</option><option value="thisYear">This year</option><option value="custom">Custom range</option></select></label><label className="text-xs font-semibold text-slate-500">From<input type="date" value={from} max={to} onChange={(event) => { setDatePreset("custom"); setFrom(event.target.value); }} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700" /></label><label className="text-xs font-semibold text-slate-500">To<input type="date" value={to} min={from} onChange={(event) => { setDatePreset("custom"); setTo(event.target.value); }} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700" /></label><p className="pb-2 text-xs text-slate-500">Daily, monthly, visit, and report-balance trends follow the selected range.</p></div>}
      {loading && !data ? <div className="grid gap-4 lg:grid-cols-2">{[1, 2, 3, 4].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-100" />)}</div> : <>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Patient registrations">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={(chartData.monthly as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Area type="monotone" dataKey="registrations" stroke="#4f46e5" fill="#c7d2fe" /></AreaChart></ResponsiveContainer></ChartCard>
          {isGrowth && <ChartCard title="Monthly registration line"><ResponsiveContainer width="100%" height="100%"><LineChart data={(chartData.monthly as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="registrations" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></ChartCard>}
          <ChartCard title="Daily registrations"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.daily as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="registrations" fill="#0ea5e9" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
          {isGrowth && <ChartCard title="Weekly registrations"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.weekly as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="week" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="registrations" fill="#6366f1" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>}
          {isGrowth && <ChartCard title="Quarterly registrations"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.quarterly as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="quarter" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="registrations" fill="#10b981" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>}
          {isGrowth && <ChartCard title="Yearly registrations"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.yearly as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="year" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="registrations" fill="#f59e0b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>}
          <ChartCard title="Patient distribution"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={(chartData.gender as Row[] | undefined) || []} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} label>{((chartData.gender as Row[] | undefined) || []).map((entry, index) => <Cell key={string(entry.name)} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></ChartCard>
          <ChartCard title="Corporate and individual"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={(chartData.patientType as Row[] | undefined) || []} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} label>{((chartData.patientType as Row[] | undefined) || []).map((entry, index) => <Cell key={string(entry.name)} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></ChartCard>
          <ChartCard title="New registrations and returning patients"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.newVsReturning as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="patients" fill="#6366f1" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
          <ChartCard title="Visit trends"><ResponsiveContainer width="100%" height="100%"><AreaChart data={(chartData.visitTrends as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Area type="monotone" dataKey="visits" stroke="#10b981" fill="#a7f3d0" /></AreaChart></ResponsiveContainer></ChartCard>
          <ChartCard title="Current report balances by report date"><ResponsiveContainer width="100%" height="100%"><BarChart data={(chartData.outstandingTrend as Row[] | undefined) || []}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(value) => money(value)} /><Bar dataKey="outstanding" fill="#f59e0b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
        </div>
        {isOverview && <div className="grid gap-4 xl:grid-cols-2"><PreviewTable title="Recent registrations" rows={(chartData.recentRegistrations as Row[] | undefined) || []} onOpen={() => goTo("recent-registrations")} /><PreviewTable title="Recent visits" rows={(chartData.recentVisits as Row[] | undefined) || []} onOpen={() => goTo("recent-visits")} /><PreviewTable title="Recently added corporate patients" rows={(chartData.recentCorporatePatients as Row[] | undefined) || []} onOpen={() => goTo("corporate-patients")} /><PreviewTable title="Patients with outstanding balances" rows={(chartData.outstandingPatients as Row[] | undefined) || []} onOpen={() => goTo("outstanding-payments")} /></div>}
      </>}
    </>}

    {currentSlug === "total-patients" && <AdminPatients />}
    {currentSlug === "todays-patients" && <PreviewTable title={`Visits from ${from} to ${to} (${Number(data?.analytics?.todayVisitCount || 0)})`} rows={(data?.analytics?.todayVisits as Row[] | undefined) || []} onOpen={() => goTo("recent-visits")} />}

    {!isOverview && !isGrowth && currentSlug !== "total-patients" && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 p-4"><label className="relative min-w-52 flex-1 sm:max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search patient records" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-300 focus:bg-white" /></label>{usesDateRange && <div className="flex items-end gap-2"><label className="text-[11px] font-semibold text-slate-500">From<input aria-label="From date" type="date" value={from} max={to} onChange={(event) => { setPage(1); setFrom(event.target.value); }} className="mt-1 block rounded-lg border border-slate-200 px-2 py-2 text-xs" /></label><label className="text-[11px] font-semibold text-slate-500">To<input aria-label="To date" type="date" value={to} min={from} onChange={(event) => { setPage(1); setTo(event.target.value); }} className="mt-1 block rounded-lg border border-slate-200 px-2 py-2 text-xs" /></label></div>}<p className="text-xs text-slate-500">{loading ? "Loading…" : `${data?.meta.total.toLocaleString("en-IN") || 0} records`}</p></div>
      {currentSlug === "new-patients" && <p className="px-4 pt-3 text-xs text-slate-500">Reporting period: {from} to {to}. Today&apos;s registrations are included in this 30-day window.</p>}
      {currentSlug === "returning-patients" && <p className="px-4 pt-3 text-xs text-slate-500">A patient is returning when reports, appointments, or home collections show prior activity.</p>}
      {currentSlug === "outstanding-payments" && <p className="px-4 pt-3 text-xs text-slate-500">Balances use non-rejected laboratory reports (amount minus paid amount). Separate invoices, due dates, refunds, and receipts are not stored in the current report model.</p>}
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{columnsFor(currentSlug).map((column) => <th key={column.key} className="px-4 py-3 font-bold">{column.label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading && !data ? <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500">Loading patient data…</td></tr> : error ? <tr><td colSpan={8} className="px-4 py-12 text-center text-rose-600">Could not load these records.</td></tr> : rows.length === 0 ? <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500">No records match these filters.</td></tr> : rows.map((row, index) => <tr key={string(row.id || row.patientId) || index} className="hover:bg-slate-50/70">{columnsFor(currentSlug).map((column) => <td key={column.key} className="px-4 py-3.5 text-slate-700">{renderCell(row, column.key)}</td>)}</tr>)}</tbody></table></div>
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3"><span className="text-xs text-slate-500">Page {data?.meta.page || 1} of {data?.meta.totalPages || 1}</span><div className="flex gap-2"><button type="button" disabled={loading || page <= 1} onClick={() => { const next = page - 1; setPage(next); void load(next); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button><button type="button" disabled={loading || page >= (data?.meta.totalPages || 1)} onClick={() => { const next = page + 1; setPage(next); void load(next); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button></div></div>
    </section>}
  </div>;
}

type Column = { key: string; label: string };
function columnsFor(section: PageSlug): Column[] {
  if (section === "outstanding-payments") return [{ key: "patientId", label: "Patient ID" }, { key: "patientName", label: "Patient" }, { key: "phone", label: "Mobile" }, { key: "patientCategory", label: "Category" }, { key: "reportCount", label: "Reports" }, { key: "totalAmount", label: "Billed" }, { key: "paidAmount", label: "Paid" }, { key: "balance", label: "Balance" }];
  if (section === "recent-visits") return [{ key: "id", label: "Visit ID" }, { key: "patientId", label: "Patient ID" }, { key: "patientName", label: "Patient" }, { key: "phone", label: "Mobile" }, { key: "visitDate", label: "Visit date" }, { key: "visitTime", label: "Visit time" }, { key: "visitType", label: "Type" }, { key: "tests", label: "Tests" }, { key: "status", label: "Status" }, { key: "paymentStatus", label: "Payment" }];
  const patient: Column[] = [{ key: "id", label: "Patient ID" }, { key: "patientName", label: "Patient" }, { key: "phone", label: "Mobile" }, { key: "email", label: "Email" }, { key: "gender", label: "Gender" }, { key: "registeredAt", label: "Registered" }, { key: "patientCategory", label: "Category" }];
  if (section === "recent-registrations") patient.splice(2, 0, { key: "age", label: "Age" });
  if (["returning-patients", "male-patients", "female-patients", "corporate-patients"].includes(section)) patient.push({ key: "latestVisitDate", label: "Latest visit" }, { key: "totalVisits", label: "Visits" }, { key: "totalTests", label: "Tests" }, { key: "lastTestDate", label: "Last test" });
  if (section === "returning-patients") patient.splice(patient.length - 4, 0, { key: "previousVisitDate", label: "Previous visit" });
  if (section === "corporate-patients") patient.push({ key: "companyName", label: "Company" }, { key: "corporateId", label: "Corporate ID" }, { key: "employeeId", label: "Employee ID" });
  return patient;
}

function renderCell(row: Row, key: string) {
  if (key === "patientName") return nameOf(row) || "—";
  if (key === "age") return ageOf(row.dob);
  if (key === "registeredAt" || key === "visitDate" || key === "latestVisitDate" || key === "previousVisitDate" || key === "lastTestDate") return dateText(row[key]);
  if (["totalAmount", "paidAmount", "balance"].includes(key)) return money(row[key]);
  if (key === "tests" && Array.isArray(row.tests)) return row.tests.join(", ");
  if (key === "status" || key === "paymentStatus") return <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold capitalize text-slate-700">{string(row[key]) || "—"}</span>;
  return string(row[key]) || "—";
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 text-sm font-semibold text-slate-800">{title}</h2><div className="h-64">{children}</div></section>;
}

function MiniMetric({ label, value, loading }: { label: string; value?: number; loading: boolean }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[11px] font-semibold text-slate-500">{label}</p><p className="mt-2 text-xl font-bold text-slate-900">{loading && value === undefined ? "…" : Number(value || 0).toLocaleString("en-IN")}</p></div>;
}

function PreviewTable({ title, rows, onOpen }: { title: string; rows: Row[]; onOpen: () => void }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-slate-800">{title}</h2><button type="button" onClick={onOpen} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">View all</button></div>{rows.length ? <div className="divide-y divide-slate-100">{rows.slice(0, 5).map((row, index) => <div key={string(row.id || row.patientId) || index} className="flex items-center justify-between gap-3 py-2.5"><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{nameOf(row) || string(row.patientId) || "Patient activity"}</p><p className="mt-0.5 truncate text-[11px] text-slate-500">{string(row.id || row.source || row.visitType)} {row.visitDate ? `· ${string(row.visitDate)}` : row.registeredAt ? `· ${dateText(row.registeredAt)}` : ""}</p></div>{row.balance !== undefined && <span className="shrink-0 text-xs font-semibold text-amber-700">{money(row.balance)}</span>}</div>)}</div> : <p className="py-6 text-center text-xs text-slate-400">No records yet.</p>}</section>;
}

"use client";
import { useCallback, useEffect, useState } from "react";
import { Search, Download, Eye, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { getStatusConfig } from "@/lib/utils";
import type { Report } from "@/types";
import ReportModal from "./ReportModal";
import toast from "react-hot-toast";

interface ReportsListProps {
  initialStatus?: "all" | "completed" | "processing" | "pending";
}

export default function ReportsList({ initialStatus = "all" }: ReportsListProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>(initialStatus);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Report | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        sortBy,
        sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (filterStatus !== "all") params.set("status", filterStatus);

      const token = localStorage.getItem("token");
      const res = await fetch(`/api/reports?${params.toString()}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load reports");
      }
      setReports(json.data ?? []);
      setTotal(json.meta?.total ?? (json.data?.length ?? 0));
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reports");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStatus, sortBy, sortOrder]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setFilterStatus(initialStatus);
    setPage(1);
  }, [initialStatus]);

  const handleDownloadSummary = (r: Report) => {
    const lines = [
      `LAL Pathology Lab Report`,
      `Report ID: ${r.reportId}`,
      `Patient: ${r.patientName} (${r.patientId})`,
      `Test: ${r.testName}`,
      `Collection Date: ${r.collectionDate}`,
      `Doctor: ${r.doctor}`,
      `Status: ${r.status}`,
      ...(r.parameters?.map(
        (p) => ` - ${p.name}: ${p.value} ${p.unit} (Normal: ${p.normalRange}) [${p.status}]`
      ) ?? []),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${r.reportId}-${r.testName.replace(/\s+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${r.reportId}`);
  };

  return (
    <>
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              My Reports
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{total} report(s) found</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                className="form-input pl-8 text-xs h-9 w-48"
                placeholder="Search test, ID, date..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
            </div>
            <select
              className="form-input text-xs h-9 w-36"
              value={filterStatus}
              onChange={(e) => {
                setPage(1);
                setFilterStatus(e.target.value);
              }}
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="processing">Processing</option>
              <option value="pending">Pending</option>
            </select>
            <select
              className="form-input text-xs h-9 w-36"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, ord] = e.target.value.split(":");
                setSortBy(field);
                setSortOrder(ord === "asc" ? "asc" : "desc");
              }}
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="collectionDate:desc">Collection Date ↓</option>
              <option value="collectionDate:asc">Collection Date ↑</option>
              <option value="testName:asc">Test Name A–Z</option>
            </select>
            <button
              type="button"
              onClick={fetchReports}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="card p-4 mb-4 border-red-200 bg-red-50 flex items-center justify-between text-xs text-red-700">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </span>
            <button onClick={fetchReports} className="px-3 py-1 rounded bg-red-600 text-white font-medium">
              Retry
            </button>
          </div>
        )}

        <div className="card overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Test Name</th>
                <th>Date</th>
                <th>Doctor</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-8">
                    Loading reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-8">
                    No reports found in the database.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id || r.reportId}>
                    <td className="font-mono text-xs text-slate-500">{r.reportId}</td>
                    <td className="font-medium text-slate-800 text-xs">{r.testName}</td>
                    <td className="text-xs">{r.collectionDate}</td>
                    <td className="text-xs text-slate-500">{r.doctor}</td>
                    <td>
                      <span className={getStatusConfig(r.status).className}>
                        {getStatusConfig(r.status).label}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1.5">
                        <button
                          disabled={r.status !== "completed"}
                          onClick={() => setSelected(r)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        <button
                          disabled={r.status !== "completed"}
                          onClick={() => handleDownloadSummary(r)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Download className="w-3 h-3" /> Save
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {selected && <ReportModal report={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

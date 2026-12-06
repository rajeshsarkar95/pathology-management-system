"use client";
import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, AlertTriangle, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { getStatusConfig } from "@/lib/utils";
import type { Report, ReportStatus } from "@/types";

export default function AdminReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ total: 0, completed: 0, processing: 0, pending: 0 });

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        scope: "all",
        page: String(page),
        limit: "15",
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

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
      setTotalPages(json.meta?.totalPages ?? 1);
      if (json.meta?.counts) setCounts(json.meta.counts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reports");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const patchReport = async (reportId: string, body: Record<string, unknown>, msg: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Update failed");
      }
      toast.success(msg);
      fetchReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const deleteReport = async (reportId: string) => {
    if (!window.confirm(`Delete report ${reportId}?`)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }
      toast.success(`Report ${reportId} deleted`);
      fetchReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const metrics = [
    { label: "Total", value: counts.total, color: "text-slate-900" },
    { label: "Completed", value: counts.completed, color: "text-emerald-600" },
    { label: "Processing", value: counts.processing, color: "text-amber-600" },
    { label: "Pending", value: counts.pending, color: "text-red-600" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "DM Serif Display, serif" }}>
          Manage Reports
        </h1>
        <button
          type="button"
          onClick={fetchReports}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {metrics.map((m) => (
          <div key={m.label} className="card p-4">
            <p className="text-slate-400 text-xs mb-1">{m.label}</p>
            <p className={`text-2xl font-bold ${m.color}`}>{m.value}</p>
          </div>
        ))}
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

      <div className="card">
        <div className="card-header flex-wrap gap-3">
          <span className="card-title">All Uploaded Reports</span>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                className="form-input pl-8 text-xs h-9 w-48"
                placeholder="Search patient, test, ID..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
            </div>
            <select
              className="form-input text-xs h-9 w-36"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Test</th>
                <th>Date</th>
                <th>Current Status</th>
                <th>Workflow</th>
                <th>Update Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 py-8">
                    Loading reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 py-8">
                    No reports found in the database.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id || r.reportId}>
                    <td className="font-mono text-xs text-slate-500">{r.reportId}</td>
                    <td className="font-medium text-slate-800 text-xs">
                      {r.patientName}
                      <span className="block text-[11px] text-slate-400">{r.patientId}</span>
                    </td>
                    <td className="text-xs">{r.testName}</td>
                    <td className="text-xs text-slate-500">{r.collectionDate}</td>
                    <td>
                      <span className={getStatusConfig(r.status).className}>
                        {getStatusConfig(r.status).label}
                      </span>
                    </td>
                    <td className="text-xs space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          patchReport(
                            r.reportId,
                            { approved: !r.approved },
                            !r.approved ? "Report approved" : "Approval removed"
                          )
                        }
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          r.approved
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {r.approved ? "Approved" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchReport(
                            r.reportId,
                            { delivered: !r.delivered },
                            !r.delivered ? "Marked delivered" : "Delivery unmarked"
                          )
                        }
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          r.delivered
                            ? "bg-teal-50 text-teal-700 border-teal-200"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {r.delivered ? "Delivered" : "Deliver"}
                      </button>
                    </td>
                    <td>
                      <select
                        className="form-input text-xs py-1 h-8 w-32"
                        value={r.status}
                        onChange={(e) =>
                          patchReport(
                            r.reportId,
                            { status: e.target.value as ReportStatus },
                            `Status updated to ${e.target.value}`
                          )
                        }
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="completed">Completed</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => deleteReport(r.reportId)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                        aria-label={`Delete ${r.reportId}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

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
                className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

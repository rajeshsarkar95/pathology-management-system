"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, AlertTriangle, Search } from "lucide-react";
import { getStatusConfig } from "@/lib/utils";
import type { Report } from "@/types";

interface TestHistoryProps {
  initialStatus?: "all" | "completed" | "processing" | "pending";
}

export default function TestHistory({ initialStatus = "all" }: TestHistoryProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/reports?limit=200&sortBy=collectionDate&sortOrder=desc", {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load test history");
      }
      setReports(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load test history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    setStatusFilter(initialStatus);
  }, [initialStatus]);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = reports.filter((r) => {
      const matchSearch =
        !q ||
        r.testName.toLowerCase().includes(q) ||
        r.reportId.toLowerCase().includes(q) ||
        r.collectionDate.includes(q);
      const matchStatus = statusFilter === "all" || r.status === statusFilter;
      return matchSearch && matchStatus;
    });

    const groups = new Map<string, Report[]>();
    for (const r of filtered) {
      const parsed = new Date(r.collectionDate);
      const label = Number.isNaN(parsed.getTime())
        ? "Other Dates"
        : parsed.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      const list = groups.get(label) ?? [];
      list.push(r);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [reports, search, statusFilter]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Test History
        </h1>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tests..."
              className="form-input pl-8 text-xs h-9 w-44"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-input text-xs h-9 w-36"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
          </select>
          <button
            type="button"
            onClick={fetchHistory}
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
          <button onClick={fetchHistory} className="px-3 py-1 rounded bg-red-600 text-white font-medium">
            Retry
          </button>
        </div>
      )}

      <div className="card">
        <div className="p-6 space-y-6">
          {loading ? (
            <p className="text-sm text-slate-400 text-center py-8">Loading test history...</p>
          ) : grouped.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No test history records found in the database.
            </p>
          ) : (
            grouped.map(([month, items]) => (
              <div key={month}>
                <h3 className="font-semibold text-slate-700 text-sm mb-3 pb-2 border-b border-slate-100">
                  {month}
                </h3>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item._id || item.reportId}
                      className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0"
                    >
                      <div>
                        <span className="text-sm text-slate-700 font-medium">{item.testName}</span>
                        <p className="text-xs text-slate-400">
                          {item.reportId} • {item.collectionDate} • {item.doctor}
                        </p>
                      </div>
                      <span className={getStatusConfig(item.status).className}>
                        {getStatusConfig(item.status).label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

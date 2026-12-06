"use client";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Search, RefreshCw, AlertTriangle, Trash2, Plus, X } from "lucide-react";
import type { Appointment } from "@/types";

const STATUS_BADGES: Record<Appointment["status"], string> = {
  booked: "bg-blue-50 text-blue-700",
  confirmed: "bg-amber-50 text-amber-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-500",
};

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newAppointment, setNewAppointment] = useState({ patientName: "", phone: "", testType: "", collectionType: "home", preferredDate: "", preferredTime: "", address: "", notes: "" });

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        sortBy: "preferredDate",
        sortOrder: "desc",
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (dateFilter) params.set("date", dateFilter);

      const token = localStorage.getItem("token");
      const res = await fetch(`/api/appointments?${params.toString()}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load appointments");
      }
      setAppointments(json.data ?? []);
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load appointments");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, dateFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const updateStatus = async (id: string, status: Appointment["status"]) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status,
          ...(status === "completed" ? { paymentStatus: "paid" } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update appointment");
      }
      toast.success(`Appointment marked ${status}`);
      fetchAppointments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const deleteAppointment = async (id: string) => {
    if (!window.confirm("Delete this appointment?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/appointments/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }
      toast.success("Appointment deleted");
      fetchAppointments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const createAppointment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^[6-9]\d{9}$/.test(newAppointment.phone.trim())) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }
    setCreating(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(newAppointment),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not create appointment");
      toast.success("Appointment created");
      setCreateOpen(false);
      setNewAppointment({ patientName: "", phone: "", testType: "", collectionType: "home", preferredDate: "", preferredTime: "", address: "", notes: "" });
      setPage(1);
      await fetchAppointments();
    } catch (createError) {
      toast.error(createError instanceof Error ? createError.message : "Could not create appointment");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="mb-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Appointments
          </h1>
          <p className="text-slate-400 text-sm">Manage lab and home collection bookings</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary h-9 px-3 py-2 text-xs"><Plus className="h-4 w-4" />New appointment</button>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              className="form-input pl-8 text-xs h-9 w-44"
              placeholder="Search patient, test..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setPage(1);
              setDateFilter(e.target.value);
            }}
            className="form-input text-xs h-9 w-36"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="form-input text-xs h-9 w-32"
          >
            <option value="all">All Status</option>
            <option value="booked">Booked</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button
            type="button"
            onClick={fetchAppointments}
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
          <button onClick={fetchAppointments} className="px-3 py-1 rounded bg-red-600 text-white font-medium">
            Retry
          </button>
        </div>
      )}

      {createOpen && <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !creating) setCreateOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="new-appointment-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"><header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6"><div><h2 id="new-appointment-title" className="font-semibold text-slate-900">Book an appointment</h2><p className="mt-0.5 text-xs text-slate-500">Create a lab visit or home collection booking.</p></div><button type="button" onClick={() => setCreateOpen(false)} disabled={creating} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close appointment form"><X className="h-5 w-5" /></button></header><form onSubmit={createAppointment} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6"><label className="text-xs font-semibold text-slate-600">Patient name<input required maxLength={200} value={newAppointment.patientName} onChange={(event) => setNewAppointment({ ...newAppointment, patientName: event.target.value })} className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600">Mobile number<input required inputMode="numeric" maxLength={10} value={newAppointment.phone} onChange={(event) => setNewAppointment({ ...newAppointment, phone: event.target.value.replace(/\D/g, "").slice(0, 10) })} className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600">Test<input required maxLength={160} value={newAppointment.testType} onChange={(event) => setNewAppointment({ ...newAppointment, testType: event.target.value })} placeholder="Enter test name" className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600">Collection method<select required value={newAppointment.collectionType} onChange={(event) => setNewAppointment({ ...newAppointment, collectionType: event.target.value })} className="form-input mt-1.5"><option value="home">Home collection</option><option value="lab">Main lab</option><option value="lab2">Other lab</option></select></label><label className="text-xs font-semibold text-slate-600">Preferred date<input type="date" required min={new Date().toISOString().slice(0, 10)} value={newAppointment.preferredDate} onChange={(event) => setNewAppointment({ ...newAppointment, preferredDate: event.target.value })} className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600">Preferred time<input type="time" required value={newAppointment.preferredTime} onChange={(event) => setNewAppointment({ ...newAppointment, preferredTime: event.target.value })} className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Collection address<input required={newAppointment.collectionType === "home"} maxLength={300} value={newAppointment.address} onChange={(event) => setNewAppointment({ ...newAppointment, address: event.target.value })} className="form-input mt-1.5" /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Notes<textarea rows={2} maxLength={1000} value={newAppointment.notes} onChange={(event) => setNewAppointment({ ...newAppointment, notes: event.target.value })} className="form-input mt-1.5" /></label><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:col-span-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setCreateOpen(false)} disabled={creating} className="btn-outline">Cancel</button><button type="submit" disabled={creating} className="btn-primary">{creating ? "Booking..." : "Create appointment"}</button></div></form></section></div>}

      <div className="card overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Test</th>
              <th>Date &amp; Time</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center text-slate-400 py-8">
                  Loading appointments...
                </td>
              </tr>
            ) : appointments.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-slate-400 py-8">
                  No appointments found in the database.
                </td>
              </tr>
            ) : (
              appointments.map((a) => (
                <tr key={a._id}>
                  <td>
                    <p className="font-medium text-slate-800 text-xs">{a.patientName}</p>
                    <p className="text-[11px] text-slate-400">{a.phone}</p>
                  </td>
                  <td className="text-xs">{a.testType}</td>
                  <td className="font-medium text-xs">
                    {a.preferredDate} • {a.preferredTime}
                  </td>
                  <td>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        a.collectionType === "home"
                          ? "bg-teal-50 text-teal-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {a.collectionType === "home" ? "Home" : "Lab"}
                    </span>
                  </td>
                  <td>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGES[a.status]}`}>
                      {a.status}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <select
                        value={a.status}
                        onChange={(e) => updateStatus(a._id, e.target.value as Appointment["status"])}
                        className="form-input text-xs py-1 h-8 w-28"
                      >
                        <option value="booked">Booked</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteAppointment(a._id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        aria-label="Delete appointment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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

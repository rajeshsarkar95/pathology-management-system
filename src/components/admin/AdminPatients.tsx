"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Search, UserPlus, RefreshCw, AlertTriangle, X } from "lucide-react";
import toast from "react-hot-toast";

interface PatientRecord {
  id: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  phone: string;
  email?: string;
  bloodGroup?: string;
  city?: string;
  referringDoctor?: string;
  registeredAt: string;
}

function calcAge(dob: string): string {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "-";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return String(age);
}

export default function AdminPatients() {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<PatientRecord | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        sortBy: "registeredAt",
        sortOrder: "desc",
      });
      if (search.trim()) params.set("search", search.trim());
      if (genderFilter !== "all") params.set("gender", genderFilter);

      const token = localStorage.getItem("token");
      const res = await fetch(`/api/patients?${params.toString()}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load patients");
      }
      setPatients(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load patients");
    } finally {
      setLoading(false);
    }
  }, [page, search, genderFilter]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleAddPatient = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ firstName, lastName, dob, gender, phone, email, city }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to register patient");
      }
      toast.success(`Registered ${json.data?.id}`);
      setShowAdd(false);
      setFirstName("");
      setLastName("");
      setDob("");
      setPhone("");
      setEmail("");
      setCity("");
      fetchPatients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to register patient");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "DM Serif Display, serif" }}>
          All Patients
        </h1>
        <button
          type="button"
          onClick={fetchPatients}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="card p-4 mb-4 border-red-200 bg-red-50 flex items-center justify-between text-xs text-red-700">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {error}
          </span>
          <button onClick={fetchPatients} className="px-3 py-1 rounded bg-red-600 text-white font-medium">
            Retry
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-header flex-wrap gap-3">
          <span className="card-title">Patient Directory — {total} registered</span>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                className="form-input pl-8 text-xs h-9 w-48"
                placeholder="Search patients..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
            </div>
            <select
              className="form-input text-xs h-9 w-32"
              value={genderFilter}
              onChange={(e) => {
                setPage(1);
                setGenderFilter(e.target.value);
              }}
            >
              <option value="all">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <button
              className="btn-primary py-2 px-3 text-xs rounded-lg flex items-center gap-1.5"
              onClick={() => setShowAdd(true)}
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Patient
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Age / Gender</th>
                <th>City</th>
                <th>Registered</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    Loading patients...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    No patients found in the database.
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-slate-500">{p.id}</td>
                    <td className="font-medium text-slate-800 text-xs">
                      {p.firstName} {p.lastName}
                    </td>
                    <td className="text-xs">{p.phone}</td>
                    <td className="text-xs">
                      {calcAge(p.dob)} / {p.gender}
                    </td>
                    <td className="text-xs text-slate-500">{p.city || "-"}</td>
                    <td className="text-xs text-slate-400">
                      {new Date(p.registeredAt).toLocaleDateString("en-IN")}
                    </td>
                    <td>
                      <button
                        className="text-xs text-blue-600 hover:underline"
                        onClick={() => setSelected(p)}
                      >
                        View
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

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {selected.firstName} {selected.lastName}
              </h3>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-1.5 text-slate-600">
              <p><strong>ID:</strong> {selected.id}</p>
              <p><strong>Phone:</strong> {selected.phone}</p>
              <p><strong>Email:</strong> {selected.email || "-"}</p>
              <p><strong>DOB / Gender:</strong> {selected.dob} ({selected.gender})</p>
              <p><strong>Blood Group:</strong> {selected.bloodGroup || "-"}</p>
              <p><strong>City:</strong> {selected.city || "-"}</p>
              <p><strong>Referring Doctor:</strong> {selected.referringDoctor || "-"}</p>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAdd(false);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Register New Patient</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPatient} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">First Name *</label>
                  <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">Last Name *</label>
                  <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className="form-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Date of Birth *</label>
                  <input type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">Gender *</label>
                  <select value={gender} onChange={(e) => setGender(e.target.value as "Male" | "Female" | "Other")} className="form-input">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">10-Digit Mobile *</label>
                <input required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="form-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">City</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} className="form-input" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-outline py-2 px-4 text-xs">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary py-2 px-4 text-xs disabled:opacity-60">
                  {saving ? "Saving..." : "Save Patient"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Search, UserPlus, RefreshCw, AlertTriangle, X, Activity, FileText, Clock3, HeartPulse, ShieldAlert, Download, Pencil, Trash2 } from "lucide-react";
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
  allergies?: string;
  notes?: string;
  medicalHistory?: ClinicalRecord[];
  allergyRecords?: ClinicalRecord[];
  patientCategory?: string;
  corporate?: Record<string, string>;
  insuranceRecords?: InsuranceRecord[];
}

interface InsuranceRecord {
  recordId: string;
  provider: string;
  policyNumber: string;
  policyHolderName: string;
  policyType: string;
  validUntil: string;
  coverageAmount: number;
  remainingCoverage: number;
  status: string;
  notes: string;
}

interface ClinicalRecord {
  recordId: string;
  condition?: string;
  name?: string;
  category?: string;
  severity?: string;
  description?: string;
  diagnosisDate?: string;
  treatment?: string;
  medications?: string;
  doctor?: string;
  reaction?: string;
  notes?: string;
  createdAt?: string;
}

interface PatientProfile {
  patient: PatientRecord;
  reports: Array<Record<string, unknown>>;
  visits: Array<{ id: string; date: string; type: string; purpose: string; status: string; notes: string; source: string }>;
  stats: { totalVisits: number; totalTests: number; lastVisitDate: string | null; outstandingBalance: number };
}

interface PatientAnalytics {
  totalPatients: number;
  newToday: number;
  newThisMonth: number;
  returningPatients: number;
  malePatients: number;
  femalePatients: number;
  outstandingBalance: number;
}

type ProfileTab = "overview" | "tests" | "visits" | "medical" | "allergies" | "documents" | "business";
type ClinicalType = "medicalHistory" | "allergyRecords";
interface PatientFile { id: string; name: string; category: string; description: string; uploadedBy: string; contentType: string; size: number; uploadedAt: string }
const documentCategories = ["Identity Documents", "Medical Prescriptions", "Previous Laboratory Reports", "Medical Records", "Insurance Documents", "Other Documents"];
const clinicalDefaults: Record<ClinicalType, Record<string, string>> = {
  medicalHistory: { condition: "", description: "", diagnosisDate: "", treatment: "", medications: "", doctor: "", notes: "" },
  allergyRecords: { name: "", category: "", severity: "Mild", reaction: "", diagnosisDate: "", notes: "" },
};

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
  const [bloodGroupFilter, setBloodGroupFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<PatientRecord | null>(null);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileTab, setProfileTab] = useState<ProfileTab>("overview");
  const [clinicalType, setClinicalType] = useState<ClinicalType>("medicalHistory");
  const [clinicalForm, setClinicalForm] = useState<Record<string, string>>(clinicalDefaults.medicalHistory);
  const [editingClinical, setEditingClinical] = useState<ClinicalRecord | null>(null);
  const [savingClinical, setSavingClinical] = useState(false);
  const [analytics, setAnalytics] = useState<PatientAnalytics | null>(null);
  const [documents, setDocuments] = useState<PatientFile[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentSearch, setDocumentSearch] = useState("");
  const [documentCategory, setDocumentCategory] = useState("all");
  const [uploadCategory, setUploadCategory] = useState(documentCategories[0]);
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);
  const [businessForm, setBusinessForm] = useState<Record<string, string>>({ patientCategory: "Individual" });
  const [insuranceRecords, setInsuranceRecords] = useState<InsuranceRecord[]>([]);
  const [insuranceForm, setInsuranceForm] = useState({ provider: "", policyNumber: "", policyHolderName: "", policyType: "", validUntil: "", coverageAmount: "", remainingCoverage: "", status: "Active", notes: "" });
  const [savingBusiness, setSavingBusiness] = useState(false);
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
      if (bloodGroupFilter !== "all") params.set("bloodGroup", bloodGroupFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (ageMin) params.set("ageMin", ageMin);
      if (ageMax) params.set("ageMax", ageMax);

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
  }, [page, search, genderFilter, bloodGroupFilter, fromDate, toDate, ageMin, ageMax]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");
    fetch("/api/patients/analytics", { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json.success) throw new Error(json.message || "Could not load patient statistics");
        if (active) setAnalytics(json.data as PatientAnalytics);
      })
      .catch((analyticsError) => toast.error(analyticsError instanceof Error ? analyticsError.message : "Could not load patient statistics"));
    return () => { active = false; };
  }, []);

  const fetchDocuments = useCallback(async (patientId: string) => {
    setDocumentsLoading(true);
    try {
      const params = new URLSearchParams();
      if (documentCategory !== "all") params.set("category", documentCategory);
      if (documentSearch.trim()) params.set("search", documentSearch.trim());
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(patientId)}/documents?${params}`, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not load documents");
      setDocuments(json.data as PatientFile[]);
    } catch (documentError) {
      toast.error(documentError instanceof Error ? documentError.message : "Could not load documents");
    } finally {
      setDocumentsLoading(false);
    }
  }, [documentCategory, documentSearch]);

  const selectedPatientId = selected?.id;
  useEffect(() => {
    if (selectedPatientId && profileTab === "documents") void fetchDocuments(selectedPatientId);
  }, [selectedPatientId, profileTab, fetchDocuments]);

  const openPatient = async (patient: PatientRecord) => {
    setSelected(patient);
    setProfile(null);
    setProfileTab("overview");
    setProfileLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(patient.id)}/profile`, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not load patient profile");
      setProfile(json.data as PatientProfile);
      setBusinessForm({ patientCategory: json.data.patient.patientCategory || "Individual", ...(json.data.patient.corporate || {}) });
      setInsuranceRecords(json.data.patient.insuranceRecords || []);
    } catch (profileError) {
      toast.error(profileError instanceof Error ? profileError.message : "Could not load patient profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const exportPatients = async () => {
    try {
      const params = new URLSearchParams({ export: "csv", sortBy: "registeredAt", sortOrder: "desc" });
      if (search.trim()) params.set("search", search.trim());
      if (genderFilter !== "all") params.set("gender", genderFilter);
      if (bloodGroupFilter !== "all") params.set("bloodGroup", bloodGroupFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (ageMin) params.set("ageMin", ageMin);
      if (ageMax) params.set("ageMax", ageMax);
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients?${params}`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      if (!response.ok) throw new Error("Could not export patients");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "patients.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      toast.error(exportError instanceof Error ? exportError.message : "Could not export patients");
    }
  };

  const saveClinical = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSavingClinical(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/clinical`, {
        method: editingClinical ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ type: clinicalType, ...(editingClinical ? { recordId: editingClinical.recordId } : {}), ...clinicalForm }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not save clinical record");
      toast.success(editingClinical ? "Clinical record updated" : "Clinical record added");
      setEditingClinical(null);
      setClinicalForm(clinicalDefaults[clinicalType]);
      await openPatient(selected);
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Could not save clinical record");
    } finally {
      setSavingClinical(false);
    }
  };

  const saveBusiness = async (records = insuranceRecords) => {
    if (!selected) return false;
    setSavingBusiness(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/business`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ corporate: businessForm, insuranceRecords: records }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not save corporate details");
      setInsuranceRecords(json.data.insuranceRecords);
      toast.success("Corporate and insurance details saved");
      await openPatient(selected);
      return true;
    } catch (businessError) {
      toast.error(businessError instanceof Error ? businessError.message : "Could not save corporate details");
      return false;
    } finally {
      setSavingBusiness(false);
    }
  };

  const addInsurance = async (event: FormEvent) => {
    event.preventDefault();
    const next = [...insuranceRecords, {
      ...insuranceForm,
      recordId: crypto.randomUUID(),
      coverageAmount: Number(insuranceForm.coverageAmount),
      remainingCoverage: Number(insuranceForm.remainingCoverage),
    }];
    if (await saveBusiness(next)) setInsuranceForm({ provider: "", policyNumber: "", policyHolderName: "", policyType: "", validUntil: "", coverageAmount: "", remainingCoverage: "", status: "Active", notes: "" });
  };

  const removeClinical = async (type: ClinicalType, record: ClinicalRecord) => {
    if (!selected || !window.confirm("Remove this clinical record?")) return;
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({ type, recordId: record.recordId });
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/clinical?${params}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not remove clinical record");
      toast.success("Clinical record removed");
      await openPatient(selected);
    } catch (removeError) {
      toast.error(removeError instanceof Error ? removeError.message : "Could not remove clinical record");
    }
  };

  const editClinicalRecord = (type: ClinicalType, record: ClinicalRecord) => {
    setClinicalType(type);
    setEditingClinical(record);
    setClinicalForm(Object.fromEntries(Object.keys(clinicalDefaults[type]).map((key) => [key, String(record[key as keyof ClinicalRecord] || "")])));
  };

  const uploadPatientDocuments = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || uploadFiles.length === 0) return;
    setUploadingDocuments(true);
    try {
      const form = new FormData();
      form.set("category", uploadCategory);
      form.set("description", uploadDescription);
      uploadFiles.forEach((file) => form.append("files", file));
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/documents`, { method: "POST", body: form, headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not upload documents");
      toast.success(`${json.data.length} document${json.data.length === 1 ? "" : "s"} uploaded`);
      setUploadFiles([]);
      setUploadDescription("");
      await fetchDocuments(selected.id);
    } catch (uploadError) {
      toast.error(uploadError instanceof Error ? uploadError.message : "Could not upload documents");
    } finally {
      setUploadingDocuments(false);
    }
  };

  const openPatientDocument = async (document: PatientFile, download: boolean) => {
    if (!selected) return;
    const previewWindow = download ? null : window.open("about:blank", "_blank");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/documents/${encodeURIComponent(document.id)}${download ? "?download=1" : ""}`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      if (!response.ok) throw new Error("Could not open document");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      if (download) {
        const link = window.document.createElement("a");
        link.href = url;
        link.download = document.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else if (previewWindow) {
        previewWindow.location.href = url;
      } else {
        URL.revokeObjectURL(url);
        throw new Error("Allow pop-ups to preview this document");
      }
    } catch (documentError) {
      previewWindow?.close();
      toast.error(documentError instanceof Error ? documentError.message : "Could not open document");
    }
  };

  const deletePatientDocument = async (document: PatientFile) => {
    if (!selected || !window.confirm(`Delete ${document.name}?`)) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/patients/${encodeURIComponent(selected.id)}/documents/${encodeURIComponent(document.id)}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not delete document");
      toast.success("Document deleted");
      await fetchDocuments(selected.id);
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete document");
    }
  };

  const handleAddPatient = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const requestBody = { firstName, lastName, dob, gender, phone, email, city };
      let res = await fetch("/api/patients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(requestBody),
      });
      let json = await res.json();
      if (res.status === 409 && json.code === "POSSIBLE_DUPLICATE") {
        const matches = (json.duplicates || []).map((patient: PatientRecord) => `${patient.firstName} ${patient.lastName} (${patient.id}, ${patient.phone})`).join("\n");
        if (!window.confirm(`Possible matching patient records:\n\n${matches}\n\nRegister another record anyway?`)) return;
        res = await fetch("/api/patients", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}) },
          body: JSON.stringify({ ...requestBody, allowDuplicate: true }),
        });
        json = await res.json();
      }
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
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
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

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-5">
        {[
          { label: "Total patients", value: analytics?.totalPatients ?? "—" },
          { label: "Registered today", value: analytics?.newToday ?? "—" },
          { label: "New this month", value: analytics?.newThisMonth ?? "—" },
          { label: "Returning patients", value: analytics?.returningPatients ?? "—" },
          { label: "Outstanding balance", value: analytics ? `₹${analytics.outstandingBalance.toLocaleString("en-IN")}` : "—" },
        ].map((metric) => <div key={metric.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{metric.label}</p><p className="mt-2 text-xl font-bold text-slate-900">{metric.value}</p></div>)}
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
            <select className="form-input text-xs h-9 w-36" aria-label="Filter by blood group" value={bloodGroupFilter} onChange={(event) => { setPage(1); setBloodGroupFilter(event.target.value); }}>
              <option value="all">All blood groups</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => <option key={group}>{group}</option>)}
            </select>
            <input aria-label="Registered from" title="Registered from" type="date" className="form-input text-xs h-9" value={fromDate} onChange={(event) => { setPage(1); setFromDate(event.target.value); }} />
            <input aria-label="Registered to" title="Registered to" type="date" className="form-input text-xs h-9" value={toDate} onChange={(event) => { setPage(1); setToDate(event.target.value); }} />
            <input aria-label="Minimum patient age" title="Minimum age" placeholder="Age from" type="number" min="0" max="125" className="form-input text-xs h-9 w-24" value={ageMin} onChange={(event) => { setPage(1); setAgeMin(event.target.value); }} />
            <input aria-label="Maximum patient age" title="Maximum age" placeholder="Age to" type="number" min="0" max="125" className="form-input text-xs h-9 w-24" value={ageMax} onChange={(event) => { setPage(1); setAgeMax(event.target.value); }} />
            <button type="button" className="text-xs font-semibold text-slate-500 hover:text-slate-800" onClick={() => { setSearch(""); setGenderFilter("all"); setBloodGroupFilter("all"); setFromDate(""); setToDate(""); setAgeMin(""); setAgeMax(""); setPage(1); }}>Clear filters</button>
            <button type="button" onClick={exportPatients} className="btn-outline py-2 px-3 text-xs rounded-lg flex items-center gap-1.5"><Download className="w-3.5 h-3.5" />Export CSV</button>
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
                        onClick={() => void openPatient(p)}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-sm sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) { setSelected(null); setProfile(null); }
          }}
        >
          <section className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h2 className="truncate text-xl font-bold text-slate-950">{selected.firstName} {selected.lastName}</h2><span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700">{selected.id}</span></div>
                <p className="mt-1 text-xs text-slate-500">{calcAge(selected.dob)} years · {selected.gender} · Registered {new Date(selected.registeredAt).toLocaleDateString("en-IN")}</p>
                {profile && (profile.patient.allergies || (profile.patient.allergyRecords?.length ?? 0) > 0) && <p className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"><ShieldAlert className="h-4 w-4 shrink-0" />Allergy warning: {[profile.patient.allergies, ...(profile.patient.allergyRecords || []).map((entry) => `${entry.name} (${entry.severity})`)].filter(Boolean).join(" · ")}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2"><button type="button" onClick={() => window.print()} className="btn-outline px-3 py-2 text-xs">Print</button><button type="button" aria-label="Close patient profile" onClick={() => { setSelected(null); setProfile(null); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button></div>
            </header>

            <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-4 sm:px-6">
              {[{ label: "Visits", value: profile?.stats.totalVisits ?? "—", icon: Clock3 }, { label: "Tests", value: profile?.stats.totalTests ?? "—", icon: Activity }, { label: "Last visit", value: profile?.stats.lastVisitDate ? new Date(profile.stats.lastVisitDate).toLocaleDateString("en-IN") : "—", icon: FileText }, { label: "Outstanding", value: profile ? `₹${profile.stats.outstandingBalance.toLocaleString("en-IN")}` : "—", icon: HeartPulse }].map((stat) => <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-3"><div className="flex items-center gap-2 text-slate-400"><stat.icon className="h-4 w-4" /><span className="text-[10px] font-semibold uppercase tracking-wide">{stat.label}</span></div><p className="mt-2 text-base font-bold text-slate-900">{stat.value}</p></div>)}
            </div>

            <nav className="flex gap-1 overflow-x-auto border-b border-slate-100 px-4 sm:px-6" aria-label="Patient profile sections">
              {(["overview", "tests", "visits", "medical", "allergies", "documents", "business"] as ProfileTab[]).map((tab) => <button type="button" key={tab} onClick={() => { setProfileTab(tab); setEditingClinical(null); setClinicalForm(clinicalDefaults[tab === "allergies" ? "allergyRecords" : "medicalHistory"]); }} className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold capitalize transition ${profileTab === tab ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>{tab === "tests" ? "Test & report history" : tab === "visits" ? "Visit timeline" : tab === "medical" ? "Medical history" : tab === "business" ? "Corporate & insurance" : tab}</button>)}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              {profileLoading && <div className="flex min-h-40 items-center justify-center text-sm text-slate-500"><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Loading patient history…</div>}
              {!profileLoading && profile && profileTab === "overview" && <div className="grid gap-5 md:grid-cols-2">
                <section className="rounded-xl border border-slate-200 p-4"><h3 className="mb-3 text-sm font-bold text-slate-900">Personal information</h3><dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs"><dt className="text-slate-500">Date of birth</dt><dd className="text-slate-800">{selected.dob}</dd><dt className="text-slate-500">Gender</dt><dd className="text-slate-800">{selected.gender}</dd><dt className="text-slate-500">Blood group</dt><dd className="text-slate-800">{selected.bloodGroup || "—"}</dd><dt className="text-slate-500">Phone</dt><dd className="text-slate-800">{selected.phone}</dd><dt className="text-slate-500">Email</dt><dd className="break-all text-slate-800">{selected.email || "—"}</dd><dt className="text-slate-500">City</dt><dd className="text-slate-800">{selected.city || "—"}</dd><dt className="text-slate-500">Referring doctor</dt><dd className="text-slate-800">{selected.referringDoctor || "—"}</dd></dl></section>
                <section className="rounded-xl border border-slate-200 p-4"><h3 className="mb-3 text-sm font-bold text-slate-900">Patient notes</h3><p className="whitespace-pre-wrap text-xs leading-6 text-slate-600">{profile.patient.notes || "No patient notes recorded."}</p><h3 className="mb-2 mt-5 text-sm font-bold text-slate-900">Known allergies</h3><p className="whitespace-pre-wrap text-xs leading-6 text-rose-700">{profile.patient.allergies || "No legacy allergy notes."}</p></section>
              </div>}
              {!profileLoading && profile && profileTab === "tests" && <section className="overflow-x-auto rounded-xl border border-slate-200"><table><thead><tr><th>Test / report</th><th>Collected</th><th>Status</th><th>Payment</th><th>Report</th></tr></thead><tbody>{profile.reports.length ? profile.reports.map((report, index) => <tr key={String(report.reportId || index)}><td><p className="text-xs font-semibold text-slate-800">{String(report.testName || "Test")}</p><p className="font-mono text-[10px] text-slate-400">{String(report.reportId || "")}</p></td><td className="text-xs">{String(report.collectionDate || "—")}</td><td className="text-xs capitalize">{String(report.status || "—")}</td><td className="text-xs capitalize">{String(report.paymentStatus || "—")}</td><td>{typeof report.pdfUrl === "string" && /^(https?:\/\/|\/)/.test(report.pdfUrl) ? <a href={report.pdfUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-indigo-600 hover:underline">Open PDF</a> : <span className="text-xs text-slate-400">Not attached</span>}</td></tr>) : <tr><td colSpan={5} className="py-10 text-center text-xs text-slate-400">No test reports linked to this patient.</td></tr>}</tbody></table></section>}
              {!profileLoading && profile && profileTab === "visits" && <div className="space-y-3">{profile.visits.length ? profile.visits.map((visit) => <article key={`${visit.source}-${visit.id}`} className="relative rounded-xl border border-slate-200 p-4 pl-12"><span className="absolute left-4 top-5 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"><Clock3 className="h-3.5 w-3.5" /></span><p className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-900">{visit.purpose || visit.type}</span><span className="text-xs text-slate-500">{visit.date}</span></p><p className="mt-1 text-xs capitalize text-slate-500">{visit.source} · {visit.type} · {visit.status}</p>{visit.notes && <p className="mt-2 text-xs text-slate-600">{visit.notes}</p>}</article>) : <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-xs text-slate-500">No visits found for this patient.</p>}</div>}
              {!profileLoading && profile && profileTab === "documents" && <div className="space-y-5">
                <form onSubmit={uploadPatientDocuments} className="grid gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 md:grid-cols-2">
                  <label className="text-[11px] font-semibold text-slate-600">Document category<select value={uploadCategory} onChange={(event) => setUploadCategory(event.target.value)} className="form-input mt-1.5">{documentCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
                  <label className="text-[11px] font-semibold text-slate-600">Description<input maxLength={500} value={uploadDescription} onChange={(event) => setUploadDescription(event.target.value)} className="form-input mt-1.5" placeholder="Optional context for this upload" /></label>
                  <label className="text-[11px] font-semibold text-slate-600 md:col-span-2">Files (PDF, JPG, PNG, WebP; up to 10 MB each)<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(event) => setUploadFiles(Array.from(event.target.files || []))} className="form-input mt-1.5 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold" /></label>
                  <div className="flex items-center justify-between gap-3 md:col-span-2"><span className="text-[11px] text-slate-500">{uploadFiles.length ? `${uploadFiles.length} file${uploadFiles.length === 1 ? "" : "s"} selected` : "Select up to 10 files"}</span><button type="submit" disabled={uploadingDocuments || uploadFiles.length === 0} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">{uploadingDocuments ? "Uploading…" : "Upload documents"}</button></div>
                </form>
                <div className="flex flex-col gap-2 sm:flex-row"><input type="search" value={documentSearch} onChange={(event) => setDocumentSearch(event.target.value)} placeholder="Search documents" className="form-input min-w-0 flex-1" /><select aria-label="Filter documents by category" value={documentCategory} onChange={(event) => setDocumentCategory(event.target.value)} className="form-input sm:w-64"><option value="all">All categories</option>{documentCategories.map((category) => <option key={category}>{category}</option>)}</select></div>
                {documentsLoading ? <p className="py-10 text-center text-xs text-slate-500">Loading documents…</p> : documents.length ? <div className="space-y-2">{documents.map((document) => <article key={document.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{document.name}</p><p className="mt-1 text-[11px] text-slate-500">{document.category} · {document.size >= 1024 * 1024 ? `${(document.size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(document.size / 1024)} KB`} · {new Date(document.uploadedAt).toLocaleDateString("en-IN")}</p>{document.description && <p className="mt-1 text-xs text-slate-600">{document.description}</p>}</div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => void openPatientDocument(document, false)} className="btn-outline px-3 py-2 text-xs">Preview</button><button type="button" onClick={() => void openPatientDocument(document, true)} className="btn-outline px-3 py-2 text-xs">Download</button><button type="button" onClick={() => void deletePatientDocument(document)} aria-label={`Delete ${document.name}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div></article>)}</div> : <p className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">No documents match these filters.</p>}
              </div>}
              {!profileLoading && profile && profileTab === "business" && <div className="space-y-6">
                <form onSubmit={(event) => { event.preventDefault(); void saveBusiness(); }} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold text-slate-900">Patient category and corporate details</h3><p className="mt-1 text-xs text-slate-500">Corporate billing details are stored with this patient record.</p></div><button disabled={savingBusiness} type="submit" className="btn-primary px-4 py-2 text-xs">{savingBusiness ? "Saving…" : "Save details"}</button></div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[{ key: "patientCategory", label: "Patient category", select: ["Individual", "Corporate"] }, { key: "companyName", label: "Company name" }, { key: "corporateId", label: "Corporate ID" }, { key: "employeeId", label: "Employee ID" }, { key: "department", label: "Department" }, { key: "designation", label: "Designation" }, { key: "contactPerson", label: "Corporate contact person" }, { key: "contactNumber", label: "Corporate contact number" }, { key: "paymentTerms", label: "Corporate payment terms" }, { key: "billingAddress", label: "Corporate billing address" }].map((field) => <label key={field.key} className="text-[11px] font-semibold text-slate-600">{field.label}{field.select ? <select value={businessForm[field.key] || "Individual"} onChange={(event) => setBusinessForm((current) => ({ ...current, [field.key]: event.target.value }))} className="form-input mt-1.5">{field.select.map((value) => <option key={value}>{value}</option>)}</select> : <input maxLength={500} value={businessForm[field.key] || ""} onChange={(event) => setBusinessForm((current) => ({ ...current, [field.key]: event.target.value }))} className="form-input mt-1.5" />}</label>)}
                  </div>
                </form>
                <section className="space-y-3"><div><h3 className="text-sm font-bold text-slate-900">Insurance policies</h3><p className="mt-1 text-xs text-slate-500">Keep policy coverage and current validity on file.</p></div>
                  {insuranceRecords.map((record) => <article key={record.recordId} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><p className="text-sm font-bold text-slate-900">{record.provider} · {record.policyNumber}</p><p className="mt-1 text-xs text-slate-500">{record.policyType || "Policy"} · {record.policyHolderName || "Holder not specified"} · {record.status}{record.validUntil ? ` · Valid until ${record.validUntil}` : ""}</p><p className="mt-1 text-xs text-slate-600">Coverage ₹{record.coverageAmount.toLocaleString("en-IN")} · Remaining ₹{record.remainingCoverage.toLocaleString("en-IN")}</p>{record.notes && <p className="mt-1 text-xs text-slate-500">{record.notes}</p>}</div><button type="button" disabled={savingBusiness} onClick={() => void saveBusiness(insuranceRecords.filter((entry) => entry.recordId !== record.recordId))} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label={`Remove ${record.provider} insurance policy`}><Trash2 className="h-4 w-4" /></button></article>)}
                  <form onSubmit={addInsurance} className="grid gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[{ key: "provider", label: "Insurance provider", required: true }, { key: "policyNumber", label: "Policy number", required: true }, { key: "policyHolderName", label: "Policy holder" }, { key: "policyType", label: "Policy type" }, { key: "validUntil", label: "Valid until", type: "date" }, { key: "coverageAmount", label: "Coverage amount", type: "number" }, { key: "remainingCoverage", label: "Remaining coverage", type: "number" }].map((field) => <label key={field.key} className="text-[11px] font-semibold text-slate-600">{field.label}<input required={field.required} type={field.type || "text"} min={field.type === "number" ? 0 : undefined} maxLength={150} value={insuranceForm[field.key as keyof typeof insuranceForm]} onChange={(event) => setInsuranceForm((current) => ({ ...current, [field.key]: event.target.value }))} className="form-input mt-1.5" /></label>)}
                    <label className="text-[11px] font-semibold text-slate-600">Policy status<select value={insuranceForm.status} onChange={(event) => setInsuranceForm((current) => ({ ...current, status: event.target.value }))} className="form-input mt-1.5">{["Active", "Expired", "Pending"].map((status) => <option key={status}>{status}</option>)}</select></label>
                    <label className="text-[11px] font-semibold text-slate-600 sm:col-span-2">Notes<textarea rows={2} maxLength={1000} value={insuranceForm.notes} onChange={(event) => setInsuranceForm((current) => ({ ...current, notes: event.target.value }))} className="form-input mt-1.5" /></label>
                    <div className="sm:col-span-2 lg:col-span-3"><button type="submit" disabled={savingBusiness} className="btn-outline px-4 py-2 text-xs">{savingBusiness ? "Saving…" : "Add insurance policy"}</button></div>
                  </form>
                </section>
              </div>}
              {!profileLoading && profile && (profileTab === "medical" || profileTab === "allergies") && (() => {
                const type: ClinicalType = profileTab === "allergies" ? "allergyRecords" : "medicalHistory";
                const records = profile.patient[type] || [];
                const fieldDefinitions = type === "medicalHistory" ? [["condition", "Condition", "text"], ["diagnosisDate", "Diagnosis date", "date"], ["doctor", "Doctor", "text"], ["description", "Description", "textarea"], ["treatment", "Treatment", "textarea"], ["medications", "Medications", "textarea"], ["notes", "Notes", "textarea"]] : [["name", "Allergy", "text"], ["category", "Category", "text"], ["severity", "Severity", "select"], ["reaction", "Reaction", "text"], ["diagnosisDate", "Diagnosis date", "date"], ["notes", "Notes", "textarea"]];
                return <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
                  <section className="space-y-3">{profileTab === "allergies" && profile.patient.allergies && <div className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><ShieldAlert className="h-4 w-4 shrink-0" /><span><strong>Existing allergy note:</strong> {profile.patient.allergies}</span></div>}{records.length ? records.map((record) => <article key={record.recordId} className={`rounded-xl border p-4 ${profileTab === "allergies" ? "border-rose-200 bg-rose-50/40" : "border-slate-200"}`}><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold text-slate-900">{profileTab === "medical" ? record.condition : record.name}</p><p className="mt-1 text-[11px] text-slate-500">{[record.category, record.severity, record.diagnosisDate && `Diagnosed ${record.diagnosisDate}`].filter(Boolean).join(" · ")}</p></div><div className="flex gap-1"><button type="button" title="Edit record" onClick={() => editClinicalRecord(type, record)} className="rounded-lg p-2 text-slate-500 hover:bg-white"><Pencil className="h-3.5 w-3.5" /></button><button type="button" title="Delete record" onClick={() => void removeClinical(type, record)} className="rounded-lg p-2 text-rose-500 hover:bg-white"><Trash2 className="h-3.5 w-3.5" /></button></div></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{[record.description, record.treatment && `Treatment: ${record.treatment}`, record.medications && `Medications: ${record.medications}`, record.reaction && `Reaction: ${record.reaction}`, record.doctor && `Doctor: ${record.doctor}`, record.notes].filter(Boolean).join("\n") || "No additional details."}</p></article>) : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center"><HeartPulse className="mx-auto h-6 w-6 text-slate-300" /><p className="mt-2 text-xs text-slate-500">No {profileTab === "medical" ? "medical history" : "allergies"} recorded.</p></div>}</section>
                  <form onSubmit={saveClinical} className="h-fit space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-900">{editingClinical ? "Edit record" : `Add ${profileTab === "medical" ? "medical history" : "allergy"}`}</h3>{editingClinical && <button type="button" onClick={() => { setEditingClinical(null); setClinicalForm(clinicalDefaults[type]); }} className="text-xs text-slate-500">Cancel</button>}</div>{fieldDefinitions.map(([key, label, inputType]) => <label key={key} className="block text-[11px] font-semibold text-slate-600">{label}{inputType === "textarea" ? <textarea rows={2} maxLength={1000} value={clinicalForm[key] || ""} onChange={(event) => setClinicalForm((current) => ({ ...current, [key]: event.target.value }))} className="form-input mt-1.5" /> : inputType === "select" ? <select value={clinicalForm[key] || "Mild"} onChange={(event) => setClinicalForm((current) => ({ ...current, [key]: event.target.value }))} className="form-input mt-1.5">{["Mild", "Moderate", "Severe", "Critical"].map((severity) => <option key={severity}>{severity}</option>)}</select> : <input type={inputType} maxLength={150} value={clinicalForm[key] || ""} onChange={(event) => setClinicalForm((current) => ({ ...current, [key]: event.target.value }))} className="form-input mt-1.5" />}</label>)}<button disabled={savingClinical} type="submit" className="btn-primary w-full justify-center py-2 text-xs">{savingClinical ? "Saving…" : editingClinical ? "Update record" : "Save record"}</button></form>
                </div>;
              })()}
            </div>
          </section>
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

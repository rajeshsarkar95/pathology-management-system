"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Upload, FileUp } from "lucide-react";
import { ShieldAlert } from "lucide-react";
import type { TestCatalogItem } from "@/lib/models/TestCatalog";

interface PatientOption {
  id: string;
  firstName: string;
  lastName: string;
  allergies?: string;
  allergyRecords?: Array<{ name: string; severity: string }>;
}

interface DoctorOption {
  _id: string;
  firstName: string;
  lastName: string;
  specialty: string;
}

const BRANCHES = [
  "Dehradun Main Lab",
  "Rajpur Road Center",
  "Clement Town Hub",
  "Rishikesh Diagnostics",
  "Haridwar Collection Center",
];

export default function AdminUpload() {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientOption | null>(null);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [catalogTests, setCatalogTests] = useState<TestCatalogItem[]>([]);

  const [patientId, setPatientId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [testCode, setTestCode] = useState("");
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<"pending" | "processing" | "completed">("completed");
  const [doctor, setDoctor] = useState("Dr. A. Lalwani");
  const [branch, setBranch] = useState(BRANCHES[0]);
  const [amount, setAmount] = useState("650");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Cash" | "Card" | "Corporate">("UPI");
  const [approved, setApproved] = useState(true);
  const [delivered, setDelivered] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    fetch("/api/patients?limit=100", { headers })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) setPatients(j.data);
      })
      .catch(() => {});
    fetch("/api/doctors", { headers })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) setDoctors(j.data);
      })
      .catch(() => {});
    fetch("/api/tests")
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setCatalogTests(j.data);
          if (j.data[0]) {
            setTestCode(j.data[0].code);
            setAmount(String(Math.round(j.data[0].price * (1 - (j.data[0].discount || 0) / 100))));
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId.trim() || !patientName.trim()) {
      toast.error("Patient ID and Patient Name are required");
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem("token");
      const selectedTest = catalogTests.find((test) => test.code === testCode);
      if (!selectedTest) throw new Error("Choose an active test from the catalogue first");
      const numAmount = Math.max(0, Number(amount) || 0);
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          patientId: patientId.trim(),
          patientName: patientName.trim(),
          testCode: selectedTest.code,
          testName: selectedTest.name,
          testCategory: selectedTest.category,
          collectionDate,
          status,
          doctor,
          branch,
          amount: numAmount,
          paidAmount: numAmount,
          paymentMethod,
          approved: status === "completed" && approved,
          delivered: status === "completed" && delivered,
          notes: notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to upload report");
      }
      toast.success(`Report ${json.data?.reportId ?? ""} saved to database!`);
      setPatientId("");
      setPatientName("");
      setSelectedPatient(null);
      setNotes("");
      setFileName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h1
        className="mb-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
      >
        Upload Blood Report
      </h1>

      <p className="text-slate-400 text-sm mb-6">
        Add new patient reports directly to the database
      </p>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-slate-800 text-sm">
              Patient &amp; Test Details
            </h3>

            {patients.length > 0 && (
              <div>
                <label className="form-label">Quick Select Patient (Optional)</label>
                <select
                  className="form-input"
                  value=""
                  onChange={(e) => {
                    const p = patients.find((x) => x.id === e.target.value);
                    if (p) {
                      setPatientId(p.id);
                      setPatientName(`${p.firstName} ${p.lastName}`.trim());
                      setSelectedPatient(p);
                    }
                  }}
                >
                  <option value="">Choose registered patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="form-label">Patient ID *</label>
                <input
                  value={patientId}
                  onChange={(e) => { setPatientId(e.target.value); if (e.target.value !== selectedPatient?.id) setSelectedPatient(null); }}
                  required
                  className="form-input"
                  placeholder="LP-00XXX or PAT-000001"
                />
              </div>

              <div>
                <label className="form-label">Patient Name *</label>
                <input
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                  className="form-input"
                  placeholder="Full patient name"
                />
              </div>
            </div>

            {selectedPatient && (selectedPatient.allergies || selectedPatient.allergyRecords?.length) && <div role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><ShieldAlert className="h-4 w-4 shrink-0" /><div><p className="font-bold">Patient allergy warning</p><p className="mt-1">{[selectedPatient.allergies, ...(selectedPatient.allergyRecords || []).map((allergy) => `${allergy.name} (${allergy.severity})`)].filter(Boolean).join(" · ")}</p></div></div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="form-label">Test Type</label>
                <select
                  value={testCode}
                  required
                  onChange={(e) => {
                    const selected = catalogTests.find((test) => test.code === e.target.value);
                    setTestCode(e.target.value);
                    if (selected) setAmount(String(Math.round(selected.price * (1 - (selected.discount || 0) / 100))));
                  }}
                  className="form-input"
                >
                  {catalogTests.length === 0 && <option value="">No active tests in catalogue</option>}
                  {catalogTests.map((test) => (
                    <option key={test.code} value={test.code}>{test.code} — {test.name} (₹{test.price})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Branch</label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="form-input"
                >
                  {BRANCHES.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Collection Date</label>
                <input
                  type="date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Report Status</label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "pending" | "processing" | "completed")
                  }
                  className="form-input"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="form-label">Pathologist</label>
                <select
                  value={doctor}
                  onChange={(e) => setDoctor(e.target.value)}
                  className="form-input"
                >
                  <option value="Dr. A. Lalwani">Dr. A. Lalwani (MD Path)</option>
                  <option value="Dr. S. Mehra">Dr. S. Mehra (MD Path)</option>
                  <option value="Dr. R. Kapoor">Dr. R. Kapoor (MD)</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={`Dr. ${d.firstName} ${d.lastName}`}>
                      Dr. {d.firstName} {d.lastName} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Amount (INR · catalogue price)</label>
                <input
                  type="number"
                  min={0}
                  value={amount}
                  readOnly
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Payment Mode</label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as "UPI" | "Cash" | "Card" | "Corporate")
                  }
                  className="form-input"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Corporate">Corporate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="form-input resize-none"
                rows={2}
                placeholder="Any special notes..."
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-6">
              <h3 className="font-semibold text-slate-800 text-sm mb-4">
                Attach PDF Report (Optional)
              </h3>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files[0];
                  if (f) {
                    setFileName(f.name);
                    toast.success(`Selected ${f.name}`);
                  }
                }}
                className={`block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragging
                    ? "border-blue-400 bg-blue-50"
                    : "border-slate-200 hover:border-blue-300 hover:bg-blue-50/50"
                }`}
              >
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setFileName(f.name);
                      toast.success(`Selected ${f.name}`);
                    }
                  }}
                />
                <FileUp
                  className={`w-10 h-10 mx-auto mb-3 ${
                    dragging ? "text-blue-500" : "text-slate-300"
                  }`}
                />

                <p className="font-medium text-slate-700 text-sm mb-1">
                  {fileName || "Drop PDF here or click to browse"}
                </p>

                <p className="text-slate-400 text-xs">PDF files up to 10MB</p>
              </label>
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-slate-800 text-sm mb-4">
                Workflow &amp; Dispatch
              </h3>

              <div className="space-y-2.5">
                <label className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(e) => setApproved(e.target.checked)}
                    className="rounded"
                  />
                  Mark as Pathologist Approved (when Completed)
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={delivered}
                    onChange={(e) => setDelivered(e.target.checked)}
                    className="rounded"
                  />
                  Mark as Delivered to Patient
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="btn-primary w-full py-3 text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Saving Report..." : "Save Report to Database"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

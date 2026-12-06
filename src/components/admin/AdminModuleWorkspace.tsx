"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { ADMIN_MODULES, type AdminFieldDefinition, type AdminModuleId } from "@/lib/admin-module-config";

interface ModuleRecord {
  _id: string;
  module: string;
  featureId: string;
  fields: Record<string, string | number>;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  moduleId: AdminModuleId;
  featureId: string;
  featureLabel: string;
}

const EMPTY: Record<string, string> = {};

function fieldValue(fields: Record<string, string | number>, key: string): string {
  const value = fields[key];
  return value === undefined || value === null ? "" : String(value);
}

function inputClass() {
  return "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50";
}

function FieldInput({ definition, value, onChange }: { definition: AdminFieldDefinition; value: string; onChange: (value: string) => void }) {
  const common = { id: definition.key, name: definition.key, value, required: definition.required, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(event.target.value), className: inputClass() };
  return (
    <label htmlFor={definition.key} className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{definition.label}{definition.required && <span className="ml-1 text-rose-500">*</span>}</span>
      {definition.type === "textarea" ? <textarea {...common} rows={3} maxLength={2000} /> : definition.type === "select" ? <select {...common}><option value="">Select {definition.label.toLowerCase()}</option>{definition.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select> : <input {...common} type={definition.type} min={definition.type === "number" ? definition.min : undefined} max={definition.type === "number" ? definition.max : undefined} step={definition.type === "number" ? "any" : undefined} maxLength={definition.type === "number" || definition.type === "date" ? undefined : 2000} />}
    </label>
  );
}

export default function AdminModuleWorkspace({ moduleId, featureId, featureLabel }: Props) {
  const definition = ADMIN_MODULES[moduleId];
  const [records, setRecords] = useState<ModuleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ModuleRecord | null>(null);
  const [form, setForm] = useState<Record<string, string>>(EMPTY);

  const fields = useMemo(() => Object.fromEntries(definition.fields.map((field) => [field.key, ""])), [definition]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ feature: featureId, limit: "100" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/admin/modules/${moduleId}?${params}`, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not load records");
      setRecords(json.data || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load records");
    } finally {
      setLoading(false);
    }
  }, [featureId, moduleId, search, statusFilter]);

  useEffect(() => { void loadRecords(); }, [loadRecords]);

  const startNew = () => {
    setEditing(null);
    setForm({ ...fields });
    setFormOpen(true);
  };

  const startEdit = (record: ModuleRecord) => {
    setEditing(record);
    setForm(Object.fromEntries(definition.fields.map((field) => [field.key, fieldValue(record.fields, field.key)])));
    setFormOpen(true);
  };

  const saveRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/admin/modules/${moduleId}`, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ ...(editing ? { id: editing._id } : {}), featureId, fields: form }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not save record");
      toast.success(editing ? "Record updated" : "Record created");
      setFormOpen(false);
      await loadRecords();
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Could not save record");
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (record: ModuleRecord) => {
    if (!window.confirm(`Delete this ${featureLabel.toLowerCase()} record?`)) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/admin/modules/${moduleId}?id=${encodeURIComponent(record._id)}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not delete record");
      toast.success("Record deleted");
      await loadRecords();
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete record");
    }
  };

  const primaryFields = definition.fields.filter((field) => !["notes", "status"].includes(field.key)).slice(0, 4);

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">{definition.label}</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{featureLabel}</h1><p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">{definition.description}</p></div>
        <button type="button" onClick={startNew} className="btn-primary"><Plus className="h-4 w-4" />Add record</button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative min-w-48 flex-1 sm:max-w-sm"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input aria-label={`Search ${featureLabel}`} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-300 focus:bg-white" placeholder={`Search ${featureLabel.toLowerCase()}...`} value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <div className="flex items-center gap-3"><select aria-label="Filter records by status" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{definition.fields.find((field) => field.key === "status")?.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select><span className="text-xs font-medium text-slate-500">{records.length} record{records.length === 1 ? "" : "s"}</span><button type="button" onClick={() => void loadRecords()} disabled={loading} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Refresh records"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button></div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}<button type="button" onClick={() => void loadRecords()} className="ml-3 font-semibold underline">Retry</button></div>}

      <div className="card overflow-hidden">
        {loading ? <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}</div> : records.length === 0 ? <div className="px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Plus className="h-5 w-5" /></div><h2 className="mt-4 text-sm font-semibold text-slate-900">No records yet</h2><p className="mt-1 text-sm text-slate-500">Create the first record for {featureLabel.toLowerCase()}.</p><button type="button" onClick={startNew} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Add first record</button></div> : <div className="overflow-x-auto"><table className="min-w-[760px]"><thead><tr>{primaryFields.map((field) => <th key={field.key}>{field.label}</th>)}<th>Status</th><th>Updated</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{records.map((record) => <tr key={record._id}>{primaryFields.map((field) => <td key={field.key} className="max-w-64 truncate">{fieldValue(record.fields, field.key) || "—"}</td>)}<td><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{record.status}</span></td><td>{record.updatedAt ? new Date(record.updatedAt).toLocaleDateString() : "—"}</td><td><div className="flex justify-end gap-1"><button type="button" onClick={() => startEdit(record)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50">Edit</button><button type="button" onClick={() => void deleteRecord(record)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${featureLabel} record`}><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div>}
      </div>

      {formOpen && <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}><div role="dialog" aria-modal="true" aria-labelledby="module-form-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6"><div><h2 id="module-form-title" className="text-base font-bold text-slate-900">{editing ? "Update" : "Create"} {featureLabel.toLowerCase()} record</h2><p className="mt-0.5 text-xs text-slate-500">Record is stored in the laboratory workspace.</p></div><button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close form"><X className="h-5 w-5" /></button></div><form onSubmit={saveRecord} className="space-y-5 p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-2">{definition.fields.map((field) => <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}><FieldInput definition={field} value={form[field.key] || ""} onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))} /></div>)}</div><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setFormOpen(false)} className="btn-outline">Cancel</button><button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : editing ? "Save changes" : "Create record"}</button></div></form></div></div>}
    </section>
  );
}

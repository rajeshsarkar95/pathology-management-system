"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import type { TestCatalogItem, TestReferenceRange } from "@/lib/models/TestCatalog";

type TestForm = Omit<TestCatalogItem, "_id" | "createdAt" | "updatedAt">;
const EMPTY: TestForm = {
  code: "", name: "", category: "", subcategory: "", description: "", sampleType: "",
  sampleContainer: "", sampleVolume: "", collectionInstructions: "", preparationInstructions: "",
  price: 0, discount: 0, durationMinutes: 0, referenceRanges: [], criticalLow: undefined,
  criticalHigh: undefined, isPackage: false, methodology: "", department: "", status: "active", packageTestCodes: [],
};

const input = "form-input w-full";
const label = "form-label block mb-1";

export default function AdminTests() {
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TestCatalogItem | null>(null);
  const [form, setForm] = useState<TestForm>(EMPTY);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTests = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({ status: "all" });
      if (search.trim()) params.set("search", search.trim());
      const response = await fetch(`/api/tests?${params}`, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not load tests");
      setTests(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tests");
    } finally { setLoading(false); }
  }, [search]);

  useEffect(() => { loadTests(); }, [loadTests]);

  const startNew = () => { setEditing(null); setForm(EMPTY); setError(""); setNotice(""); };
  const startEdit = (test: TestCatalogItem) => {
    setEditing(test); setForm({ ...EMPTY, ...test, referenceRanges: test.referenceRanges ?? [] }); setError(""); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(editing?._id ? `/api/tests/${editing._id}` : "/api/tests", {
        method: editing?._id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(form),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not save test");
      startNew(); setNotice(editing ? "Test updated." : "Test created."); await loadTests();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save test"); }
    finally { setSaving(false); }
  };

  const archive = async (test: TestCatalogItem) => {
    if (!test._id || !window.confirm(`Archive ${test.name}? Existing reports will remain unchanged.`)) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/tests/${test._id}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || "Could not archive test");
      setNotice(`${test.name} archived.`); await loadTests();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not archive test"); }
  };

  const textField = (key: keyof TestForm, title: string, type = "text", required = false) => (
    <div key={key}><label className={label}>{title}</label><input className={input} type={type} required={required} value={String(form[key] ?? "")} onChange={(e) => setForm((current) => ({ ...current, [key]: type === "number" ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value } as TestForm))} /></div>
  );

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Test Catalogue</h1><p className="mt-1 text-sm text-slate-500">Manage test specifications, pricing, reference ranges, and packages.</p></div><button type="button" onClick={startNew} className="btn-primary inline-flex items-center gap-2"><Plus className="h-4 w-4" />New test</button></header>
    {(error || notice) && <div role="status" className={`rounded-lg p-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{error || notice}</div>}

    <form onSubmit={save} className="card space-y-5 p-5">
      <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-800">{editing ? `Edit ${editing.name}` : "Test details"}</h2>{editing && <button type="button" onClick={startNew} aria-label="Cancel edit"><X className="h-5 w-5" /></button>}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {textField("code", "Test code", "text", true)}{textField("name", "Test name", "text", true)}{textField("category", "Category", "text", true)}{textField("subcategory", "Subcategory")}
        {textField("sampleType", "Sample type")}{textField("sampleContainer", "Sample container")}{textField("sampleVolume", "Sample volume")}{textField("department", "Department")}
        {textField("price", "Price (INR)", "number", true)}{textField("discount", "Discount (%)", "number")}{textField("durationMinutes", "Duration (minutes)", "number")}{textField("methodology", "Methodology")}
        {textField("criticalLow", "Critical low (fallback)", "number")}{textField("criticalHigh", "Critical high (fallback)", "number")}
        <div><label className={label}>Status</label><select className={input} value={form.status} onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as TestForm["status"] }))}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
        <label className="flex items-center gap-2 pt-6 text-sm text-slate-700"><input type="checkbox" checked={form.isPackage} onChange={(e) => setForm((current) => ({ ...current, isPackage: e.target.checked }))} />This is a test package</label>
        <div className="sm:col-span-2"><label className={label}>Package test codes (comma separated)</label><input className={input} value={form.packageTestCodes.join(", ")} onChange={(e) => setForm((current) => ({ ...current, packageTestCodes: e.target.value.split(",").map((code) => code.trim().toUpperCase()).filter(Boolean) }))} placeholder="CBC, TSH, LFT" /></div>
        <div className="sm:col-span-2"><label className={label}>Description</label><textarea className={input} rows={2} value={form.description} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} /></div>
        <div className="sm:col-span-2"><label className={label}>Collection instructions</label><textarea className={input} rows={2} value={form.collectionInstructions} onChange={(e) => setForm((current) => ({ ...current, collectionInstructions: e.target.value }))} /></div>
        <div className="sm:col-span-2"><label className={label}>Preparation instructions</label><textarea className={input} rows={2} value={form.preparationInstructions} onChange={(e) => setForm((current) => ({ ...current, preparationInstructions: e.target.value }))} /></div>
      </div>
      <section className="space-y-3"><div className="flex items-center justify-between"><div><h3 className="font-medium text-slate-800">Reference and critical ranges</h3><p className="text-xs text-slate-500">Ranges apply to matching report parameters and patient demographics. Parameter critical limits override the test-wide fallback.</p></div><button type="button" onClick={() => setForm((current) => ({ ...current, referenceRanges: [...(current.referenceRanges ?? []), { parameterName: "", gender: "all" }] }))} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm"><Plus className="h-4 w-4" />Add range</button></div>
        {(form.referenceRanges ?? []).map((range, index) => <div key={`${index}-${range.parameterName}`} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2 xl:grid-cols-11">
          <div><label className={label}>Parameter</label><input required className={input} value={range.parameterName} onChange={(e) => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).map((item, i) => i === index ? { ...item, parameterName: e.target.value } : item) }))} /></div>
          <div><label className={label}>Gender</label><select className={input} value={range.gender} onChange={(e) => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).map((item, i) => i === index ? { ...item, gender: e.target.value as TestReferenceRange["gender"] } : item) }))}><option value="all">All</option><option value="female">Female</option><option value="male">Male</option></select></div>
          {(["minAge", "maxAge", "low", "high", "criticalLow", "criticalHigh"] as const).map((key) => <div key={key}><label className={label}>{key === "minAge" ? "Min age" : key === "maxAge" ? "Max age" : key === "criticalLow" ? "Critical low" : key === "criticalHigh" ? "Critical high" : key === "low" ? "Low" : "High"}</label><input className={input} type="number" value={range[key] ?? ""} onChange={(e) => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).map((item, i) => i === index ? { ...item, [key]: e.target.value === "" ? undefined : Number(e.target.value) } : item) }))} /></div>)}
          <div><label className={label}>Unit</label><input className={input} value={range.unit ?? ""} onChange={(e) => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).map((item, i) => i === index ? { ...item, unit: e.target.value } : item) }))} /></div>
          <div><label className={label}>Display text</label><input className={input} value={range.text ?? ""} onChange={(e) => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).map((item, i) => i === index ? { ...item, text: e.target.value } : item) }))} /></div>
          <button type="button" onClick={() => setForm((current) => ({ ...current, referenceRanges: (current.referenceRanges ?? []).filter((_, i) => i !== index) }))} className="self-end rounded-lg border p-2 text-red-600" aria-label="Remove reference range"><Trash2 className="h-4 w-4" /></button>
        </div>)}
      </section>
      <button disabled={saving} className="btn-primary disabled:opacity-50">{saving ? "Saving…" : editing ? "Save changes" : "Create test"}</button>
    </form>

    <section className="card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><h2 className="font-semibold text-slate-800">Tests ({tests.length})</h2><div className="flex gap-2"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" /><input className="form-input pl-8" placeholder="Search tests" value={search} onChange={(e) => setSearch(e.target.value)} /></div><button type="button" onClick={loadTests} className="rounded-lg border px-3" aria-label="Refresh tests"><RefreshCw className="h-4 w-4" /></button></div></div>
      <div className="overflow-x-auto"><table><thead><tr><th>Code</th><th>Name</th><th>Category</th><th>Price</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead><tbody>{loading ? <tr><td colSpan={7} className="py-8 text-center text-slate-400">Loading catalogue…</td></tr> : tests.length === 0 ? <tr><td colSpan={7} className="py-8 text-center text-slate-400">No tests yet. Add one above.</td></tr> : tests.map((test) => <tr key={test._id}><td className="font-mono text-xs">{test.code}</td><td className="font-medium">{test.name}</td><td>{test.category}{test.subcategory ? ` / ${test.subcategory}` : ""}</td><td>₹{test.price}{test.discount ? <span className="ml-1 text-xs text-emerald-700">−{test.discount}%</span> : null}</td><td>{test.durationMinutes} min</td><td><span className={test.status === "active" ? "badge badge-completed" : "badge badge-pending"}>{test.status}</span></td><td><div className="flex gap-2"><button type="button" onClick={() => startEdit(test)} className="rounded border p-2" aria-label={`Edit ${test.name}`}><Pencil className="h-4 w-4" /></button>{test.status === "active" && <button type="button" onClick={() => archive(test)} className="rounded border p-2 text-red-600" aria-label={`Archive ${test.name}`}><Trash2 className="h-4 w-4" /></button>}</div></td></tr>)}</tbody></table></div>
    </section>
  </div>;
}

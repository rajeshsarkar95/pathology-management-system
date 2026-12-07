"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Activity } from "lucide-react";
import PatientDashboardWorkspace, { PATIENT_DASHBOARD_PAGES } from "@/components/admin/PatientDashboardWorkspace";

export default function PatientDashboardPage() {
  const router = useRouter();
  const params = useParams<{ section: string }>();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("/api/auth/me", { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        const result = await response.json();
        if (!response.ok || !result?.success || !result?.data?.user) {
          if (active) router.replace("/login");
          return;
        }
        localStorage.setItem("user", JSON.stringify(result.data.user));
        if (result.data.user.role !== "admin") {
          if (active) router.replace("/dashboard");
          return;
        }
        if (active) { setAuthorized(true); setChecking(false); }
      } catch {
        if (active) router.replace("/login");
      }
    }
    void verify();
    return () => { active = false; };
  }, [router]);

  if (checking || !authorized) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><div className="flex flex-col items-center gap-3"><span className="flex h-10 w-10 animate-pulse items-center justify-center rounded-xl bg-indigo-600"><Activity className="h-5 w-5 text-white" /></span><p className="text-sm font-medium text-slate-600">Loading patient dashboard…</p></div></div>;
  const validSection = PATIENT_DASHBOARD_PAGES.some((page) => page.slug === params.section);
  if (!validSection) return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><h1 className="text-lg font-bold text-slate-900">Dashboard page not found</h1><button type="button" onClick={() => router.push("/patients-dashboard/overview")} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Open overview</button></div></main>;
  return <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-screen-2xl"><div className="mb-5 flex justify-end"><button type="button" onClick={() => router.push("/admin")} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Back to admin workspace</button></div><PatientDashboardWorkspace section={params.section} /></div></main>;
}

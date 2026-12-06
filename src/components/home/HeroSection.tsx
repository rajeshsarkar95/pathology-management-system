import Link from "next/link";
import { Activity, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

const highlights = ["Digital reports", "Home collection", "Pathologist review"];

const rows = [
  { label: "Hemoglobin", value: "14.2", unit: "g/dL", tone: "text-emerald-600", width: "72%" },
  { label: "WBC count", value: "11.8", unit: "K/µL", tone: "text-red-600", width: "86%" },
  { label: "Platelets", value: "2.3", unit: "lakh", tone: "text-emerald-600", width: "58%" },
];

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-slate-50 pt-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.12),_transparent_55%)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-6 sm:px-6 md:pb-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            NABL accredited diagnostic lab
          </div>
          <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem]">
            Blood reports, delivered with the calm of a modern product.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">
            Book a test, track home collection, and open validated results from one patient portal.
            Built for clinics that still want the report to feel personal.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white no-underline shadow-lg shadow-indigo-900/15 transition-all hover:-translate-y-px hover:bg-indigo-700"
            >
              Open the portal
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/#booking"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 no-underline shadow-sm transition-all hover:-translate-y-px hover:border-indigo-200 hover:bg-indigo-50"
            >
              Book a test
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            {highlights.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="absolute -left-6 top-10 hidden rounded-2xl border border-white/70 bg-white/90 px-3 py-2 text-xs shadow-lg shadow-slate-900/5 backdrop-blur sm:block">
            <p className="font-semibold text-slate-800">Sample ready</p>
            <p className="text-slate-500">Thyroid profile · preview</p>
          </div>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-2 shadow-[0_32px_90px_-48px_rgba(49,46,129,0.42)] sm:p-3">
            <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="ml-2 text-[11px] text-slate-400">portal.lalpathology / reports</span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Activity className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Complete blood count</p>
                    <p className="text-xs text-slate-400">Sample patient · interface preview</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  Completed
                </span>
              </div>
              <div className="mt-5 space-y-3">
                {rows.map((row) => (
                  <div key={row.label} className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-500">{row.label}</span>
                      <span className={`text-sm font-semibold ${row.tone}`}>
                        {row.value} <span className="text-[11px] font-medium text-slate-400">{row.unit}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-slate-800" style={{ width: row.width }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400">Reviewed before release</p>
                <Link href="/login" className="text-xs font-semibold text-blue-700 no-underline hover:underline">
                  View in portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

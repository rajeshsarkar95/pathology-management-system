"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { TestCatalogItem } from "@/lib/models/TestCatalog";
import SectionHeader from "./SectionHeader";

export default function TestsSection() {
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  useEffect(() => {
    fetch("/api/tests").then((response) => response.json()).then((json) => {
      if (json?.success && Array.isArray(json.data)) setTests(json.data.slice(0, 6));
    }).catch(() => {});
  }, []);

  return <section className="bg-white py-20" id="tests">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHeader align="left" eyebrow="Test menu" title="Tests and packages" description="Browse the active catalogue and current prices." />
        <Link href="/tests" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-800 no-underline hover:bg-slate-50">View all tests<ArrowRight className="h-4 w-4" /></Link>
      </div>
      {tests.length === 0 ? <p className="mt-8 text-sm text-slate-500">The test menu is being updated.</p> : <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tests.map((test) => <Link key={test.code} href="/#booking" className="rounded-2xl border border-slate-200 bg-white p-5 no-underline transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="flex items-start justify-between gap-3"><h3 className="text-sm font-semibold text-slate-900">{test.name}</h3><span className="whitespace-nowrap text-sm font-semibold text-slate-900">₹{Math.round(test.price * (1 - (test.discount || 0) / 100))}</span></div>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{test.description || `${test.category}${test.subcategory ? ` · ${test.subcategory}` : ""}`}</p>
          <p className="mt-4 text-xs font-medium text-blue-700">{test.code}{test.isPackage ? " · Package" : ""}</p>
        </Link>)}
      </div>}
    </div>
  </section>;
}

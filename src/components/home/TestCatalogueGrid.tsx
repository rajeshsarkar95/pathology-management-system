"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { TestCatalogItem } from "@/lib/models/TestCatalog";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default function TestCatalogueGrid() {
  const [tests, setTests] = useState<TestCatalogItem[]>([]);
  useEffect(() => {
    fetch("/api/tests").then((response) => response.json()).then((json) => {
      if (json?.success && Array.isArray(json.data)) setTests(json.data);
    }).catch(() => {});
  }, []);

  if (tests.length === 0) return <p className="py-12 text-center text-sm text-slate-500">The test menu is being updated. Please check back soon.</p>;

  return <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {tests.map((test) => {
      const discounted = Math.round(test.price * (1 - (test.discount || 0) / 100));
      return <Link key={test.code} href="/#booking" className="block overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 no-underline transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3"><span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">{test.code}</span>{test.isPackage && <span className="text-xs font-medium text-violet-700">Package</span>}</div>
        <h2 className="mb-1 text-sm font-semibold text-slate-800">{test.name}</h2>
        <p className="mb-3 text-xs text-slate-500">{test.category}{test.subcategory ? ` · ${test.subcategory}` : ""}</p>
        <p className="mb-4 min-h-10 text-xs leading-relaxed text-slate-500">{test.description || "Diagnostic laboratory test"}</p>
        {(test.preparationInstructions || test.sampleType) && <p className="mb-4 text-xs text-slate-500">{test.sampleType && `Sample: ${test.sampleType}`}{test.preparationInstructions && ` · ${test.preparationInstructions}`}</p>}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-xs text-slate-500">{test.durationMinutes ? `${test.durationMinutes} min` : "Test"}</span><span className="font-bold text-blue-700">{money.format(discounted)}{test.discount ? <span className="ml-1 text-xs font-normal text-slate-400 line-through">{money.format(test.price)}</span> : null}</span></div>
      </Link>;
    })}
  </div>;
}

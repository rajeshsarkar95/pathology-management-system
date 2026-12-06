"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeader from "./SectionHeader";

const tests = [
  { name: "Complete blood count", desc: "Hemoglobin, WBC, platelets, and RBC indices.", count: "18 parameters", price: "₹299" },
  { name: "Thyroid profile", desc: "TSH, T3, and T4 for thyroid function.", count: "6 parameters", price: "₹599" },
  { name: "Liver function test", desc: "ALT, AST, bilirubin, and albumin.", count: "12 parameters", price: "₹499" },
  { name: "Kidney function test", desc: "Creatinine, BUN, uric acid, and eGFR.", count: "10 parameters", price: "₹449" },
  { name: "Diabetes test panel", desc: "HbA1c, fasting glucose, and related markers.", count: "8 parameters", price: "₹399" },
  { name: "Vitamin test panel", desc: "Vitamin D, B12, folate, and ferritin.", count: "5 parameters", price: "₹699" },
];

export default function TestsSection() {
  return (
    <section className="bg-white py-20" id="tests">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader
            align="left"
            eyebrow="Test menu"
            title="Published panels, same prices"
            description="A short list from the existing catalogue. The full menu still lives on the tests page."
          />
          <Link
            href="/tests"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-800 no-underline hover:bg-slate-50"
          >
            View all tests
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tests.map((test) => (
            <Link
              key={test.name}
              href="/signup"
              className="group rounded-2xl border border-slate-200 bg-white p-5 no-underline transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">{test.name}</h3>
                <span className="text-sm font-semibold text-slate-900">{test.price}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{test.desc}</p>
              <p className="mt-4 text-xs font-medium text-blue-700">{test.count}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

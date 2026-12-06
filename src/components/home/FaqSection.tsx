"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import SectionHeader from "./SectionHeader";

const faqs = [
  {
    q: "How do I see a report?",
    a: "Create an account or sign in. Reports open in the patient portal after the lab releases them.",
  },
  {
    q: "Can I book a home collection?",
    a: "Yes. Use the booking form on this page and choose home collection, the Dehradun lab, or the Rishikesh lab.",
  },
  {
    q: "What can I use to sign in?",
    a: "The login form accepts the same identifier as before: mobile number, email, or patient ID, plus your password.",
  },
  {
    q: "Where are the test prices?",
    a: "Prices on this page come from the existing test catalogue. The full list is on the Tests page.",
  },
  {
    q: "Is there a separate admin login?",
    a: "The login page still includes Continue as Admin, and admin accounts are sent to the admin area after a normal sign-in.",
  },
];

export default function FaqSection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="bg-[#f6f7f9] py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeader eyebrow="FAQ" title="Questions patients ask first" />
        <div className="mt-10 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {faqs.map((item, index) => {
            const expanded = open === index;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? -1 : index)}
                >
                  <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
                </button>
                {expanded ? <p className="px-5 pb-4 text-sm leading-relaxed text-slate-500">{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

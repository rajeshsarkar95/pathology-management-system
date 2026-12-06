import { Check } from "lucide-react";
import SectionHeader from "./SectionHeader";

const benefits = [
  "Book a lab visit or home collection from the same form",
  "Sign in with email, phone, or patient ID — same as today",
  "Browse the existing test menu and published prices",
  "Reach contact, tests, login, and signup from every page",
];

export default function BenefitsSection() {
  return (
    <section className="bg-white py-20" id="benefits">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <SectionHeader
          align="left"
          eyebrow="Why it helps"
          title="A quieter front door for a working lab"
          description="Patients should understand the next step in a few seconds: book, sign in, or read a report."
        />
        <ul className="space-y-3">
          {benefits.map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-700"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                <Check className="h-3 w-3" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

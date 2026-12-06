import Link from "next/link";
import { Check } from "lucide-react";
import SectionHeader from "./SectionHeader";

const plans = [
  {
    name: "CBC",
    price: "299",
    detail: "18 parameters",
    points: ["Haemoglobin and counts", "Routine baseline panel", "Listed on the test menu"],
    featured: false,
  },
  {
    name: "Diabetes panel",
    price: "399",
    detail: "8 parameters",
    points: ["Fasting glucose", "HbA1c included", "Same price as the catalogue"],
    featured: true,
  },
  {
    name: "Full body checkup",
    price: "1,499",
    detail: "80 parameters",
    points: ["CBC, LFT, KFT, thyroid", "Lipid and vitamin coverage", "Largest published package"],
    featured: false,
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="bg-[#f6f7f9] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Pricing"
          title="Packages already on the test menu"
          description="These are catalogue prices from the tests page, not new subscription plans."
        />
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`flex flex-col rounded-3xl border p-6 ${
                plan.featured
                  ? "border-slate-900 bg-slate-950 text-white shadow-xl"
                  : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              <p className={`text-sm font-medium ${plan.featured ? "text-slate-300" : "text-slate-500"}`}>
                {plan.detail}
              </p>
              <h3 className="mt-2 text-xl font-semibold">{plan.name}</h3>
              <p className="mt-4 text-4xl font-semibold tracking-tight">
                ₹{plan.price}
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {plan.points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-4 w-4 ${plan.featured ? "text-blue-300" : "text-blue-600"}`} />
                    <span className={plan.featured ? "text-slate-200" : "text-slate-600"}>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/#booking"
                className={`mt-8 inline-flex justify-center rounded-xl px-4 py-2.5 text-sm font-semibold no-underline ${
                  plan.featured
                    ? "bg-white text-slate-950 hover:bg-slate-100"
                    : "bg-slate-950 text-white hover:bg-slate-800"
                }`}
              >
                Book this test
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

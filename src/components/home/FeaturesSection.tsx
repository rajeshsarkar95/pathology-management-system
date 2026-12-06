import { Home, LineChart, Lock, MessageCircle, Smartphone, Stethoscope } from "lucide-react";
import SectionHeader from "./SectionHeader";

const features = [
  {
    icon: Smartphone,
    title: "Digital reports",
    desc: "Patients open results in the portal as soon as the lab releases them.",
  },
  {
    icon: Lock,
    title: "Signed-in access",
    desc: "Reports sit behind the existing login, so patients use their own account.",
  },
  {
    icon: Home,
    title: "Home collection",
    desc: "Book a visit from the landing page. The same appointment form is still here.",
  },
  {
    icon: LineChart,
    title: "Result history",
    desc: "The portal is set up so patients can return to earlier reports over time.",
  },
  {
    icon: Stethoscope,
    title: "Pathologist review",
    desc: "Release stays with the lab team before a report is marked complete.",
  },
  {
    icon: MessageCircle,
    title: "Clear next step",
    desc: "Patients can book, sign in, or contact the lab without hunting through menus.",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="bg-[#f6f7f9] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Features"
          title="Everything a patient needs after the sample is drawn"
          description="The portal keeps booking, reports, and account access in one place — without changing how the lab already works."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <article
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-900/15 transition-all group-hover:-translate-y-0.5 group-hover:bg-indigo-700">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

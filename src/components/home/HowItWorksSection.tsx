import SectionHeader from "./SectionHeader";

const steps = [
  { step: "01", title: "Book", body: "Choose a test, a date, and home collection or a lab visit." },
  { step: "02", title: "Collect", body: "The lab takes the sample at home or at the centre." },
  { step: "03", title: "Review", body: "Results stay with the lab until they are ready to release." },
  { step: "04", title: "Open", body: "The patient signs in and reads the report in the portal." },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-[#f6f7f9] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader eyebrow="How it works" title="Four steps from booking to the report" />
        <ol className="mt-12 grid gap-4 md:grid-cols-4">
          {steps.map((item) => (
            <li key={item.step} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold tracking-[0.16em] text-blue-600">{item.step}</p>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

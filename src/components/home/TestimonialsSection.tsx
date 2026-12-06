import SectionHeader from "./SectionHeader";

const placeholders = [
  {
    quote: "Placeholder review. This card is sample layout copy, not a real patient testimonial.",
    name: "Sample patient A",
    role: "Placeholder",
  },
  {
    quote: "Placeholder review. Replace this text when you have permission to publish a real story.",
    name: "Sample patient B",
    role: "Placeholder",
  },
  {
    quote: "Placeholder review. Do not treat the name or role on this card as a customer.",
    name: "Sample clinician",
    role: "Placeholder",
  },
];

export default function TestimonialsSection() {
  return (
    <section className="bg-white py-20" id="stories">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Stories"
          title="Space for patient stories"
          description="These cards are placeholders. They are not reviews from real patients or doctors."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {placeholders.map((item) => (
            <figure key={item.name} className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6">
              <figcaption className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Sample · not a real review
              </figcaption>
              <blockquote className="mt-4 text-sm leading-relaxed text-slate-600">“{item.quote}”</blockquote>
              <p className="mt-6 text-sm font-semibold text-slate-900">{item.name}</p>
              <p className="text-xs text-slate-400">{item.role}</p>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

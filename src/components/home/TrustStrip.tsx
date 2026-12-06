const partners = ["North Clinic", "River Care", "Metro Health", "Apex Labs", "Hill Medical", "City Hospital"];

export default function TrustStrip() {
  return (
    <section className="border-y border-slate-200 bg-white py-8" aria-label="Placeholder partner logos">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          Placeholder partners — logos not live clients
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {partners.map((name) => (
            <div
              key={name}
              className="flex h-12 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-400"
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

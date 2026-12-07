const stats = [
  { value: "50K+", label: "Patients served" },
  { value: "200+", label: "Tests on the menu" },
  { value: "24 hr", label: "Typical report window" },
  { value: "1992", label: "Lab established" },
];

export default function StatsSection() {
  return (
    <section className="bg-white py-16" id="stats">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-800 to-indigo-950 px-6 py-10 text-white shadow-xl shadow-indigo-950/10 sm:px-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-2xl sm:text-3xl" style={{ fontFamily: "var(--font-dm-serif), serif" }}>
              Numbers from the current site copy
            </h2>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Placeholder metrics. These match marketing lines already on the site and are not a live dashboard.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-semibold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

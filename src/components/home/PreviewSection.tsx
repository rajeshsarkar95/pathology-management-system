import { Calendar, FileText, FlaskConical } from "lucide-react";
import SectionHeader from "./SectionHeader";

const panels = [
  {
    icon: FileText,
    title: "Reports",
    rows: ["CBC · Completed", "Thyroid · Processing", "Lipid · Pending"],
  },
  {
    icon: Calendar,
    title: "Appointments",
    rows: ["Home · 8:30 AM", "Lab · 10:00 AM", "Home · 2:00 PM"],
  },
  {
    icon: FlaskConical,
    title: "Test menu",
    rows: ["CBC · ₹299", "Thyroid · ₹599", "Full body · ₹1,499"],
  },
];

export default function PreviewSection() {
  return (
    <section className="bg-white py-20" id="preview">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Interface preview"
          title="A portal that looks as careful as the report"
          description="These panels are layout previews. They use the same test names and prices already published on the site."
        />
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {panels.map(({ icon: Icon, title, rows }) => (
            <div key={title} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
                <Icon className="h-4 w-4 text-slate-700" />
                <p className="text-sm font-semibold text-slate-800">{title}</p>
              </div>
              <ul className="space-y-2 p-4">
                {rows.map((row) => (
                  <li key={row} className="rounded-xl bg-white px-3 py-3 text-sm text-slate-600 shadow-sm">
                    {row}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

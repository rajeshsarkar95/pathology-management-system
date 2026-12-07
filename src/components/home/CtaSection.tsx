import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function CtaSection() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 px-6 py-14 text-center text-white shadow-xl shadow-indigo-900/15 sm:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Start today</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl sm:text-4xl" style={{ fontFamily: "var(--font-dm-serif), serif" }}>
            Book the test, then read the report in the same product.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            New patients can register. Returning patients can sign in with the account they already have.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 no-underline hover:bg-slate-100"
            >
              Create an account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white no-underline hover:bg-white/10"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

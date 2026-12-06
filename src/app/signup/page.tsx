import type { Metadata } from "next";
import SignupForm from "./SignupForm";
import { Activity } from "lucide-react";

export const metadata: Metadata = {
  title: "Register — LAL Pathology",
  description: "Create your LAL Pathology patient account.",
};

export default function SignupPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-center p-12 text-white lg:flex" style={{
        background: "linear-gradient(155deg, #312e81 0%, #4f46e5 55%, #818cf8 100%)"
      }}>
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg shadow-indigo-950/10">
          <Activity className="w-7 h-7 text-white" />
        </div>
        <h2 className="mb-3 text-3xl font-semibold tracking-tight">
          Join 50,000+ patients who trust LAL Pathology
        </h2>
        <p className="text-white/70 text-sm leading-relaxed mb-8">
          Secure, fast, and NABL-certified. Your health data stays private, always.
        </p>
        <div className="rounded-2xl border border-white/15 bg-white/10 p-5 shadow-lg shadow-indigo-950/10 backdrop-blur-sm">
          <p className="text-white/60 text-xs mb-3 uppercase tracking-wider font-medium">What you get</p>
          {["Instant digital report access","24-hr report delivery","Trend tracking over time","Share with doctors securely"].map(f => (
            <div key={f} className="flex items-center gap-2 mb-2 text-sm text-white/80">
              <span className="text-emerald-400">✓</span> {f}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8 md:px-12">
        <div className="w-full max-w-lg">
          <h1 className="mb-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Create Account
          </h1>
          <p className="text-slate-400 text-sm mb-6">Get access to your reports instantly</p>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-8"><SignupForm /></div>
        </div>
      </div>
    </div>
  );
}

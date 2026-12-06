import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Bell, Download, Lock } from "lucide-react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Login — LAL Pathology Patient Portal",
  description: "Sign in to access your blood test reports securely.",
};

const points = [
  { icon: Lock, text: "Reports stay behind your account" },
  { icon: Bell, text: "Come back when a result is released" },
  { icon: Download, text: "Open the portal from any signed-in device" },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-indigo-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(129,140,248,0.36),_transparent_46%)]" />
        <div className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full border border-white/10" />
        <Link href="/" className="relative z-10 inline-flex items-center gap-2.5 no-underline">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-lg shadow-indigo-950/20">
            <Activity className="h-5 w-5" />
          </span>
          <span className="font-semibold">LAL Pathology</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">Patient portal</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight" style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}>
            Your reports, in a quieter place.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Sign in to the same account you already use. Nothing about how login works has changed.
          </p>
          <ul className="mt-8 space-y-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
              <Icon className="h-4 w-4 text-indigo-200" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-xs text-slate-500">NABL accredited · ISO 15189:2022</p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 no-underline lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Activity className="h-4 w-4" />
            </span>
            <span className="font-semibold text-slate-900">LAL Pathology</span>
          </Link>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-slate-500">Sign in with your email, mobile number, or patient ID.</p>
          <div className="mt-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
            <LoginForm />
          </div>
        </div>
      </section>
    </div>
  );
}

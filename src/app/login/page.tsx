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
    <div className="min-h-screen bg-[#f6f7f9] lg:grid lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-slate-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.35),_transparent_42%)]" />
        <Link href="/" className="relative z-10 inline-flex items-center gap-2.5 no-underline">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-950">
            <Activity className="h-5 w-5" />
          </span>
          <span className="font-semibold">LAL Pathology</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Patient portal</p>
          <h1 className="mt-4 text-4xl leading-tight" style={{ fontFamily: "DM Serif Display, serif" }}>
            Your reports, in a quieter place.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Sign in to the same account you already use. Nothing about how login works has changed.
          </p>
          <ul className="mt-8 space-y-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                <Icon className="h-4 w-4 text-blue-300" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-xs text-slate-500">NABL accredited · ISO 15189:2022</p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 no-underline lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white">
              <Activity className="h-4 w-4" />
            </span>
            <span className="font-semibold text-slate-900">LAL Pathology</span>
          </Link>
          <h2 className="text-3xl text-slate-950" style={{ fontFamily: "DM Serif Display, serif" }}>
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-slate-500">Sign in with your email, mobile number, or patient ID.</p>
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <LoginForm />
          </div>
        </div>
      </section>
    </div>
  );
}

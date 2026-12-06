"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";

interface LoginData {
  identifier: string;
  password: string;
}

export default function LoginForm() {
  const router = useRouter();
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<LoginData>();

  const onSubmit = async (data: LoginData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const { token, user } = json.data;
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        document.cookie = remember
          ? `token=${token};path=/; max-age=86400`
          : `token=${token};path=/`;
        const redirectTo = user.role === "admin" ? "/admin" : "/dashboard";
        toast.success("Login successful!");
        setTimeout(() => {
          router.replace(redirectTo);
        }, 500);
      } else {
        toast.error(json.message || "Invalid credentials");
      }
    } catch (err) {
      console.log(err);
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <label className="form-label" htmlFor="identifier">Email, mobile, or patient ID</label>
        <input
          id="identifier"
          autoComplete="username"
          aria-invalid={errors.identifier ? true : undefined}
          aria-describedby={errors.identifier ? "identifier-error" : undefined}
          {...register("identifier", { required: "Enter your email, mobile number, or patient ID" })}
          className={`form-input ${errors.identifier ? "border-red-300 focus:border-red-400 focus:ring-red-50" : ""}`}
          placeholder="you@email.com or +91 98765 43210"
        />
        {errors.identifier && (
          <p id="identifier-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.identifier.message}
          </p>
        )}
      </div>

      <div>
        <label className="form-label" htmlFor="password">Password</label>
        <div className="relative">
          <input
            id="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password", { required: "Password is required" })}
            type={showPwd ? "text" : "password"}
            className={`form-input pr-11 ${errors.password ? "border-red-300 focus:border-red-400 focus:ring-red-50" : ""}`}
            placeholder="Enter your password"
          />
          <button
            type="button"
            onClick={() => setShowPwd((value) => !value)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
            aria-label={showPwd ? "Hide password" : "Show password"}
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && (
          <p id="password-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Remember me
        </label>
        <button
          type="button"
          className="text-xs font-medium text-blue-700 hover:underline"
          onClick={() => toast("Password reset is not available yet. Contact the lab if you are locked out.")}
        >
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-900/15 transition-all hover:-translate-y-px hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-center text-sm text-slate-500">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-slate-900 no-underline hover:underline">
          Create an account
        </Link>
      </p>

      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-slate-400">or</span>
        </div>
      </div>

      <Link
        href="/admin"
        className="flex w-full items-center justify-center rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50"
      >
        Continue as admin
      </Link>
    </form>
  );
}

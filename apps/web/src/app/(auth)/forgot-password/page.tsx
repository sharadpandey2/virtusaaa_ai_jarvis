"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowLeft, KeyRound, Landmark, Mail } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("Enter a valid corporate email address");
      return;
    }
    setSubmitting(true);
    try {
      await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/login`,
      });
      setSent(true);
      toast.success("Password reset request sent", {
        description: "Check your inbox for the reset link.",
      });
    } catch {
      toast.error("Cannot reach the server", {
        description: "Check that the API server is running on port 3000.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-pink-50 text-slate-900">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-sky-300/45 blur-[140px]" />
        <div className="absolute top-[320px] -right-40 h-[420px] w-[420px] rounded-full bg-pink-300/45 blur-[120px]" />
        <div className="absolute bottom-[-160px] -left-40 h-[420px] w-[420px] rounded-full bg-sky-200/50 blur-[120px]" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
        <Link
          href={"/login" as Route}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-sky-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to role login
        </Link>

        <div className="rounded-2xl border border-white/80 bg-white/80 p-6 text-slate-900 shadow-2xl shadow-sky-200/60 backdrop-blur-xl sm:p-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-lg shadow-sky-200">
              <Landmark className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-900">VIRTUS AI</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
                Cash &amp; Liquidity
              </p>
            </div>
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            Forgot{" "}
            <span className="bg-gradient-to-r from-sky-500 via-blue-400 to-pink-500 bg-clip-text text-transparent">
              Password
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your corporate email. We will send a link to reset your password.
          </p>

          {sent ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
              If an account exists for <span className="font-medium">{email}</span>, a reset link
              is on its way. Check your inbox and spam folder.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium text-slate-700">
                  Corporate Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="analyst@treasury.corp"
                    className="h-10 w-full rounded-lg border border-sky-100 bg-white/80 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-300 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 text-sm font-medium text-white shadow-md shadow-pink-200/60 transition hover:from-sky-400 hover:to-pink-400 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {submitting ? "Sending request..." : "Send Reset Link"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

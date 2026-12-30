"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { getStoredLanguage, writeStoredWorkspace } from "@/lib/auth-store";
import { sendFirebasePasswordReset } from "@/lib/firebase-sync";
import type { Language } from "@/lib/i18n";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

export default function ForgotPasswordPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLanguage(getStoredLanguage());
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    setSubmitting(true);
    const result = await sendFirebasePasswordReset(email);
    setSubmitting(false);
    if (result.ok) {
      setSentMessage(result.message);
    } else {
      setError(result.message);
    }
  };

  const isSi = language === "si";

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title={isSi ? "මුරපදය නැවත සකසන්න" : "Reset your password"}
      subtitle={
        isSi
          ? "ඔබේ ලියාපදිංචි විද්‍යුත් තැපෑලට මුරපදය නැවත සැකසීමේ සබැඳියක් එවන්නෙමු."
          : "Enter your registered email address and we'll send you a secure password reset link."
      }
    >
      <div className="premium-surface rounded-3xl p-6 space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {sentMessage ? (
          <div className="text-center space-y-4 py-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {isSi ? "සබැඳිය යවන ලදී" : "Reset Email Sent"}
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {sentMessage}
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800 transition"
            >
              {isSi ? "පිවිසුම් පිටුවට යන්න" : "Back to Sign In"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendReset} className="space-y-4">
            <div className="space-y-1.5 text-xs font-semibold text-slate-700">
              <label htmlFor="reset-email">
                {isSi ? "විද්‍යුත් තැපෑල" : "Registered Email Address"}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-[11px] text-slate-600">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                A secure password reset link will be emailed via Firebase
                Authentication. For phone-only accounts, contact SealMate support.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Sending reset link…"
                : isSi
                  ? "සබැඳිය යවන්න"
                  : "Send Reset Link"}
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-xs text-slate-600">
              <Link href="/login" className="font-bold text-teal-700 hover:underline">
                {isSi ? "පිවිසුම් පිටුවට ආපසු යන්න" : "Back to Sign In"}
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthLayoutShell>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  getStoredAccounts,
  getStoredLanguage,
  writeStoredWorkspace,
} from "@/lib/auth-store";
import type { Language } from "@/lib/i18n";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

type ResetStep = "email" | "otp" | "new_password" | "done";

export default function ForgotPasswordPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLanguage(getStoredLanguage());
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const accounts = getStoredAccounts();
    const match = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!match) {
      setError(
        language === "si"
          ? "මෙම විද්‍යුත් තැපෑලෙන් ලියාපදිංචි ගිණුමක් හමු නොවීය."
          : "No registered account found with that email. Try kasun@buildlink.lk or register a new account."
      );
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setStep("otp");
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otpInput.trim() !== generatedOtp) {
      setError(
        language === "si"
          ? "ඇතුළත් කළ කේතය වැරදියි. නැවත පරීක්ෂා කරන්න."
          : "Verification code does not match. Please check the 6-digit code."
      );
      return;
    }
    setStep("new_password");
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const accounts = getStoredAccounts();
    const normalized = email.trim().toLowerCase();
    const updated = accounts.map((a) =>
      a.email.toLowerCase() === normalized ? { ...a, password: newPassword } : a
    );
    writeStoredWorkspace({ accounts: updated, language });
    setStep("done");
  };

  const isSi = language === "si";

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title={isSi ? "මුරපදය නැවත සකසන්න" : "Reset your password"}
      subtitle={
        isSi
          ? "ඔබේ විද්‍යුත් තැපෑල තහවුරු කර නව මුරපදයක් සකසන්න."
          : "Verify your registered email with a 6-digit code and choose a new password."
      }
    >
      <div className="premium-surface rounded-3xl p-6 space-y-5">
        {/* Progress Indicator */}
        {step !== "done" && (
          <div className="flex items-center gap-2 text-[11px] font-bold">
            {(
              [
                ["email", "1. Email"],
                ["otp", "2. Verify Code"],
                ["new_password", "3. New Password"],
              ] as const
            ).map(([s, label]) => (
              <span
                key={s}
                className={
                  step === s
                    ? "rounded-full bg-teal-700 px-3 py-1 text-white"
                    : "rounded-full bg-slate-100 px-3 py-1 text-slate-500"
                }
              >
                {label}
              </span>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-bold text-slate-700">
              {isSi ? "ලියාපදිංචි විද්‍යුත් තැපෑල" : "Registered Email Address"}
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    isSi
                      ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය ඇතුළත් කරන්න"
                      : "Enter email or phone number"
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
            >
              {isSi ? "තහවුරු කිරීමේ කේතය යවන්න" : "Send Verification Code"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" />
                <span>Demo verification code sent to {email}:</span>
              </div>
              <code className="font-mono text-sm font-extrabold tracking-widest text-teal-800">
                {generatedOtp}
              </code>
            </div>

            <label className="block space-y-1.5 text-xs font-bold text-slate-700">
              {isSi ? "අංක 6 කේතය ඇතුළත් කරන්න" : "Enter 6-Digit Verification Code"}
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder={isSi ? "ඉලක්කම් 6 කේතය" : "Enter 6-digit code"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
            >
              {isSi ? "කේතය තහවුරු කරන්න" : "Verify Code"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {step === "new_password" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-bold text-slate-700">
              {isSi ? "නව මුරපදය" : "New Password"}
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </label>
            <label className="block space-y-1.5 text-xs font-bold text-slate-700">
              {isSi ? "නව මුරපදය තහවුරු කරන්න" : "Confirm New Password"}
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
            >
              {isSi ? "මුරපදය යාවත්කාලීන කරන්න" : "Save New Password"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {isSi ? "මුරපදය සාර්ථකව යාවත්කාලීන විය!" : "Password updated!"}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {isSi
                  ? "ඔබට දැන් ඔබේ නව මුරපදය සමඟ පිවිසිය හැක."
                  : "You can now sign in to BuildLink using your new password."}
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
            >
              {isSi ? "පිවිසුම් පිටුව වෙත" : "Continue to Sign In"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {step !== "done" && (
          <p className="text-center text-xs text-slate-500 pt-1 border-t border-slate-100">
            <Link href="/login" className="font-bold text-teal-700 hover:underline">
              {isSi ? "← පිවිසුම් පිටුව වෙත ආපසු යන්න" : "← Back to Sign In"}
            </Link>
          </p>
        )}
      </div>
    </AuthLayoutShell>
  );
}

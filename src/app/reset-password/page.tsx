"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { getStoredLanguage, writeStoredWorkspace } from "@/lib/auth-store";
import {
  confirmFirebasePasswordReset,
  verifyFirebasePasswordResetCode,
} from "@/lib/firebase-sync";
import type { Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode") ?? "";
  const isPreview = searchParams.get("preview") === "1";

  const [language, setLanguage] = useState<Language>("en");
  const [verifying, setVerifying] = useState(Boolean(oobCode) && !isPreview);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(
    isPreview ? "user@sealmate.lk" : null
  );
  const [invalidReason, setInvalidReason] = useState<string | null>(
    oobCode || isPreview
      ? null
      : "Missing or expired password reset link. Please request a fresh link."
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    setLanguage(getStoredLanguage());
  }, []);

  useEffect(() => {
    if (!oobCode) return;
    let cancelled = false;
    (async () => {
      setVerifying(true);
      const res = await verifyFirebasePasswordResetCode(oobCode);
      if (cancelled) return;
      setVerifying(false);
      if (res.ok && res.email) {
        setVerifiedEmail(res.email);
        setInvalidReason(null);
      } else {
        setInvalidReason(
          res.message ?? "This reset link is invalid or has expired."
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [oobCode]);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  // Live password strength calculation
  const hasMinLen = newPassword.length >= 6;
  const hasMixed = /[a-zA-Z]/.test(newPassword) && /\d/.test(newPassword);
  const hasStrongLen = newPassword.length >= 10;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  const strengthScore =
    (hasMinLen ? 1 : 0) + (hasMixed ? 1 : 0) + (hasStrongLen ? 1 : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!hasMinLen) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    if (isPreview) {
      window.setTimeout(() => {
        setSubmitting(false);
        setCompleted(true);
      }, 450);
      return;
    }
    const res = await confirmFirebasePasswordReset(oobCode, newPassword);
    setSubmitting(false);
    if (res.ok) {
      setCompleted(true);
    } else {
      setError(res.message);
    }
  };

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title="Set a New Password"
      subtitle="Choose a strong new password to protect your SealMate account."
    >
      <div className="premium-surface rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl shadow-slate-900/5 border border-slate-200/80">
        {verifying ? (
          <div className="py-10 text-center space-y-3">
            <Loader2 className="h-7 w-7 animate-spin text-[#0c2d5c] mx-auto" />
            <p className="text-xs font-bold text-slate-600">
              Verifying your secure reset link…
            </p>
          </div>
        ) : completed ? (
          <div className="py-4 text-center space-y-4 animate-page-in">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Password Updated!
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Your SealMate password for <strong>{verifiedEmail}</strong> has
                been updated securely.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0c2d5c] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#092246] transition"
            >
              Sign In With New Password
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : invalidReason ? (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Reset Link Expired or Invalid
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {invalidReason}
              </p>
            </div>
            <Link
              href="/forgot-password"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800 transition"
            >
              Request a New Reset Link
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {verifiedEmail && (
              <div className="flex items-center gap-2 rounded-xl border border-teal-100 bg-teal-50/70 px-3 py-2 text-xs text-teal-900">
                <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" />
                <span>
                  Resetting password for <strong>{verifiedEmail}</strong>
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5 text-xs font-semibold text-slate-700">
              <label htmlFor="new-password">New Password</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-10 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Live Strength Meter */}
            {newPassword.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all duration-300",
                        strengthScore <= 1 && "w-1/3 bg-rose-500",
                        strengthScore === 2 && "w-2/3 bg-amber-500",
                        strengthScore >= 3 && "w-full bg-emerald-600"
                      )}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600">
                    {strengthScore <= 1
                      ? "Weak"
                      : strengthScore === 2
                        ? "Good"
                        : "Strong"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      hasMinLen ? "text-emerald-700 font-semibold" : "text-slate-400"
                    )}
                  >
                    <Check className="h-3 w-3" /> 6+ characters
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      hasMixed ? "text-emerald-700 font-semibold" : "text-slate-400"
                    )}
                  >
                    <Check className="h-3 w-3" /> Letters &amp; numbers
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-xs font-semibold text-slate-700">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
              {confirmPassword.length > 0 && (
                <p
                  className={cn(
                    "text-[11px] font-semibold",
                    passwordsMatch ? "text-emerald-700" : "text-rose-600"
                  )}
                >
                  {passwordsMatch ? "✓ Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c2d5c] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#092246] disabled:opacity-65 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  Updating password…
                </>
              ) : (
                <>
                  Save New Password
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </AuthLayoutShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f0f2f5]">
          <Loader2 className="h-6 w-6 animate-spin text-[#0c2d5c]" />
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}

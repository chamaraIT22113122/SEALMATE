"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  getStoredLanguage,
  isPhoneIdentifier,
  writeStoredWorkspace,
} from "@/lib/auth-store";
import { sendFirebasePasswordReset } from "@/lib/firebase-sync";
import type { Language } from "@/lib/i18n";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

type RecoveryMethod = "email" | "phone";

export default function ForgotPasswordPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [method, setMethod] = useState<RecoveryMethod>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLanguage(getStoredLanguage());
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  const triggerEmailReset = async (targetEmail: string) => {
    setError(null);
    setSubmitting(true);
    const result = await sendFirebasePasswordReset(targetEmail);
    setSubmitting(false);
    if (result.ok) {
      setSentEmail(targetEmail.trim().toLowerCase());
      setSentMessage(result.message);
      setResendCooldown(60);
    } else {
      setError(result.message);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    await triggerEmailReset(email);
  };

  const isSi = language === "si";
  const isTa = language === "ta";
  const currentStep = sentEmail ? 2 : 1;

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title={
        isSi
          ? "මුරපදය නැවත සකසන්න"
          : isTa
            ? "கடவுச்சொல்லை மீட்டமைக்கவும்"
            : "Account Recovery & Password Reset"
      }
      subtitle={
        isSi
          ? "ඔබේ SealMate ගිණුමට නැවත පිවිසීමට ආරක්ෂිත සබැඳියක් ලබාගන්න."
          : isTa
            ? "உங்கள் SealMate கணக்கிற்கான பாதுகாப்பான மீட்பு இணைப்பைப் பெறுங்கள்."
            : "Recover access to your SealMate account in seconds with encrypted Firebase verification."
      }
    >
      <div className="premium-surface rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl shadow-slate-900/5 border border-slate-200/80">
        {/* Visual 3-Step Recovery Progress */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: isSi ? "හඳුනාගන්න" : "Identify" },
            { num: 2, label: isSi ? "සබැඳිය" : "Check Inbox" },
            { num: 3, label: isSi ? "නව මුරපදය" : "New Password" },
          ].map((s) => {
            const done = currentStep > s.num;
            const active = currentStep === s.num;
            return (
              <div
                key={s.num}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold border transition",
                  done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : active
                      ? "border-[#0c2d5c]/30 bg-[#0c2d5c]/5 text-[#0c2d5c]"
                      : "border-slate-100 bg-slate-50 text-slate-400"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold",
                    done
                      ? "bg-emerald-600 text-white"
                      : active
                        ? "bg-[#0c2d5c] text-amber-400"
                        : "bg-slate-200 text-slate-500"
                  )}
                >
                  {done ? "✓" : s.num}
                </span>
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Method Switcher (Email vs Phone Account) */}
        {!sentEmail && (
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMethod("email");
                setError(null);
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer",
                method === "email"
                  ? "bg-white text-[#0c2d5c] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              Email Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod("phone");
                setError(null);
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer",
                method === "phone"
                  ? "bg-white text-[#0c2d5c] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              <Phone className="h-3.5 w-3.5" />
              Phone Account
            </button>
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

        {sentEmail ? (
          /* Step 2: Sent Confirmation Card */
          <div className="space-y-4 py-2 text-center animate-page-in">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-inner">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {isSi ? "මුරපද සබැඳිය යවන ලදී!" : "Reset Link Sent!"}
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {sentMessage}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-left text-[11px] text-slate-600 space-y-1.5">
              <p className="font-bold text-slate-800">Next steps:</p>
              <p>1. Open the email from <strong>SealMate / Firebase Auth</strong> (check Spam/Promotions if not in Inbox).</p>
              <p>2. Click the secure password reset link to choose your new password.</p>
              <p>3. Return here and sign in with your new password.</p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0c2d5c] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#092246] transition"
              >
                Back to Sign In
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                disabled={resendCooldown > 0 || submitting}
                onClick={() => void triggerEmailReset(sentEmail)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-55 cursor-pointer"
              >
                {resendCooldown > 0 ? (
                  <>
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Resend in {resendCooldown}s
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 text-teal-700" />
                    Resend Email
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSentEmail(null);
                setSentMessage(null);
                setError(null);
              }}
              className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
            >
              Try a different email address
            </button>
          </div>
        ) : method === "email" ? (
          /* Email Recovery Form */
          <form onSubmit={handleSendReset} className="space-y-4">
            <div className="space-y-1.5 text-xs font-semibold text-slate-700">
              <label htmlFor="reset-email">
                {isSi ? "ලියාපදිංචි විද්‍යුත් තැපෑල" : "Registered Email Address"}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-teal-100 bg-teal-50/60 p-3 text-[11px] text-slate-700">
              <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                Protected by <strong>Firebase Authentication</strong>. We&apos;ll email a
                one-time encrypted link that lets you set a brand-new password securely.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c2d5c] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#092246] disabled:opacity-65 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  Sending secure reset link…
                </>
              ) : (
                <>
                  {isSi ? "මුරපද සබැඳිය යවන්න" : "Send Reset Link"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* Phone-Only Account Recovery Panel */
          <div className="space-y-4">
            <div className="space-y-1.5 text-xs font-semibold text-slate-700">
              <label htmlFor="reset-phone">
                Registered Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5">
              <p className="font-extrabold">Phone-Only Account Recovery</p>
              <p className="text-[11px] leading-relaxed text-amber-900">
                To keep SealMate 100% free with zero SMS fees, phone-only accounts are
                verified manually by our Admin team via WhatsApp in minutes.
              </p>
            </div>

            <a
              href={buildWhatsAppUrl(
                "+94777535755",
                `Hi SealMate Support, I need help resetting the password for my phone-registered account: ${phone.trim() || "(my phone number)"}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm transition",
                isPhoneIdentifier(phone)
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-emerald-600/90 hover:bg-emerald-700"
              )}
            >
              <MessageCircle className="h-4 w-4" />
              Request Reset via WhatsApp Support
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#0c2d5c]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isSi ? "පිවිසුම් පිටුවට" : "Back to Sign In"}
          </Link>
          <Link
            href="/register"
            className="font-bold text-teal-700 hover:underline"
          >
            {isSi ? "නව ගිණුමක් සාදන්න" : "Create account"}
          </Link>
        </div>
      </div>
    </AuthLayoutShell>
  );
}

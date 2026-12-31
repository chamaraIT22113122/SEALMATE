"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Calculator,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { UserAccount } from "@/types/buildlink";
import type { Language } from "@/lib/i18n";
import { findAccountByIdentifier } from "@/lib/auth-store";
import { loginWithFirebaseIdentifier } from "@/lib/firebase-sync";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";

interface AuthGateViewProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  accounts: UserAccount[];
  onSignIn: (account: UserAccount) => void;
  onOpenRegister: () => void;
}

export function AuthGateView({
  language,
  onChangeLanguage,
  accounts,
  onSignIn,
  onOpenRegister,
}: AuthGateViewProps) {
  const isSi = language === "si";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingInId, setSigningInId] = useState<string | null>(null);
  const signInTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (signInTimerRef.current !== null) {
        window.clearTimeout(signInTimerRef.current);
      }
    };
  }, []);

  const triggerSignIn = (account: UserAccount, sourceId: string) => {
    if (signInTimerRef.current !== null) {
      window.clearTimeout(signInTimerRef.current);
    }
    setSigningInId(sourceId);
    signInTimerRef.current = window.setTimeout(() => {
      onSignIn(account);
      setSigningInId(null);
      signInTimerRef.current = null;
    }, 320);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const candidate = findAccountByIdentifier(accounts, email);
    let match = candidate && candidate.password === password ? candidate : undefined;
    if (!match) {
      setSigningInId("form");
      const cloudAccount = await loginWithFirebaseIdentifier(email, password);
      setSigningInId(null);
      if (cloudAccount) {
        match = cloudAccount;
      }
    }
    if (!match) {
      setError(
        isSi
          ? "විද්‍යුත් තැපෑල, දුරකථන අංකය හෝ මුරපදය වැරදියි. නැවත උත්සාහ කරන්න."
          : "The email address, phone number, or password you entered isn't connected to an account. Please try again."
      );
      return;
    }
    if (match.status === "suspended") {
      setError(
        isSi
          ? "මෙම ගිණුම පරිපාලක විසින් අත්හිටුවා ඇත. කරුණාකර SealMate සහාය අමතන්න."
          : "This account has been suspended by a SealMate administrator. Please contact support."
      );
      return;
    }
    triggerSignIn(match, "form");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f0f2f5]">
      {/* Main Two-Column Facebook-Style Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-5 sm:py-10 lg:py-16">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center animate-page-in">
          {/* Left Column: Brand + Desktop Trust Highlights */}
          <div className="lg:col-span-7 space-y-3 lg:space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-3 sm:gap-4 justify-center lg:justify-start">
              <BrandLogo
                size="xl"
                animated
                className="h-12 w-12 sm:h-16 sm:w-16 lg:h-20 lg:w-20 shadow-lg shadow-slate-900/10 ring-2 ring-amber-400/50"
              />
              <div className="text-left">
                <span className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#0c2d5c] block leading-none">
                  SEAL<span className="text-amber-500">MATE</span>
                </span>
                <span className="text-[10px] sm:text-xs font-bold tracking-[0.16em] uppercase text-slate-500 block mt-1">
                  Connect • Hire • Build Better
                </span>
              </div>
            </div>

            <p className="hidden lg:block text-2xl font-medium text-slate-800 leading-snug max-w-xl">
              {isSi
                ? "ශ්‍රී ලංකාවේ CIDA බලපත්‍රලත් ජල ආරක්ෂණ විශේෂඥයින් සමඟ සම්බන්ධ වී රුපියල් මිල ගණන් සහ ද්‍රව්‍ය සසඳන්න."
                : "Connect with CIDA-verified waterproofing specialists, compare LKR material costs, and manage project quotes across Sri Lanka."}
            </p>

            {/* Desktop Trust & Platform Highlights (shown below login card on mobile) */}
            <div className="hidden lg:grid grid-cols-3 gap-3 pt-2 max-w-xl text-left">
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-2xs">
                <ShieldCheck className="h-5 w-5 text-[#0c2d5c] mb-2" />
                <p className="text-xs font-extrabold text-slate-900">
                  {isSi ? "CIDA බලපත්‍රලත්" : "CIDA-Verified Pros"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isSi
                    ? "ලිඛිත වගකීම් සහ ජල පරීක්ෂණ"
                    : "Flood-tested work & written warranties"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-2xs">
                <MapPin className="h-5 w-5 text-amber-500 mb-2" />
                <p className="text-xs font-extrabold text-slate-900">
                  {isSi ? "දිස්ත්‍රික්ක 25 පුරා" : "All 25 Districts"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isSi
                    ? "ඔබේ නගරයේම සේවා ආයතන"
                    : "Find specialists in your city"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 shadow-2xs">
                <Calculator className="h-5 w-5 text-teal-700 mb-2" />
                <p className="text-xs font-extrabold text-slate-900">
                  {isSi ? "ස්මාර්ට් LKR මිල" : "Smart LKR Quotes"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isSi
                    ? "ද්‍රව්‍ය හා කම්කරු වියදම් සසඳන්න"
                    : "Compare waterproofing materials & costs"}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Facebook-Style Login Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.08),0_8px_28px_rgba(15,23,42,0.06)] border border-slate-200/70">
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="gate-email" className="sr-only">
                    {isSi
                      ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය"
                      : "Email address or phone number"}
                  </label>
                  <input
                    id="gate-email"
                    type="text"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      isSi
                        ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය"
                        : "Email address or phone number"
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="gate-password" className="sr-only">
                    {isSi ? "මුරපදය" : "Password"}
                  </label>
                  <input
                    id="gate-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSi ? "මුරපදය" : "Password"}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-4 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={signingInId !== null}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c2d5c] py-3 text-base font-bold text-white shadow-xs transition hover:bg-[#092246] disabled:opacity-75 cursor-pointer"
                >
                  {signingInId === "form" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                      {isSi ? "පිවිසෙමින්..." : "Logging in…"}
                    </>
                  ) : isSi ? (
                    "පිවිසෙන්න"
                  ) : (
                    "Log in"
                  )}
                </button>

                <div className="text-center pt-1">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    {isSi ? "මුරපදය අමතකද?" : "Forgotten password?"}
                  </Link>
                </div>

                <div className="my-4 border-t border-slate-200" />

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
                  >
                    {isSi ? "නව ගිණුමක් සාදන්න" : "Create new account"}
                  </button>
                </div>
              </form>
            </div>

            <p className="mt-4 text-center text-xs text-slate-600">
              <Link
                href="/register"
                className="font-bold text-slate-900 hover:underline"
              >
                {isSi ? "ආයතන ගිණුමක් ලියාපදිංචි කරන්න" : "Create a Company Page"}
              </Link>{" "}
              {isSi
                ? "ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක 25 පුරා ජල ආරක්ෂණ ව්‍යාපෘති ලබා ගැනීමට."
                : "for your waterproofing business or contractor team."}
            </p>

            {/* Compact Mobile Trust Highlights (below Login Card so Login is zero-scroll) */}
            <div className="lg:hidden mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2.5 shadow-2xs">
                <ShieldCheck className="h-4 w-4 text-[#0c2d5c] mx-auto mb-1" />
                <p className="text-[11px] font-extrabold text-slate-900 leading-tight">
                  {isSi ? "CIDA බලපත්‍රලත්" : "CIDA Pros"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2.5 shadow-2xs">
                <MapPin className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                <p className="text-[11px] font-extrabold text-slate-900 leading-tight">
                  {isSi ? "දිස්ත්‍රික්ක 25" : "25 Districts"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2.5 shadow-2xs">
                <Calculator className="h-4 w-4 text-teal-700 mx-auto mb-1" />
                <p className="text-[11px] font-extrabold text-slate-900 leading-tight">
                  {isSi ? "LKR මිල" : "LKR Quotes"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Facebook-Style Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-5 px-4">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={cn(
                "cursor-pointer hover:underline",
                language === "en" && "font-bold text-slate-800"
              )}
            >
              English (UK)
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => onChangeLanguage("si")}
              className={cn(
                "cursor-pointer hover:underline",
                language === "si" && "font-bold text-slate-800"
              )}
            >
              සිංහල
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => onChangeLanguage("ta")}
              className={cn(
                "cursor-pointer hover:underline",
                language === "ta" && "font-bold text-slate-800"
              )}
            >
              தமிழ்
            </button>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:underline">
              {isSi ? "පිවිසෙන්න" : "Log In"}
            </Link>
            <Link href="/register" className="hover:underline">
              {isSi ? "ලියාපදිංචි වන්න" : "Sign Up"}
            </Link>
            <Link href="/forgot-password" className="hover:underline">
              {isSi ? "මුරපද උදව්" : "Help"}
            </Link>
            <span className="text-slate-400">SealMate © 2026</span>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] font-medium text-slate-400">
          Developed by Eflash
        </p>
      </footer>
    </div>
  );
}

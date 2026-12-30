"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
} from "lucide-react";
import { INITIAL_ACCOUNTS, roleBadgeClasses, roleLabel } from "@/data/accounts";
import {
  findAccountByIdentifier,
  getStoredAccounts,
  getStoredLanguage,
  writeStoredWorkspace,
} from "@/lib/auth-store";
import { loginWithFirebaseIdentifier } from "@/lib/firebase-sync";
import type { Language } from "@/lib/i18n";
import type { UserAccount } from "@/types/buildlink";
import { cn } from "@/lib/utils";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

export default function LoginPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en");
  const [accounts, setAccounts] = useState<UserAccount[]>(INITIAL_ACCOUNTS);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLanguage(getStoredLanguage());
    setAccounts(getStoredAccounts());
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  const completeSignIn = (account: UserAccount) => {
    const nextAccounts = accounts.some((a) => a.id === account.id)
      ? accounts
      : [...accounts, account];
    writeStoredWorkspace({
      activeAccountId: account.id,
      accounts: nextAccounts,
      language,
    });
    router.push("/");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const candidate = findAccountByIdentifier(accounts, email);
    let match = candidate && candidate.password === password ? candidate : undefined;
    if (!match) {
      const cloudAccount = await loginWithFirebaseIdentifier(email, password);
      if (cloudAccount) match = cloudAccount;
    }
    if (!match) {
      setError(
        language === "si"
          ? "විද්‍යුත් තැපෑල, දුරකථන අංකය හෝ මුරපදය වැරදියි. නැවත උත්සාහ කරන්න."
          : "Invalid email, phone number, or password. Please check your credentials and try again."
      );
      return;
    }
    if (match.status === "suspended") {
      setError(
        language === "si"
          ? "මෙම ගිණුම පරිපාලක විසින් අත්හිටුවා ඇත."
          : "This account has been suspended by a SealMate administrator."
      );
      return;
    }
    completeSignIn(match);
  };

  const isSi = language === "si";

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title={isSi ? "ඔබේ ගිණුමට පිවිසෙන්න" : "Welcome back"}
      subtitle={
        isSi
          ? "ජල ආරක්ෂණ සේවා, මිල ගණන් සහ සෘජු පණිවිඩ වෙත පිවිසෙන්න."
          : "Sign in to discover verified waterproofing pros, compare products, and manage quotes."
      }
    >
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          className="premium-surface rounded-3xl p-6 space-y-4"
        >
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5 text-xs font-bold text-slate-700">
            <label htmlFor="login-email" className="block">
              {isSi
                ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය"
                : "Email Address or Phone Number"}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-email"
                type="text"
                required
                autoComplete="username"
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
          </div>

          <div className="space-y-1.5 text-xs font-bold text-slate-700">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password">
                {isSi ? "මුරපදය" : "Password"}
              </label>
              <Link
                href="/forgot-password"
                className="font-semibold text-teal-700 hover:underline"
              >
                {isSi ? "මුරපදය අමතකද?" : "Forgot password?"}
              </Link>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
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

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            {isSi ? "මෙම උපාංගයේ පිවිස සිටින්න" : "Keep me signed in on this device"}
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
          >
            {isSi ? "පිවිසෙන්න" : "Sign In"}
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-xs text-slate-600 pt-1">
            {isSi ? "තවම ගිණුමක් නැද්ද?" : "New to SealMate?"}{" "}
            <Link
              href="/register"
              className="font-bold text-teal-700 hover:underline"
            >
              {isSi ? "නව ගිණුමක් සාදන්න" : "Create an account"}
            </Link>
          </p>
        </form>
      </div>
    </AuthLayoutShell>
  );
}

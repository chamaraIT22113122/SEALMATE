"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Calculator,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";

interface AuthLayoutShellProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayoutShell({
  language,
  onChangeLanguage,
  title,
  subtitle,
  children,
}: AuthLayoutShellProps) {
  const isSi = language === "si";

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-10 text-white flex-col justify-between">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <BrandLogo
              size="lg"
              className="ring-2 ring-amber-400/60 shadow-lg shadow-black/25 group-hover:scale-105"
            />
            <div>
              <span className="text-xl font-extrabold tracking-tight block leading-none">
                SEAL<span className="text-amber-400">MATE</span>
              </span>
              <span className="text-[11px] font-semibold text-teal-300">
                {isSi ? "ජල ආරක්ෂණ ජාලය • ශ්‍රී ලංකාව" : "Connect • Hire • Build Better"}
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 my-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold text-teal-200">
            <BadgeCheck className="h-4 w-4 text-teal-300" />
            {isSi
              ? "දිස්ත්‍රික්ක 25 පුරා විශ්වාසනීය සේවා"
              : "Discover the Best Services & Products"}
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight leading-tight">
            {isSi
              ? "ශ්‍රී ලංකාවේ හොඳම ජල ආරක්ෂණ විශේෂඥයින් සහ නිෂ්පාදන එකම තැනකින්."
              : "Sri Lanka's social community for verified waterproofing pros & materials."}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            {isSi
              ? "සැබෑ ව්‍යාපෘති ඡායාරූප බලන්න, දිස්ත්‍රික්කය හා නගරය අනුව ආයතන සොයන්න, Economy/Standard/Premium නිෂ්පාදන සසඳා රුපියල් මිල ගණන් ලබාගන්න."
              : "Browse real before-and-after waterproofing showcases, filter CIDA-verified specialists by district and city, compare membrane specs, and chat directly."}
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: isSi
                  ? "CIDA බලපත්‍රලත් ආයතන"
                  : "CIDA-Verified Specialists",
                desc: isSi
                  ? "පැය 48 ජල පරීක්ෂණ සහ ලිඛිත වගකීම් සහිතව"
                  : "48h ponding flood tests & written warranties",
              },
              {
                icon: MapPin,
                title: isSi
                  ? "දිස්ත්‍රික්ක 25 සහ සියලුම නගර"
                  : "All 25 Sri Lanka Districts",
                desc: isSi
                  ? "ඔබේ ප්‍රදේශයේම සේවා ආයතන පහසුවෙන් සොයන්න"
                  : "Filter verified pros in your exact city or district",
              },
              {
                icon: Calculator,
                title: isSi
                  ? "ස්මාර්ට් ද්‍රව්‍ය ගණක යන්ත්‍රය"
                  : "Smart LKR Material Calculator",
                desc: isSi
                  ? "වර්ග අඩි ප්‍රමාණයට අවශ්‍ය ද්‍රව්‍ය හා වියදම එසැණින්"
                  : "Calculate exact membrane quantities & LKR costs",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © 2026 SealMate Sri Lanka • Connect • Hire • Build Better
        </p>
      </aside>

      {/* Right Auth Form Column */}
      <main className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        {/* Top Utility Row */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isSi ? "මුල් පිටුවට" : "Back to Home"}
          </Link>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={cn(
                "rounded-full px-2.5 py-1 transition cursor-pointer",
                language === "en"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("si")}
              className={cn(
                "rounded-full px-2.5 py-1 transition cursor-pointer",
                language === "si"
                  ? "bg-teal-700 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              සිං
            </button>
          </div>
        </div>

        {/* Center Card */}
        <div className="mx-auto w-full max-w-md my-8 animate-page-in">
          <div className="flex items-center gap-3 mb-5 lg:hidden">
            <BrandLogo size="md" className="ring-2 ring-amber-400/50" />
            <div>
              <span className="text-lg font-black tracking-tight text-[#0c2d5c] block leading-none">
                SEAL<span className="text-amber-500">MATE</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Connect • Hire • Build Better
              </span>
            </div>
          </div>
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </div>

        <div className="text-center text-xs text-slate-400 space-y-0.5">
          <div>SealMate • Connect • Hire • Build Better</div>
          <div className="text-[10px] text-slate-400/90">Developed by Eflash</div>
        </div>
      </main>
    </div>
  );
}

"use client";

import { cn } from "@/lib/utils";

interface BrandSplashLoaderProps {
  label?: string;
  subtitle?: string;
  fullscreen?: boolean;
  className?: string;
}

export function BrandSplashLoader({
  label = "Loading SealMate",
  subtitle = "Connect • Hire • Build Better",
  fullscreen = true,
  className,
}: BrandSplashLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center px-6 text-center",
        fullscreen
          ? "min-h-screen w-full bg-[#f0f2f5]"
          : "min-h-[320px] w-full rounded-3xl bg-white/80 border border-slate-200/70",
        className
      )}
    >
      {/* Logo with dual-tone navy & gold orbit spinner */}
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Soft pulsing glow */}
        <div
          aria-hidden="true"
          className="absolute inset-1 rounded-full bg-amber-400/20 blur-xl animate-pulse"
        />
        {/* Outer spinning orbit ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 112 112"
          className="absolute inset-0 h-full w-full animate-brand-orbit"
        >
          <circle
            cx="56"
            cy="56"
            r="51"
            fill="none"
            stroke="rgba(12, 45, 92, 0.12)"
            strokeWidth="3.5"
          />
          <circle
            cx="56"
            cy="56"
            r="51"
            fill="none"
            stroke="#f5b800"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="85 240"
          />
          <circle
            cx="56"
            cy="56"
            r="51"
            fill="none"
            stroke="#0c2d5c"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="55 270"
            strokeDashoffset="-140"
          />
        </svg>

        {/* Circular SealMate Logo */}
        <div className="relative h-22 w-22 rounded-full bg-white shadow-md ring-2 ring-white overflow-hidden animate-brand-float">
          <img
            src="/images/logos/sealmate-logo.png"
            alt="SealMate"
            className="h-full w-full object-contain"
            draggable={false}
          />
        </div>
      </div>

      {/* Text + animated progress bar */}
      <div className="mt-6 space-y-1.5">
        <p className="text-sm font-extrabold tracking-tight text-[#0c2d5c]">
          {label}
        </p>
        <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
          {subtitle}
        </p>
      </div>

      {/* Sleek indeterminate progress bar */}
      <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-slate-200/90">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#0c2d5c] via-[#f5b800] to-[#0c2d5c] animate-shimmer-bar" />
      </div>
    </div>
  );
}

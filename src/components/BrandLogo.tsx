"use client";

import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  priority?: boolean;
  animated?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-20 w-20 sm:h-24 sm:w-24",
};

export function BrandLogo({
  size = "md",
  className,
  animated = false,
}: BrandLogoProps) {
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200/80 overflow-hidden select-none transition-transform duration-300",
        SIZE_CLASSES[size],
        animated && "animate-brand-float",
        className
      )}
    >
      <img
        src="/images/logos/sealmate-logo.png"
        alt="SealMate Logo"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </div>
  );
}

"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastItem {
  id: string;
  message: string;
  tone?: "success" | "info" | "warning";
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-20 lg:bottom-6 right-4 z-[60] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const tone = toast.tone ?? "success";
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "animate-toast-in pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-lg shadow-slate-900/10 backdrop-blur-md",
              tone === "success" &&
                "border-teal-200/80 bg-slate-900/95 text-white",
              tone === "info" &&
                "border-slate-200 bg-white/95 text-slate-900",
              tone === "warning" &&
                "border-amber-200 bg-amber-50/95 text-amber-950"
            )}
          >
            {tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />
            ) : tone === "warning" ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-teal-600" />
            )}
            <span className="leading-snug flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-full p-1 opacity-70 transition hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

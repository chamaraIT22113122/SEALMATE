"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ModalShellProps {
  ariaLabel: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Accessible, light-dismiss modal container:
 * - Closes on Escape key or backdrop click
 * - Locks body scroll and contains overscroll
 * - Restores focus to the triggering element on unmount
 */
export function ModalShell({
  ariaLabel,
  onClose,
  maxWidthClass = "sm:max-w-lg",
  children,
}: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    panelRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-sm overscroll-contain"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "animate-modal-panel w-full max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white pb-safe shadow-2xl ring-1 ring-slate-900/10 focus:outline-none",
          maxWidthClass
        )}
      >
        {/* Native-style mobile drag handle */}
        <div className="sm:hidden sticky top-0 z-20 flex justify-center bg-white/95 pt-2.5 pb-1 backdrop-blur-xs">
          <span className="h-1 w-10 rounded-full bg-slate-300" />
        </div>
        {children}
      </div>
    </div>
  );
}

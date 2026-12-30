"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageSquare,
  X,
} from "lucide-react";
import type { ConstructionCompany } from "@/types/buildlink";

interface StoryViewerModalProps {
  companies: ConstructionCompany[];
  initialCompanyIndex?: number;
  onClose: () => void;
  onStartChat: (company: ConstructionCompany) => void;
  onOpenCompany: (company: ConstructionCompany) => void;
}

export function StoryViewerModal({
  companies,
  initialCompanyIndex = 0,
  onClose,
  onStartChat,
  onOpenCompany,
}: StoryViewerModalProps) {
  const [mounted, setMounted] = useState(false);
  const [idx, setIdx] = useState(
    Math.min(Math.max(0, initialCompanyIndex), Math.max(0, companies.length - 1))
  );
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const company = companies[idx];

  useEffect(() => {
    setProgress(0);
    const interval = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setIdx((current) => {
            if (current + 1 < companies.length) return current + 1;
            onClose();
            return current;
          });
          return 0;
        }
        return p + 2;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [idx, companies.length, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && idx + 1 < companies.length) setIdx(idx + 1);
      if (e.key === "ArrowLeft" && idx > 0) setIdx(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, companies.length, onClose]);

  if (!mounted || !company) return null;

  const featuredProject = company.portfolio[0];
  const bgImage =
    featuredProject?.imageUrl ||
    company.coverImageUrl ||
    "/images/projects/waterproofing.jpg";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${company.name} story`}
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-3 sm:p-6 animate-modal-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm h-[82vh] max-h-[680px] rounded-3xl overflow-hidden bg-slate-900 shadow-2xl border border-white/10 flex flex-col justify-between text-white"
      >
        {/* Background Showcase Image */}
        <img
          src={bgImage}
          alt={company.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/20 to-slate-950/95" />

        {/* Top Progress Bars + Author Header */}
        <div className="relative z-10 p-4 space-y-3">
          <div className="flex gap-1">
            {companies.map((c, i) => (
              <div
                key={c.id}
                className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
              >
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{
                    width:
                      i < idx ? "100%" : i === idx ? `${progress}%` : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCompany(company);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <img
                src={company.logoUrl}
                alt={company.name}
                className="h-9 w-9 rounded-full border-2 border-amber-400 bg-white object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate flex items-center gap-1">
                  {company.name}
                  {company.verified && (
                    <BadgeCheck className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  )}
                </p>
                <p className="text-[10px] text-slate-300 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {company.city} • ★ {company.rating}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close story viewer"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 hover:bg-black/70 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Prev / Next Navigation Buttons */}
        {idx > 0 && (
          <button
            type="button"
            aria-label="Previous story"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 hover:bg-black/70 text-white cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {idx + 1 < companies.length && (
          <button
            type="button"
            aria-label="Next story"
            onClick={() => setIdx((i) => Math.min(companies.length - 1, i + 1))}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 hover:bg-black/70 text-white cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Bottom Highlight Info + Direct Chat Bar */}
        <div className="relative z-10 p-4 space-y-3">
          <div className="space-y-1">
            <span className="inline-flex rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              {featuredProject ? "Verified Showcase" : "Featured Specialist"}
            </span>
            <h3 className="text-base font-extrabold leading-snug">
              {featuredProject?.title ?? company.tagline}
            </h3>
            <p className="text-xs text-slate-200 line-clamp-2">
              {featuredProject?.afterSummary ?? company.description}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartChat(company);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-teal-600 hover:bg-teal-500 py-2.5 text-xs font-extrabold text-white shadow-lg transition cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              Chat Now
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCompany(company);
              }}
              className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition cursor-pointer"
            >
              Profile
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

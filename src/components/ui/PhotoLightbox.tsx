"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface PhotoLightboxProps {
  images: string[];
  initialIndex?: number;
  title?: string;
  caption?: string;
  onClose: () => void;
}

export function PhotoLightbox({
  images,
  initialIndex = 0,
  title,
  caption,
  onClose,
}: PhotoLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1))
  );

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && images.length > 1) {
        setIndex((i) => (i + 1) % images.length);
      }
      if (e.key === "ArrowLeft" && images.length > 1) {
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [images.length, onClose]);

  if (!mounted || images.length === 0) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full screen photo viewer"
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-between bg-slate-950/95 backdrop-blur-md p-4 sm:p-6 animate-modal-backdrop"
    >
      {/* Top Bar */}
      <div
        className="w-full max-w-6xl flex items-center justify-between text-white shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          {images.length > 1 && (
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold num-tabular">
              {index + 1} / {images.length}
            </span>
          )}
          {title && (
            <p className="text-sm font-bold truncate max-w-md">{title}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo viewer"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Centered Image */}
      <div
        className="relative flex-1 flex items-center justify-center max-w-5xl w-full min-h-0 my-3"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 && (
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
            className="absolute left-2 sm:left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white shadow-lg transition cursor-pointer"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={images[index]}
          alt={title || `Photo ${index + 1}`}
          className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl select-none"
        />

        {images.length > 1 && (
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => setIndex((i) => (i + 1) % images.length)}
            className="absolute right-2 sm:right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white shadow-lg transition cursor-pointer"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Bottom Caption */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl shrink-0 text-center"
      >
        {caption ? (
          <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs sm:text-sm text-slate-100 backdrop-blur-md">
            {caption}
          </div>
        ) : (
          <div className="h-2" />
        )}
      </div>
    </div>,
    document.body
  );
}

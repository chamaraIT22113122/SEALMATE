import Link from "next/link";
import { ArrowLeft, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white/95 p-8 text-center shadow-xl shadow-slate-900/5 animate-page-in">
        <div className="mx-auto mb-5 flex justify-center">
          <BrandLogo size="lg" className="ring-2 ring-amber-400/50 shadow-md" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0c2d5c]">
          404 • Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          The project, contractor profile, or resource you&apos;re looking for may have moved or been archived.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0c2d5c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#092246] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to SealMate
          </Link>
          <Link
            href="/login"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

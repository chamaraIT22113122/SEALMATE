import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
} from "lucide-react";
import { COMPANIES } from "@/data/dummy-db";

const BASE_URL = "https://sealmate.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const company = COMPANIES.find((c) => c.id === decodedId);

  const title = company
    ? `${company.name} — Verified Waterproofing Specialist in ${company.city} | SealMate`
    : "Waterproofing Specialist Profile | SealMate";
  const description = company
    ? `${company.tagline}. Rated ${company.rating.toFixed(1)}/5 (${company.reviewCount} reviews) • ${company.licenseNumber}. Chat directly on SealMate.`
    : "Discover CIDA-verified waterproofing specialists across Sri Lanka on SealMate.";
  const image = company?.coverImageUrl || company?.logoUrl || "/images/logos/sealmate-logo.png";
  const absoluteImage = image.startsWith("http") ? image : `${BASE_URL}${image}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/company/${encodeURIComponent(decodedId)}`,
      siteName: "SealMate",
      type: "profile",
      images: [{ url: absoluteImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };
}

export default async function PublicCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const company = COMPANIES.find((c) => c.id === decodedId);

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-lg overflow-hidden">
        <div className="flex items-center justify-between gap-3 bg-[#0c2d5c] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logos/sealmate-logo.png"
              alt="SealMate"
              className="h-8 w-8 rounded-full bg-white p-0.5 object-contain"
            />
            <div>
              <span className="text-sm font-extrabold tracking-tight block leading-none">
                SEAL<span className="text-amber-400">MATE</span>
              </span>
              <span className="text-[10px] text-slate-300">
                Verified Specialist Profile
              </span>
            </div>
          </div>
          <Link
            href={`/?company=${encodeURIComponent(decodedId)}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 hover:bg-teal-500 px-3.5 py-1.5 text-xs font-bold text-white transition"
          >
            Open in SealMate
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {company ? (
          <div className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={company.logoUrl}
                alt={company.name}
                className="h-16 w-16 rounded-2xl border border-slate-200 object-cover bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-lg font-extrabold text-slate-900">
                    {company.name}
                  </h1>
                  {company.verified && (
                    <BadgeCheck className="h-5 w-5 text-sky-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs font-semibold text-teal-700 mt-0.5">
                  {company.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {company.city}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {company.rating.toFixed(1)} ({company.reviewCount} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {company.licenseNumber}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {company.description}
            </p>

            {company.portfolio.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Recent Completed Projects ({company.completedProjects}+)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {company.portfolio.slice(0, 2).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5"
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-28 w-full rounded-xl object-cover"
                        />
                      )}
                      <p className="text-xs font-bold text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.location} • {item.durationDays} days
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <Link
                href={`/?company=${encodeURIComponent(decodedId)}`}
                className="inline-flex items-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition"
              >
                <MessageSquare className="h-4 w-4" />
                Chat &amp; View Full Portfolio on SealMate
              </Link>
              <Link
                href="/"
                className="text-xs font-bold text-slate-600 hover:text-teal-700"
              >
                Explore all specialists →
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center space-y-4">
            <h1 className="text-base font-extrabold text-slate-900">
              View this specialist on SealMate
            </h1>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              Open SealMate to inspect CIDA credentials, portfolio photos, and
              start a direct chat.
            </p>
            <Link
              href={`/?company=${encodeURIComponent(decodedId)}`}
              className="inline-flex items-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition"
            >
              Open in SealMate
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BadgeCheck,
  Briefcase,
  Calculator,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  MessageSquare,
  Package,
  Ruler,
  ShieldCheck,
  Star,
  Store,
  ThumbsUp,
  X,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ProductTier,
  ServiceCategory,
  VerifiedReview,
} from "@/types/buildlink";
import {
  buildWhatsAppUrl,
  cn,
  formatCurrency,
  tierBadgeStyles,
} from "@/lib/utils";
import { ModalShell } from "./ui/ModalShell";

type ProfileTab = "portfolio" | "products" | "reviews";

interface CompanyDetailModalProps {
  company: ConstructionCompany;
  services: ServiceCategory[];
  products: ConstructionProduct[];
  reviews: VerifiedReview[];
  defaultAuthorName?: string;
  onClose: () => void;
  onStartBrief: (
    company: ConstructionCompany,
    serviceId?: string,
    prefillProduct?: ConstructionProduct
  ) => void;
  onOpenProduct: (product: ConstructionProduct) => void;
  onCalculate?: (serviceId: string, tier: ProductTier) => void;
  onAddReview: (review: Omit<VerifiedReview, "id" | "date">) => void;
}

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-700">{label}</span>
        <span className="font-mono font-bold text-teal-700">{value}/5</span>
      </div>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${label} ${star} out of 5`}
            className="p-0.5 cursor-pointer transition hover:scale-110"
          >
            <Star
              className={cn(
                "h-4 w-4",
                star <= value
                  ? "fill-amber-400 text-amber-400"
                  : "text-slate-200"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function CompanyDetailModal({
  company,
  services,
  products,
  reviews,
  defaultAuthorName = "Kasun Perera",
  onClose,
  onStartBrief,
  onOpenProduct,
  onCalculate,
  onAddReview,
}: CompanyDetailModalProps) {
  const offeringType = company.offeringType ?? "both";
  const showServices = offeringType !== "products";
  const showProducts = offeringType !== "services";
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    showServices ? "portfolio" : "products"
  );
  const [tierFilter, setTierFilter] = useState<ProductTier | "all">("all");
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>([]);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [reviewServiceName, setReviewServiceName] = useState(
    services.find((s) => company.serviceIds.includes(s.id))?.name ??
      "Roof Slab Waterproofing"
  );
  const [comment, setComment] = useState("");
  const [quality, setQuality] = useState(5);
  const [timeliness, setTimeliness] = useState(5);
  const [communication, setCommunication] = useState(5);
  const [pricing, setPricing] = useState(5);

  const companyServices = useMemo(
    () => services.filter((s) => company.serviceIds.includes(s.id)),
    [services, company.serviceIds]
  );

  const companyProducts = useMemo(() => {
    const ownProducts = products.filter(
      (p) =>
        p.supplierName.toLowerCase() === company.name.toLowerCase() ||
        (company.id === "cmp-megakem" && p.id.startsWith("prd-mk-"))
    );
    if (ownProducts.length > 0) {
      return ownProducts;
    }
    return products.filter(
      (p) =>
        company.serviceIds.includes(p.serviceId) &&
        !p.id.startsWith("prd-mk-")
    );
  }, [products, company.id, company.name, company.serviceIds]);

  const filteredProducts = useMemo(
    () =>
      tierFilter === "all"
        ? companyProducts
        : companyProducts.filter((p) => p.tier === tierFilter),
    [companyProducts, tierFilter]
  );

  const companyReviews = useMemo(
    () => reviews.filter((r) => r.companyId === company.id),
    [reviews, company.id]
  );

  // Live Multi-Metric Rating Analytics
  const ratingStats = useMemo(() => {
    if (companyReviews.length === 0) {
      return {
        overall: company.rating,
        quality: company.rating,
        timeliness: Math.max(4.5, company.rating - 0.1),
        communication: company.rating,
        pricing: Math.max(4.5, company.rating - 0.1),
        distribution: [
          { star: 5, pct: 86 },
          { star: 4, pct: 11 },
          { star: 3, pct: 3 },
          { star: 2, pct: 0 },
          { star: 1, pct: 0 },
        ],
        recommendPct: 98,
      };
    }

    const n = companyReviews.length;
    const avgQ = companyReviews.reduce((s, r) => s + r.quality, 0) / n;
    const avgT = companyReviews.reduce((s, r) => s + r.timeliness, 0) / n;
    const avgC = companyReviews.reduce((s, r) => s + r.communication, 0) / n;
    const avgP = companyReviews.reduce((s, r) => s + r.pricing, 0) / n;
    const overall = (avgQ + avgT + avgC + avgP) / 4;

    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let positive = 0;
    companyReviews.forEach((r) => {
      const rounded = Math.min(
        5,
        Math.max(1, Math.round((r.quality + r.timeliness + r.communication + r.pricing) / 4))
      );
      counts[rounded] += 1;
      if (rounded >= 4) positive += 1;
    });

    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      pct: Math.round((counts[star] / n) * 100),
    }));

    return {
      overall,
      quality: avgQ,
      timeliness: avgT,
      communication: avgC,
      pricing: avgP,
      distribution,
      recommendPct: Math.round((positive / n) * 100),
    };
  }, [companyReviews, company.rating]);

  return (
    <ModalShell
      ariaLabel={company.name}
      onClose={onClose}
      maxWidthClass="sm:max-w-4xl"
    >
      <div className="flex flex-col">
        {/* Hero Header Banner */}
        <div
          className={cn(
            "relative bg-gradient-to-br p-5 sm:p-7 text-white overflow-hidden",
            company.coverColor
          )}
        >
          {company.coverImageUrl && (
            <>
              <img
                src={company.coverImageUrl}
                alt={`${company.name} cover`}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/60" />
            </>
          )}
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-teal-400/20 blur-3xl" />

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${company.name} details`}
            className="relative z-10 absolute right-4 top-4 rounded-full bg-black/25 p-2 text-white transition hover:bg-black/45 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative z-10 flex flex-wrap items-center gap-2 mb-3">
            {company.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-0.5 text-[11px] font-bold shadow-xs">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified License:{" "}
                <span className="font-mono">{company.licenseNumber}</span>
              </span>
            )}
            {company.insured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-3 py-0.5 text-[11px] font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-200" /> Insured Contractor
              </span>
            )}
            {company.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                <Award className="h-3.5 w-3.5" /> Top Rated Specialist
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <img
              src={company.logoUrl}
              alt={company.name}
              className="h-16 w-16 rounded-2xl border-2 border-white/80 bg-white shadow-lg object-cover shrink-0"
            />
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                {company.name}
              </h2>
              <p className="text-sm text-white/90">{company.tagline}</p>
            </div>
          </div>

          {/* Key Company Metrics Strip */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5 backdrop-blur-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70 block">
                Customer Rating
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono num-tabular text-sm font-extrabold">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                {ratingStats.overall.toFixed(1)}
                <span className="text-[11px] font-normal text-white/75">
                  ({company.reviewCount})
                </span>
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5 backdrop-blur-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70 block">
                Completed Jobs
              </span>
              <span className="mt-0.5 block font-mono num-tabular text-sm font-extrabold">
                {company.completedProjects}+ projects
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5 backdrop-blur-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70 block">
                Experience
              </span>
              <span className="mt-0.5 block font-mono num-tabular text-sm font-extrabold">
                {company.yearsExperience} years
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 px-3.5 py-2.5 backdrop-blur-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70 block">
                Location &amp; Reply
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold truncate">
                <MapPin className="h-3.5 w-3.5 text-teal-200 shrink-0" />
                {company.city} • {company.responseTimeMins}m
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Profile Section Tabs */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-5 sm:px-7 py-3 backdrop-blur-sm overflow-x-auto no-scrollbar">
          <div className="inline-flex rounded-full bg-slate-100 p-1 gap-1">
            {(
              [
                [
                  "portfolio",
                  showServices
                    ? `Overview & Portfolio (${company.portfolio.length})`
                    : "About Company",
                  Briefcase,
                ],
                ...(showProducts
                  ? [
                      [
                        "products",
                        `Products & Pricing (${companyProducts.length})`,
                        Package,
                      ] as const,
                    ]
                  : []),
                [
                  "reviews",
                  `Ratings & Reviews (${companyReviews.length})`,
                  Star,
                ],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition cursor-pointer",
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* TAB 1: OVERVIEW & DETAILED PORTFOLIO (WITHOUT PRICE) */}
          {activeTab === "portfolio" && (
            <div className="space-y-6">
              {/* About & Specialties */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  About {company.name}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {company.description}
                </p>
                {showServices && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {companyServices.map((srv) => (
                      <span
                        key={srv.id}
                        className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-[11px] font-bold text-teal-800"
                      >
                        <CheckCircle2 className="h-3 w-3 text-teal-600" />
                        {srv.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Detailed Portfolio Projects — Strictly WITHOUT Price (hidden for Products-only companies) */}
              {showServices && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                        Completed Waterproofing Portfolio
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Verified technical case studies showing diagnosis, executed layer system, warranty &amp; test proof.
                      </p>
                    </div>
                  </div>

                {company.portfolio.length === 0 ? (
                  <p className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    No portfolio case studies uploaded yet.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {company.portfolio.map((item) => {
                      const srv = services.find((s) => s.id === item.serviceId);
                      return (
                        <article
                          key={item.id}
                          className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm"
                        >
                          {item.imageUrl ? (
                            <div className="relative h-52 sm:h-60 w-full overflow-hidden">
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-5 py-4 text-white flex flex-wrap items-end justify-between gap-2">
                                <div>
                                  {srv && (
                                    <span className="inline-block rounded-full bg-teal-500/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-950 mb-1.5">
                                      {srv.name}
                                    </span>
                                  )}
                                  <h4 className="text-base sm:text-lg font-extrabold leading-snug">
                                    {item.title}
                                  </h4>
                                  <span className="inline-flex items-center gap-1 text-xs text-white/85 mt-0.5">
                                    <MapPin className="h-3.5 w-3.5 text-teal-300" />
                                    {item.location}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-md px-3 py-1 text-xs font-bold shrink-0">
                                  <Clock className="h-3.5 w-3.5 text-teal-200" />
                                  Completed in {item.durationDays} days
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div
                              className={cn(
                                "bg-gradient-to-r px-5 py-3.5 text-white flex items-center justify-between gap-2",
                                item.accentGradient
                              )}
                            >
                              <div>
                                <h4 className="text-base font-extrabold">{item.title}</h4>
                                <span className="text-xs text-white/80">{item.location}</span>
                              </div>
                              <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-bold">
                                {item.durationDays} days
                              </span>
                            </div>
                          )}

                          {/* Technical Project Metadata Strip (No Price!) */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Treated Area
                              </span>
                              <span className="font-mono num-tabular font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                                <Ruler className="h-3.5 w-3.5 text-teal-700" />
                                {item.areaSqFt
                                  ? `${item.areaSqFt.toLocaleString()} sq. ft.`
                                  : "Custom Scope"}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Surface / Substrate
                              </span>
                              <span className="font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                                <Layers className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                                <span className="truncate">
                                  {item.surfaceType ?? "Concrete Structure"}
                                </span>
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Warranty Issued
                              </span>
                              <span className="font-bold text-emerald-700 inline-flex items-center gap-1 mt-0.5">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                {item.warrantyLabel ?? "Written Warranty"}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Quality Proof
                              </span>
                              <span className="font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                                <span className="truncate">
                                  {item.testResult ?? "Flood Test Passed"}
                                </span>
                              </span>
                            </div>
                          </div>

                          {/* Before Diagnosis vs After Executed Work */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-5 text-xs">
                            <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-3.5">
                              <span className="font-extrabold text-rose-700 uppercase tracking-wider text-[10px]">
                                Before • Diagnosed Condition
                              </span>
                              <p className="mt-1.5 text-slate-700 leading-relaxed">
                                {item.beforeSummary}
                              </p>
                            </div>
                            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-3.5">
                              <span className="font-extrabold text-emerald-700 uppercase tracking-wider text-[10px]">
                                After • System Executed
                              </span>
                              <p className="mt-1.5 text-slate-700 leading-relaxed">
                                {item.afterSummary}
                              </p>
                            </div>
                          </div>

                          {/* Materials / Membranes Used */}
                          {item.productsUsed.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs">
                              <span className="font-bold text-slate-500">
                                Systems Applied:
                              </span>
                              {item.productsUsed.map((pid) => {
                                const prod = products.find((p) => p.id === pid);
                                return prod ? (
                                  <button
                                    key={pid}
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenProduct(prod);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-teal-200 px-3 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-50 transition cursor-pointer"
                                  >
                                    <Package className="h-3 w-3 text-teal-600" />
                                    {prod.name} ({prod.brand})
                                  </button>
                                ) : null;
                              })}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
              )}
            </div>
          )}

          {/* TAB 2: ALL COMPANY PRODUCTS — FULL DETAILS, COVERAGE, SPECS & LKR PRICE */}
          {activeTab === "products" && showProducts && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                    Supplied &amp; Approved Waterproofing Products
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Full material specifications, coverage rates, warranties, and transparent LKR unit pricing.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.map((prod) => {
                  const srv = services.find((s) => s.id === prod.serviceId);
                  return (
                    <article
                      key={prod.id}
                      className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs transition hover:border-teal-300 hover:shadow-md"
                    >
                      <div>
                        {/* Product Image & Badges */}
                        <div className="relative h-36 w-full bg-slate-100 overflow-hidden">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-slate-300">
                              <Package className="h-10 w-10" />
                            </div>
                          )}
                          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-white/95 border border-slate-200 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800 shadow-xs">
                              {prod.brand}
                            </span>
                            {prod.inStock && (
                              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                                In Stock
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 space-y-3">
                          {/* Title & Price */}
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                {prod.brand} • {srv?.name ?? "Waterproofing"}
                              </p>
                              <h4 className="text-sm font-extrabold text-slate-900 mt-0.5">
                                {prod.name}
                              </h4>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-mono num-tabular text-base font-extrabold text-slate-900 block leading-none">
                                {formatCurrency(prod.unitPrice)}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                per {prod.unit}
                              </span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {prod.recommendedFor}
                          </p>

                          {/* Coverage, Warranty & Supplier Details Grid */}
                          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 border border-slate-100 p-3 text-[11px]">
                            <div>
                              <span className="text-slate-400 font-semibold block">
                                Coverage
                              </span>
                              <span className="font-mono num-tabular font-bold text-slate-900">
                                {prod.coveragePerUnit} {prod.coverageUnit}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-semibold block">
                                Warranty
                              </span>
                              <span className="font-bold text-emerald-700">
                                {prod.warrantyYears} Years
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-semibold block">
                                Supplier
                              </span>
                              <span className="font-bold text-slate-800 inline-flex items-center gap-1 truncate max-w-full">
                                <Store className="h-3 w-3 text-slate-400 shrink-0" />
                                <span className="truncate">{prod.supplierName}</span>
                              </span>
                            </div>
                          </div>

                          {/* Technical Specs */}
                          <ul className="space-y-1">
                            {prod.specs.map((spec) => (
                              <li
                                key={spec}
                                className="flex items-center gap-1.5 text-[11px] text-slate-600"
                              >
                                <CheckCircle2 className="h-3 w-3 shrink-0 text-teal-600" />
                                {spec}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Product Actions */}
                      <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                        {onCalculate && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onCalculate(prod.serviceId, prod.tier);
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 cursor-pointer"
                          >
                            <Calculator className="h-3.5 w-3.5" />
                            Calculate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onStartBrief(company, prod.serviceId, prod);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-teal-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800 transition cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Quote with Product
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOMER & MULTI-METRIC RATING SYSTEM */}
          {activeTab === "reviews" && (
            <div className="space-y-6">
              {/* Rating Summary & 4-Pillar Breakdown Dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 rounded-3xl border border-slate-200/90 bg-slate-50/70 p-5">
                {/* Left: Overall Score */}
                <div className="md:col-span-4 flex flex-col items-center justify-center text-center md:border-r md:border-slate-200/80 md:pr-4">
                  <span className="font-mono num-tabular text-4xl font-extrabold text-slate-900">
                    {ratingStats.overall.toFixed(1)}
                  </span>
                  <div className="mt-1.5 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={cn(
                          "h-4 w-4",
                          s <= Math.round(ratingStats.overall)
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        )}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-600">
                    {companyReviews.length} verified reviews
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <ThumbsUp className="h-3 w-3" />
                    {ratingStats.recommendPct}% recommend
                  </span>
                </div>

                {/* Middle: 5-to-1 Star Distribution */}
                <div className="md:col-span-4 space-y-1.5 flex flex-col justify-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                    Star Distribution
                  </p>
                  {ratingStats.distribution.map((row) => (
                    <div
                      key={row.star}
                      className="flex items-center gap-2 text-xs"
                    >
                      <span className="w-7 font-mono font-bold text-slate-600">
                        {row.star}★
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono num-tabular text-[11px] text-slate-500">
                        {row.pct}%
                      </span>
                    </div>
                  ))}
                </div>

                {/* Right: 4-Pillar Performance Breakdown */}
                <div className="md:col-span-4 space-y-2 flex flex-col justify-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">
                    4-Pillar Performance
                  </p>
                  {(
                    [
                      ["Workmanship Quality", ratingStats.quality],
                      ["Timeliness & Schedule", ratingStats.timeliness],
                      ["Communication", ratingStats.communication],
                      ["Pricing Transparency", ratingStats.pricing],
                    ] as const
                  ).map(([label, score]) => (
                    <div key={label} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">
                          {label}
                        </span>
                        <span className="font-mono num-tabular font-bold text-teal-700">
                          {score.toFixed(1)}/5
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-teal-600"
                          style={{ width: `${(score / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Write Review Toggle */}
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Customer Reviews ({companyReviews.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowReviewForm((v) => !v)}
                  className="rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                >
                  {showReviewForm ? "Cancel Review" : "+ Write Verified Review"}
                </button>
              </div>

              {/* Interactive Multi-Metric Review Form */}
              {showReviewForm && (
                <form
                  className="space-y-4 rounded-3xl border border-teal-200 bg-teal-50/40 p-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!comment.trim()) return;
                    onAddReview({
                      companyId: company.id,
                      authorName: authorName.trim() || "Verified Homeowner",
                      serviceName: reviewServiceName,
                      quality,
                      timeliness,
                      communication,
                      pricing,
                      comment: comment.trim(),
                      verifiedProject: true,
                    });
                    setComment("");
                    setShowReviewForm(false);
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      Your Name
                      <input
                        type="text"
                        required
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      Waterproofing Service Completed
                      <select
                        value={reviewServiceName}
                        onChange={(e) => setReviewServiceName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                      >
                        {companyServices.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <StarPicker
                      label="Quality"
                      value={quality}
                      onChange={setQuality}
                    />
                    <StarPicker
                      label="Timeliness"
                      value={timeliness}
                      onChange={setTimeliness}
                    />
                    <StarPicker
                      label="Communication"
                      value={communication}
                      onChange={setCommunication}
                    />
                    <StarPicker
                      label="Pricing"
                      value={pricing}
                      onChange={setPricing}
                    />
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with leak diagnosis, membrane quality, pond testing, and schedule..."
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-full bg-teal-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                    >
                      Publish Verified Review
                    </button>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              <div className="space-y-3">
                {companyReviews.map((rev) => {
                  const avg = (
                    (rev.quality +
                      rev.timeliness +
                      rev.communication +
                      rev.pricing) /
                    4
                  ).toFixed(1);
                  const isHelpful = helpfulReviewIds.includes(rev.id);
                  return (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-slate-900">
                              {rev.authorName}
                            </span>
                            {rev.verifiedProject && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                <BadgeCheck className="h-3 w-3" /> Verified Customer
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-teal-700 mt-0.5">
                            {rev.serviceName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-mono font-bold text-amber-800">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {avg}
                          </span>
                          <span className="text-slate-400">{rev.date}</span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {rev.comment}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {[
                            ["Quality", rev.quality],
                            ["Timeliness", rev.timeliness],
                            ["Comms", rev.communication],
                            ["Pricing", rev.pricing],
                          ].map(([k, v]) => (
                            <span
                              key={k as string}
                              className="rounded-lg bg-slate-50 border border-slate-200/70 px-2 py-0.5 font-medium text-slate-600"
                            >
                              {k}:{" "}
                              <strong className="font-mono text-slate-900">
                                {v}/5
                              </strong>
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setHelpfulReviewIds((prev) =>
                              prev.includes(rev.id)
                                ? prev.filter((id) => id !== rev.id)
                                : [...prev, rev.id]
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                            isHelpful
                              ? "border-teal-300 bg-teal-50 text-teal-800"
                              : "border-slate-200 bg-white text-slate-500 hover:text-slate-800"
                          )}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          Helpful {isHelpful ? "(1)" : ""}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Persistent Bottom Action Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5 border-t border-slate-200/80 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartBrief(company);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              Chat with Specialist
            </button>
            <a
              href={buildWhatsAppUrl(
                company.whatsappPhone,
                `Hi ${company.name}, I reviewed your verified waterproofing profile on SealMate and would like to chat about my project.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <ExternalLink className="h-4 w-4" />
              WhatsApp Direct
            </a>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

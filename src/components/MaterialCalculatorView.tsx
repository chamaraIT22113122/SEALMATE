"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Building2,
  Calculator,
  CheckCircle2,
  ExternalLink,
  FileText,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Ruler,
  Search,
  Shield,
  Sparkles,
  Store,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ProductPackVariant,
  ProductTier,
  ServiceCategory,
} from "@/types/buildlink";
import {
  buildWhatsAppUrl,
  calculateProjectEstimate,
  cn,
  formatCurrency,
} from "@/lib/utils";
import { ServiceIcon } from "./ServiceIcon";

interface MaterialCalculatorViewProps {
  services: ServiceCategory[];
  products: ConstructionProduct[];
  companies: ConstructionCompany[];
  initialServiceId?: string;
  initialTier?: ProductTier;
  onRequestQuoteWithProduct: (
    company: ConstructionCompany,
    serviceId: string,
    product: ConstructionProduct,
    areaQty: number
  ) => void;
}

interface RankedProduct {
  product: ConstructionProduct;
  score: number;
  isPrimaryMatch: boolean;
  reasons: string[];
}

function scoreProductForSystem(
  product: ConstructionProduct,
  service: ServiceCategory
): RankedProduct {
  const tds = product.tds;
  const isPrimaryMatch = product.serviceId === service.id;
  const isTdsApproved = Boolean(tds?.suitableSystemIds?.includes(service.id));
  const reasons: string[] = [];
  let score = 0;

  if (isPrimaryMatch) {
    score += 36;
    reasons.push(`Primary ${service.name} system`);
  } else if (isTdsApproved) {
    score += 22;
    reasons.push(`TDS-approved for ${service.name}`);
  }

  // Area-covering membranes rank ahead of linear joint sealants/waterstops for area calculators
  if (product.coverageUnit === service.unitLabel) {
    score += 18;
  } else {
    score -= 10;
  }

  if (tds?.tdsUrl) {
    score += 12;
    reasons.push("Official TDS verified");
  } else if (tds?.chemistry) {
    score += 6;
    reasons.push("TDS specs available");
  }

  // System-specific TDS technical scoring
  if (service.id === "srv-waterproofing" || service.id === "srv-terrace-wp") {
    if (tds?.uvResistant) {
      score += 14;
      reasons.push("UV & monsoon resistant");
    }
    if ((tds?.crackBridgingMm ?? 0) >= 1.5) {
      score += 10;
      reasons.push(`Bridges ${tds?.crackBridgingMm}mm cracks`);
    }
  } else if (service.id === "srv-tank-wp") {
    if (tds?.potableWaterSafe) {
      score += 22;
      reasons.push("Potable water safe");
    }
    if (tds?.negativePressureRated) {
      score += 8;
      reasons.push("Hydrostatic pressure rated");
    }
  } else if (service.id === "srv-basement-wp") {
    if (tds?.negativePressureRated) {
      score += 22;
      reasons.push("Negative hydrostatic rated");
    }
  } else if (service.id === "srv-bathroom-wp") {
    if (tds?.potableWaterSafe || (tds?.crackBridgingMm ?? 0) >= 1.0) {
      score += 14;
      reasons.push("Flexible wet-area tanking");
    }
  } else if (service.id === "srv-wall-wp") {
    if (tds?.uvResistant) {
      score += 14;
      reasons.push("Weather & UV shield");
    }
    if ((tds?.crackBridgingMm ?? 0) >= 1.5) {
      score += 8;
      reasons.push("Hairline crack-bridging");
    }
  }

  score += Math.min(12, product.warrantyYears);
  if (product.inStock) score += 4;
  if (product.sponsored) score += 3;

  return {
    product,
    score,
    isPrimaryMatch,
    reasons: reasons.slice(0, 3),
  };
}

function pickOptimalPackVariant(
  variants: ProductPackVariant[],
  effectiveArea: number
): ProductPackVariant {
  let best = variants[variants.length - 1];
  let bestCost = Number.POSITIVE_INFINITY;
  for (const v of variants) {
    const units = Math.max(1, Math.ceil(effectiveArea / Math.max(1, v.coveragePerUnit)));
    const cost = units * v.priceLkr;
    if (cost < bestCost) {
      bestCost = cost;
      best = v;
    }
  }
  return best;
}

export function MaterialCalculatorView({
  services,
  products,
  companies,
  initialServiceId,
  onRequestQuoteWithProduct,
}: MaterialCalculatorViewProps) {
  const [serviceId, setServiceId] = useState(
    initialServiceId ?? services[0]?.id ?? ""
  );
  const [mode, setMode] = useState<"direct" | "dimensions">("direct");
  const [directQty, setDirectQty] = useState(800);
  const [lengthFt, setLengthFt] = useState(40);
  const [widthFt, setWidthFt] = useState(20);
  const [wastagePct, setWastagePct] = useState(10);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [selectedPackSize, setSelectedPackSize] = useState<string>("");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [sellerQuery, setSellerQuery] = useState("");

  const selectedService =
    services.find((s) => s.id === serviceId) ?? services[0];
  const isAreaBased = selectedService?.unitLabel === "sq. ft.";

  const safeLength = Number.isFinite(lengthFt) && lengthFt > 0 ? lengthFt : 1;
  const safeWidth = Number.isFinite(widthFt) && widthFt > 0 ? widthFt : 1;
  const safeDirect = Number.isFinite(directQty) && directQty > 0 ? directQty : 1;

  const effectiveQty =
    isAreaBased && mode === "dimensions"
      ? Math.max(1, safeLength * safeWidth)
      : Math.max(1, safeDirect);

  const effectiveAreaWithWastage = isAreaBased
    ? effectiveQty * (1 + wastagePct / 100)
    : effectiveQty;

  // Rank all compatible products (Megakem + company/account added products) by TDS fit
  const rankedProducts = useMemo<RankedProduct[]>(() => {
    const eligible = products.filter((p) => {
      if (showAllProducts) return true;
      const primary = p.serviceId === selectedService.id;
      const tdsSuitable = Boolean(
        p.tds?.suitableSystemIds?.includes(selectedService.id)
      );
      return primary || tdsSuitable;
    });

    const source = eligible.length > 0 ? eligible : products;
    return source
      .map((p) => scoreProductForSystem(p, selectedService))
      .sort((a, b) => b.score - a.score);
  }, [products, selectedService, showAllProducts]);

  const bestRecommendation = rankedProducts[0];

  // Auto-select the #1 TDS-recommended product when switching waterproofing system
  useEffect(() => {
    if (!bestRecommendation) return;
    const stillVisible = rankedProducts.some(
      (r) => r.product.id === selectedProductId
    );
    if (!stillVisible || !selectedProductId) {
      setSelectedProductId(bestRecommendation.product.id);
    }
  }, [bestRecommendation, rankedProducts, selectedProductId]);

  const activeRanked =
    rankedProducts.find((r) => r.product.id === selectedProductId) ??
    bestRecommendation;
  const activeProduct = activeRanked?.product;

  // Pick optimal pack size automatically when product or project area changes
  useEffect(() => {
    if (!activeProduct?.packVariants?.length) {
      setSelectedPackSize("");
      return;
    }
    const stillValid = activeProduct.packVariants.some(
      (v) => v.packSize === selectedPackSize
    );
    if (!stillValid) {
      const optimal = pickOptimalPackVariant(
        activeProduct.packVariants,
        effectiveAreaWithWastage
      );
      setSelectedPackSize(optimal.packSize);
    }
  }, [activeProduct, effectiveAreaWithWastage, selectedPackSize]);

  const activeVariant = useMemo(() => {
    if (!activeProduct?.packVariants?.length) return null;
    return (
      activeProduct.packVariants.find((v) => v.packSize === selectedPackSize) ??
      pickOptimalPackVariant(activeProduct.packVariants, effectiveAreaWithWastage)
    );
  }, [activeProduct, selectedPackSize, effectiveAreaWithWastage]);

  const activeProductForCalc = useMemo<ConstructionProduct | null>(() => {
    if (!activeProduct) return null;
    if (!activeVariant) return activeProduct;
    return {
      ...activeProduct,
      unit: activeVariant.packSize,
      unitPrice: activeVariant.priceLkr,
      coveragePerUnit: activeVariant.coveragePerUnit,
    };
  }, [activeProduct, activeVariant]);

  const estimate = useMemo(() => {
    if (!activeProductForCalc) return null;
    return calculateProjectEstimate(
      selectedService,
      activeProductForCalc,
      effectiveQty,
      wastagePct
    );
  }, [selectedService, activeProductForCalc, effectiveQty, wastagePct]);

  const matchedCompanies = useMemo(
    () => companies.filter((c) => c.serviceIds.includes(selectedService.id)),
    [companies, selectedService.id]
  );

  // Find registered SealMate companies/sellers that sell this suggested product
  const productSellers = useMemo(() => {
    if (!activeProduct) return [];
    const targetName = activeProduct.name.trim().toLowerCase();
    const targetBrand = activeProduct.brand.trim().toLowerCase();

    const matchingProducts = products.filter(
      (p) =>
        p.id === activeProduct.id ||
        (p.name.trim().toLowerCase() === targetName &&
          p.brand.trim().toLowerCase() === targetBrand)
    );

    const sellerCompanyIds = new Set<string>();
    const sellerNames = new Set<string>();
    for (const mp of matchingProducts) {
      if (mp.companyId) sellerCompanyIds.add(mp.companyId);
      if (mp.supplierName) sellerNames.add(mp.supplierName.trim().toLowerCase());
    }
    if (activeProduct.companyId) sellerCompanyIds.add(activeProduct.companyId);
    if (activeProduct.supplierName) {
      sellerNames.add(activeProduct.supplierName.trim().toLowerCase());
    }

    return companies.filter((c) => {
      if (c.offeringType === "services") return false;
      return (
        sellerCompanyIds.has(c.id) ||
        sellerNames.has(c.name.trim().toLowerCase())
      );
    });
  }, [activeProduct, products, companies]);

  const filteredSellers = useMemo(() => {
    const q = sellerQuery.trim().toLowerCase();
    if (!q) return productSellers;
    return productSellers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.district ?? "").toLowerCase().includes(q) ||
        (c.serviceCities ?? []).some((city) => city.toLowerCase().includes(q))
    );
  }, [productSellers, sellerQuery]);

  const topCompany =
    productSellers[0] ?? matchedCompanies[0] ?? companies[0];

  const handleSelectService = (srv: ServiceCategory) => {
    setServiceId(srv.id);
    setSelectedProductId("");
    setSelectedPackSize("");
    if (srv.unitLabel === "points") {
      setMode("direct");
      setDirectQty(24);
    } else if (directQty < 100) {
      setDirectQty(800);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
            <Calculator className="h-6 w-6 text-teal-700" />
            Waterproofing Material &amp; Cost Calculator
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Choose your waterproofing system and project size to get the best
            TDS-verified product recommendation, exact pack count, LKR cost, and
            where to buy across Sri Lanka.
          </p>
        </div>
      </div>

      {/* Step 1 & 2 Controls Card */}
      <section className="premium-surface rounded-3xl p-4 sm:p-6 space-y-5">
        {/* Step 1: Waterproofing System Picker */}
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
            1. Choose Waterproofing System
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {services.map((srv) => {
              const active = srv.id === selectedService.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => handleSelectService(srv)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-bold transition cursor-pointer",
                    active
                      ? "border-teal-700 bg-teal-50 text-teal-800 shadow-2xs"
                      : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <ServiceIcon name={srv.icon} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{srv.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Project Size & Wastage */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Project Size ({selectedService.unitLabel})
              </span>
              {isAreaBased && (
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMode("direct")}
                    className={cn(
                      "rounded-md px-2 py-0.5 cursor-pointer",
                      mode === "direct"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    )}
                  >
                    Total Area
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("dimensions")}
                    className={cn(
                      "rounded-md px-2 py-0.5 cursor-pointer",
                      mode === "dimensions"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    )}
                  >
                    L × W
                  </button>
                </div>
              )}
            </div>

            {isAreaBased && mode === "dimensions" ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-600">
                  Length (ft)
                  <input
                    type="number"
                    min={1}
                    value={lengthFt}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLengthFt(Number.isFinite(v) && v >= 1 ? v : 1);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>
                <label className="text-xs text-slate-600">
                  Width (ft)
                  <input
                    type="number"
                    min={1}
                    value={widthFt}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setWidthFt(Number.isFinite(v) && v >= 1 ? v : 1);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>
              </div>
            ) : (
              <div className="relative">
                <Ruler className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  value={directQty}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setDirectQty(Number.isFinite(v) && v >= 1 ? v : 1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-16 font-mono text-sm font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                  {selectedService.unitLabel}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              3. Overlap &amp; Wastage Buffer:{" "}
              {isAreaBased ? `${wastagePct}%` : "N/A"}
            </span>
            <input
              type="range"
              min={0}
              max={20}
              step={5}
              disabled={!isAreaBased}
              value={wastagePct}
              onChange={(e) => setWastagePct(Number(e.target.value))}
              className="w-full accent-teal-700 mt-2"
            />
            <p className="text-xs text-slate-500">
              Industry standard is 10% for parapet upturns, corners &amp; double
              coats.
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-teal-950 p-4 text-white flex flex-col justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
              Calculated Scope (+{wastagePct}% buffer)
            </span>
            <span className="font-mono num-tabular text-2xl font-bold mt-0.5">
              {Math.ceil(effectiveAreaWithWastage).toLocaleString()}{" "}
              {selectedService.unitLabel}
            </span>
            <span className="text-xs text-slate-300 mt-1 num-tabular">
              Net Area: {effectiveQty.toLocaleString()} {selectedService.unitLabel} •
              Labor Avg: {formatCurrency(selectedService.avgLaborRate)} /{" "}
              {selectedService.unitLabel}
            </span>
          </div>
        </div>
      </section>

      {/* Step 3: TDS-Driven Product Recommendations & Picker */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700" />
              4. TDS-Recommended Products for {selectedService.name}
            </h2>
            <p className="text-xs text-slate-500">
              Ranked automatically from each product&apos;s Technical Data Sheet
              (TDS) — includes Megakem Rewards products and company-added
              catalog products. Click any product to calculate quantity &amp;
              cost.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllProducts((v) => !v)}
            className="self-start sm:self-auto rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {showAllProducts
              ? `Show TDS Matches Only`
              : `Browse All Catalog Products (${products.length})`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rankedProducts.map((item, idx) => {
            const p = item.product;
            const isSelected = activeProduct?.id === p.id;
            const isBest = idx === 0;
            const previewPack = p.packVariants?.length
              ? pickOptimalPackVariant(p.packVariants, effectiveAreaWithWastage)
              : null;
            const previewUnits = Math.max(
              1,
              Math.ceil(
                effectiveAreaWithWastage /
                  Math.max(
                    1,
                    previewPack ? previewPack.coveragePerUnit : p.coveragePerUnit
                  )
              )
            );
            const previewMaterialCost =
              previewUnits * (previewPack ? previewPack.priceLkr : p.unitPrice);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedProductId(p.id);
                  setSelectedPackSize("");
                }}
                className={cn(
                  "text-left rounded-2xl border-2 bg-white p-4 transition cursor-pointer flex flex-col justify-between gap-3 hover:-translate-y-0.5",
                  isSelected
                    ? "border-teal-700 ring-4 ring-teal-50 shadow-md"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-12 w-12 rounded-xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          {isBest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                              <Award className="h-3 w-3" />
                              Best TDS Match
                            </span>
                          )}
                          {p.addedByAccountId && (
                            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                              Company Added
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                          {p.name}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500 truncate">
                          {p.brand} • {p.supplierName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {p.tds?.chemistry && (
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      <span className="font-bold text-slate-700">TDS:</span>{" "}
                      {p.tds.chemistry}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {item.reasons.map((r) => (
                      <span
                        key={r}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="font-mono font-bold text-slate-800">
                    {previewUnits} × {previewPack ? previewPack.packSize : p.unit}
                  </span>
                  <span className="font-mono font-extrabold text-teal-700">
                    {formatCurrency(previewMaterialCost)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 4: Selected Product Calculation, TDS Sheet & Cost Breakdown */}
      {activeProduct && activeProductForCalc && estimate && (
        <section className="rounded-3xl border-2 border-teal-700/20 bg-white p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left: Product & Official TDS Summary */}
            <div className="flex-1 space-y-4">
              <div className="flex items-start gap-4">
                {activeProduct.imageUrl && (
                  <img
                    src={activeProduct.imageUrl}
                    alt={activeProduct.name}
                    className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeRanked === bestRecommendation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <Award className="h-3.5 w-3.5" />
                        Recommended Best Product
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <Shield className="h-3 w-3" />
                      {activeProduct.warrantyYears}-Year Warranty
                    </span>
                    {activeProduct.tds?.skuCodes && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                        SKU: {activeProduct.tds.skuCodes}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    {activeProduct.name}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {activeProduct.recommendedFor}
                  </p>
                </div>
              </div>

              {/* Official TDS Technical Box */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    <FileText className="h-4 w-4 text-teal-700" />
                    Technical Data Sheet (TDS) Summary
                  </span>
                  {activeProduct.tds?.tdsUrl ? (
                    <a
                      href={activeProduct.tds.tdsUrl}
                      target={activeProduct.tds.tdsUrl.startsWith("data:") ? undefined : "_blank"}
                      rel={activeProduct.tds.tdsUrl.startsWith("data:") ? undefined : "noopener noreferrer"}
                      download={activeProduct.tds.tdsUrl.startsWith("data:") ? (activeProduct.tds.tdsFileName || `${activeProduct.name}-TDS.pdf`) : undefined}
                      className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-teal-800 transition"
                    >
                      {activeProduct.tds.tdsFileName ? `Download TDS (${activeProduct.tds.tdsFileName})` : "View Official TDS"}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">
                      Standard Manufacturer TDS
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-white p-2.5 border border-slate-100">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Chemistry / System
                    </span>
                    <span className="font-semibold text-slate-800">
                      {activeProduct.tds?.chemistry ?? activeProduct.specs[0]}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-slate-100">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      TDS Coverage &amp; Coats
                    </span>
                    <span className="font-semibold text-slate-800">
                      {activeProductForCalc.coveragePerUnit}{" "}
                      {activeProductForCalc.coverageUnit} /{" "}
                      {activeProductForCalc.unit} (
                      {activeProduct.tds?.recommendedCoats ?? 2} coats)
                    </span>
                  </div>
                  {activeProduct.tds?.curingTime && (
                    <div className="rounded-xl bg-white p-2.5 border border-slate-100">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        Curing &amp; Recoat Time
                      </span>
                      <span className="font-semibold text-slate-800">
                        {activeProduct.tds.curingTime}
                      </span>
                    </div>
                  )}
                  {(activeProduct.tds?.dryFilmThickness ||
                    activeProduct.tds?.elongation) && (
                    <div className="rounded-xl bg-white p-2.5 border border-slate-100">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        Film Thickness / Elongation
                      </span>
                      <span className="font-semibold text-slate-800">
                        {[
                          activeProduct.tds?.dryFilmThickness,
                          activeProduct.tds?.elongation
                            ? `Elongation ${activeProduct.tds.elongation}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    </div>
                  )}
                </div>

                {activeProduct.tds?.systemFitNotes && (
                  <p className="text-xs font-medium text-teal-900 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2">
                    <Layers className="inline h-3.5 w-3.5 mr-1.5 text-teal-700" />
                    {activeProduct.tds.systemFitNotes}
                  </p>
                )}

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {activeProduct.specs.map((spec) => (
                    <li
                      key={spec}
                      className="flex items-start gap-1.5 text-xs text-slate-600"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 mt-0.5" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right: Pack Size Selector, Product Count & Cost Breakdown */}
            <div className="w-full lg:w-[390px] shrink-0 space-y-4">
              {activeProduct.packVariants &&
                activeProduct.packVariants.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Select Pack Size
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {activeProduct.packVariants.map((variant) => {
                        const isPicked =
                          activeVariant?.packSize === variant.packSize;
                        const unitsForPack = Math.max(
                          1,
                          Math.ceil(
                            effectiveAreaWithWastage /
                              Math.max(1, variant.coveragePerUnit)
                          )
                        );
                        return (
                          <button
                            key={variant.packSize}
                            type="button"
                            onClick={() =>
                              setSelectedPackSize(variant.packSize)
                            }
                            className={cn(
                              "rounded-xl border p-2.5 text-left transition cursor-pointer",
                              isPicked
                                ? "border-teal-700 bg-teal-50 text-teal-900"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold">
                                {variant.packSize}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-teal-700">
                                {unitsForPack}×
                              </span>
                            </div>
                            <span className="block text-[11px] font-mono text-slate-600 mt-0.5">
                              {formatCurrency(variant.priceLkr)} / pack
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Quantity & Cost Summary Card */}
              <div className="rounded-2xl bg-slate-950 text-white p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-teal-300">
                      Products Needed for {effectiveQty.toLocaleString()}{" "}
                      {selectedService.unitLabel}
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-extrabold text-white">
                        {estimate.unitsNeeded}
                      </span>
                      <span className="text-sm font-bold text-teal-200">
                        × {activeProductForCalc.unit}
                      </span>
                    </div>
                  </div>
                  <Package className="h-9 w-9 text-teal-400/80" />
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Unit Price</span>
                    <span className="font-mono font-semibold text-white">
                      {formatCurrency(activeProductForCalc.unitPrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Packs Needed</span>
                    <span className="font-mono font-semibold text-slate-200">
                      {estimate.unitsNeeded} × {activeProductForCalc.unit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm">
                    <span className="font-bold text-white">
                      Est. Total Material Cost
                    </span>
                    <span className="font-mono text-lg font-extrabold text-amber-300">
                      {formatCurrency(estimate.materialCost)}
                    </span>
                  </div>
                </div>

                {/* Visual Coverage Breakdown Bar */}
                {isAreaBased && (() => {
                  const totalProvided =
                    estimate.unitsNeeded *
                    Math.max(1, activeProductForCalc.coveragePerUnit);
                  const neededWithWastage = Math.round(effectiveAreaWithWastage);
                  const usedPct = Math.min(
                    100,
                    Math.round((neededWithWastage / Math.max(1, totalProvided)) * 100)
                  );
                  const buffer = Math.max(0, totalProvided - neededWithWastage);
                  return (
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>
                          Required (incl. {wastagePct}% wastage):{" "}
                          <strong className="text-white">
                            {neededWithWastage.toLocaleString()} {selectedService.unitLabel}
                          </strong>
                        </span>
                        <span className="font-mono text-teal-300 font-bold">
                          +{buffer.toLocaleString()} buffer
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all"
                          style={{ width: `${usedPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>{usedPct}% utilized</span>
                        <span>
                          Total pack coverage: {totalProvided.toLocaleString()}{" "}
                          {activeProductForCalc.coverageUnit}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {topCompany && (
                  <button
                    type="button"
                    onClick={() =>
                      onRequestQuoteWithProduct(
                        topCompany,
                        selectedService.id,
                        activeProductForCalc,
                        effectiveQty
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-teal-500 cursor-pointer"
                  >
                    Request Pro Installation Quote ({topCompany.name})
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Quick Side-by-Side Comparison with Runner-Up Product */}
              {(() => {
                const runnerUp = rankedProducts.find(
                  (r) => r.product.id !== activeProduct.id
                );
                if (!runnerUp) return null;
                const altEst = calculateProjectEstimate(
                  selectedService,
                  runnerUp.product,
                  effectiveQty,
                  wastagePct
                );
                const diff = altEst.materialCost - estimate.materialCost;
                return (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        Compare Runner-Up
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          diff < 0
                            ? "bg-emerald-100 text-emerald-700"
                            : diff > 0
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                        )}
                      >
                        {diff === 0
                          ? "Same cost"
                          : diff < 0
                            ? `Saves ${formatCurrency(Math.abs(diff))}`
                            : `+${formatCurrency(diff)}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {runnerUp.product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {altEst.unitsNeeded} × {runnerUp.product.unit} •{" "}
                          {runnerUp.product.warrantyYears}-yr warranty •{" "}
                          <strong className="text-slate-800">
                            {formatCurrency(altEst.materialCost)}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductId(runnerUp.product.id);
                          setSelectedPackSize("");
                        }}
                        className="shrink-0 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-teal-800 hover:bg-teal-50 cursor-pointer"
                      >
                        Compare
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Step 5: Where to Buy These Products (SealMate Registered Sellers) */}
          <div className="border-t border-slate-100 pt-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Store className="h-4 w-4 text-teal-700" />
                  5. Where to Buy {activeProduct.name} on SealMate
                </h3>
                <p className="text-xs text-slate-500">
                  {productSellers.length > 0
                    ? `${productSellers.length} SealMate ${productSellers.length === 1 ? "seller offers" : "sellers offer"} ${activeProduct.name}. Chat directly or order via Call / WhatsApp.`
                    : `Direct supplier contact for ${activeProduct.supplierName}.`}
                </p>
              </div>

              {productSellers.length > 1 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={sellerQuery}
                    onChange={(e) => setSellerQuery(e.target.value)}
                    placeholder="Search SealMate seller or city..."
                    className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none w-56"
                  />
                </div>
              )}
            </div>

            {productSellers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {filteredSellers.map((seller) => {
                  const dialNumber = seller.whatsappPhone;
                  const waMessage = `Hi ${seller.name}, I used the SealMate Calculator for ${selectedService.name} (${effectiveQty} ${selectedService.unitLabel}). Do you have ${estimate.unitsNeeded} × ${activeProduct.name} (${activeProductForCalc.unit}) in stock?`;
                  return (
                    <div
                      key={seller.id}
                      className={cn(
                        "rounded-2xl border p-3.5 flex flex-col justify-between gap-3",
                        seller.verified
                          ? "border-teal-300 bg-teal-50/40"
                          : "border-slate-200 bg-slate-50/50"
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 line-clamp-1">
                            {seller.name}
                          </span>
                          {seller.verified && (
                            <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                              Verified Seller
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 flex items-start gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-teal-700 mt-0.5" />
                          <span className="line-clamp-2">{seller.city}</span>
                        </p>
                        {seller.tagline && (
                          <p className="text-[11px] text-slate-500 line-clamp-1">
                            {seller.tagline}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onRequestQuoteWithProduct(
                              seller,
                              selectedService.id,
                              activeProductForCalc,
                              effectiveQty
                            )
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <MessageCircle className="h-3 w-3" />
                          Chat on SealMate
                        </button>
                        {dialNumber && (
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`tel:${dialNumber.replace(/\s+/g, "")}`}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-100"
                            >
                              <Phone className="h-3 w-3 text-teal-700" />
                              Call
                            </a>
                            <a
                              href={buildWhatsAppUrl(
                                dialNumber.startsWith("0")
                                  ? `94${dialNumber.replace(/\D/g, "").slice(1)}`
                                  : dialNumber,
                                waMessage
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredSellers.length === 0 && (
                  <div className="col-span-full rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No SealMate sellers matched &ldquo;{sellerQuery}&rdquo;. Try another city or seller name.
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-teal-700" />
                    <span className="text-sm font-extrabold text-slate-900">
                      {activeProduct.supplierName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Location: {activeProduct.supplierLocation ?? "Sri Lanka"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {activeProduct.supplierPhone && (
                    <a
                      href={buildWhatsAppUrl(
                        activeProduct.supplierPhone,
                        `Hi ${activeProduct.supplierName}, I need ${estimate.unitsNeeded} × ${activeProduct.name} (${activeProductForCalc.unit}) for a ${effectiveQty} ${selectedService.unitLabel} ${selectedService.name} project.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Order via WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

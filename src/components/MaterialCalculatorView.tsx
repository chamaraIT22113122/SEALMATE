"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Package,
  Ruler,
  Shield,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ProductTier,
  ServiceCategory,
} from "@/types/buildlink";
import {
  calculateProjectEstimate,
  cn,
  formatCurrency,
  tierBadgeStyles,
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

export function MaterialCalculatorView({
  services,
  products,
  companies,
  initialServiceId,
  initialTier,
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
  const [highlightedTier, setHighlightedTier] = useState<ProductTier>(
    initialTier ?? "standard"
  );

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

  const tieredProducts = useMemo(() => {
    const order: ProductTier[] = ["economy", "standard", "premium"];
    return order
      .map((tier) =>
        products.find((p) => p.serviceId === selectedService.id && p.tier === tier)
      )
      .filter((p): p is ConstructionProduct => Boolean(p));
  }, [products, selectedService.id]);

  const matchedCompanies = useMemo(
    () => companies.filter((c) => c.serviceIds.includes(selectedService.id)),
    [companies, selectedService.id]
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
            <Calculator className="h-6 w-6 text-teal-700" />
            Waterproofing Material &amp; Cost Calculator
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Enter your roof, bathroom, wall, or tank area to calculate exact membrane quantities and compare Economy, Standard &amp; Premium LKR budgets.
          </p>
        </div>
      </div>

      {/* Controls Card */}
      <section className="premium-surface rounded-3xl p-4 sm:p-6 space-y-5">
        {/* Service Picker */}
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
                  onClick={() => {
                    setServiceId(srv.id);
                    if (srv.unitLabel === "points") {
                      setMode("direct");
                      setDirectQty(24);
                    } else if (directQty < 100) {
                      setDirectQty(800);
                    }
                  }}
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

        {/* Dimensions / Quantity */}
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
                      mode === "direct" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    )}
                  >
                    Total Area
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("dimensions")}
                    className={cn(
                      "rounded-md px-2 py-0.5 cursor-pointer",
                      mode === "dimensions" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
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
              3. Overlap &amp; Wastage Buffer: {isAreaBased ? `${wastagePct}%` : "N/A"}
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
              Industry standard is 10% for parapet upturns, corners &amp; double coats.
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-teal-950 p-4 text-white flex flex-col justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
              Calculated Scope
            </span>
            <span className="font-mono num-tabular text-2xl font-bold mt-0.5">
              {effectiveQty.toLocaleString()} {selectedService.unitLabel}
            </span>
            <span className="text-xs text-slate-300 mt-1 num-tabular">
              Avg. Labor Benchmark: {formatCurrency(selectedService.avgLaborRate)} /{" "}
              {selectedService.unitLabel}
            </span>
          </div>
        </div>
      </section>

      {/* 3-Tier Product Comparison Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {tieredProducts.map((product) => {
          const est = calculateProjectEstimate(
            selectedService,
            product,
            effectiveQty,
            wastagePct
          );
          const isHighlighted = highlightedTier === product.tier;
          const topCompany = matchedCompanies[0] ?? companies[0];

          return (
            <article
              key={product.id}
              onClick={() => setHighlightedTier(product.tier)}
              className={cn(
                "flex flex-col justify-between rounded-3xl border-2 bg-white p-5 transition cursor-pointer hover:-translate-y-0.5",
                isHighlighted
                  ? "border-teal-700 shadow-lg shadow-teal-900/10 ring-4 ring-teal-50"
                  : "border-slate-200 hover:border-slate-300 shadow-sm"
              )}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-bold text-slate-700">
                    {product.brand}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Shield className="h-3.5 w-3.5 text-emerald-600" />
                    {product.warrantyYears}-yr warranty
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    {product.brand}
                  </p>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {product.recommendedFor}
                  </p>
                </div>

                {/* Cost Breakdown Box */}
                <div className="rounded-2xl bg-slate-50 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 inline-flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-teal-700" />
                      Quantity Needed
                    </span>
                    <span className="font-mono num-tabular font-bold text-slate-900">
                      {est.unitsNeeded} × {product.unit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Materials Subtotal</span>
                    <span className="font-mono num-tabular font-semibold text-slate-900">
                      {formatCurrency(est.materialCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Estimated Labor</span>
                    <span className="font-mono num-tabular font-semibold text-slate-900">
                      {formatCurrency(est.laborCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm">
                    <span className="font-bold text-slate-900">Est. Total</span>
                    <span className="font-mono num-tabular text-lg font-extrabold text-teal-700">
                      {formatCurrency(est.totalCost)}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5">
                  {product.specs.map((spec) => (
                    <li
                      key={spec}
                      className="flex items-center gap-1.5 text-xs text-slate-600"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      {spec}
                    </li>
                  ))}
                </ul>
              </div>

              {topCompany && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestQuoteWithProduct(
                        topCompany,
                        selectedService.id,
                        product,
                        effectiveQty
                      );
                    }}
                    className={cn(
                      "w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition cursor-pointer",
                      isHighlighted
                        ? "bg-teal-700 text-white hover:bg-teal-800 shadow-xs"
                        : "bg-slate-900 text-white hover:bg-teal-700"
                    )}
                  >
                    Chat with {topCompany.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}

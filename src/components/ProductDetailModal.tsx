"use client";

import {
  Calculator,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ServiceCategory,
} from "@/types/buildlink";
import { cn, formatCurrency, tierBadgeStyles } from "@/lib/utils";
import { ModalShell } from "./ui/ModalShell";

interface ProductDetailModalProps {
  product: ConstructionProduct;
  service?: ServiceCategory;
  matchingCompanies: ConstructionCompany[];
  onClose: () => void;
  onCalculate: (serviceId: string, tier: ConstructionProduct["tier"]) => void;
  onAskCompany: (
    company: ConstructionCompany,
    serviceId: string,
    product: ConstructionProduct
  ) => void;
}

export function ProductDetailModal({
  product,
  service,
  matchingCompanies,
  onClose,
  onCalculate,
  onAskCompany,
}: ProductDetailModalProps) {
  const defaultCompany = matchingCompanies[0];

  return (
    <ModalShell
      ariaLabel={product.name}
      onClose={onClose}
      maxWidthClass="sm:max-w-xl"
    >
      <div>
        {/* Product Hero Image */}
        <div className="relative h-60 sm:h-72 w-full bg-gradient-to-br from-teal-50 via-white to-slate-100 overflow-hidden">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Package className="h-16 w-16" />
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${product.name} details`}
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-700 shadow hover:bg-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-white/95 border border-slate-200 px-3 py-1 text-xs font-extrabold text-slate-800 shadow-xs">
              {product.brand}
            </span>
            {product.inStock && (
              <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-xs">
                In Stock
              </span>
            )}
          </div>
        </div>

        {/* Product Details */}
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                {product.brand} • {service?.name ?? "Construction Material"}
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                {product.name}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono num-tabular text-2xl font-bold text-slate-900 block leading-none">
                {formatCurrency(product.unitPrice)}
              </span>
              <span className="text-xs text-slate-500">per {product.unit}</span>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {product.recommendedFor}
          </p>

          {/* Key Specs Grid */}
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-slate-50 p-3.5 text-xs">
            <div>
              <span className="text-slate-400 font-semibold block">Coverage</span>
              <span className="font-bold text-slate-900">
                {product.coveragePerUnit} {product.coverageUnit}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Warranty</span>
              <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {product.warrantyYears} Years
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Supplier</span>
              <span className="font-bold text-slate-900 inline-flex items-center gap-1 truncate">
                <Store className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                <span className="truncate">{product.supplierName}</span>
              </span>
            </div>
          </div>

          {/* Technical Highlights */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Technical Specifications &amp; TDS
              </h3>
              {product.tds?.tdsUrl && (
                <a
                  href={product.tds.tdsUrl}
                  target={product.tds.tdsUrl.startsWith("data:") ? undefined : "_blank"}
                  rel={product.tds.tdsUrl.startsWith("data:") ? undefined : "noopener noreferrer"}
                  download={product.tds.tdsUrl.startsWith("data:") ? (product.tds.tdsFileName || `${product.name}-TDS.pdf`) : undefined}
                  className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 hover:bg-teal-100"
                >
                  <FileText className="h-3 w-3" />
                  {product.tds.tdsFileName ? "Download TDS" : "Official TDS"}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {product.tds?.chemistry && (
              <p className="text-xs text-slate-700 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                <span className="font-bold">TDS Chemistry:</span> {product.tds.chemistry}
                {product.tds.curingTime ? ` • ${product.tds.curingTime}` : ""}
              </p>
            )}
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {product.specs.map((spec) => (
                <li
                  key={spec}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Verified Installers */}
          {matchingCompanies.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Verified Companies Installing This Product
              </h3>
              <div className="flex flex-wrap gap-2">
                {matchingCompanies.slice(0, 3).map((cmp) => (
                  <button
                    key={cmp.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onAskCompany(cmp, product.serviceId, product);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white pl-1.5 pr-3 py-1 text-xs font-bold text-slate-800 hover:border-orange-400 hover:bg-orange-50 transition cursor-pointer"
                  >
                    <img
                      src={cmp.logoUrl}
                      alt={cmp.name}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                    <span>{cmp.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCalculate(product.serviceId, product.tier);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Calculator className="h-4 w-4 text-teal-700" />
              Calculate Quantity
            </button>
            {defaultCompany && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskCompany(defaultCompany, product.serviceId, product);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 py-2.5 text-sm font-bold text-white shadow-xs transition cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                Ask {defaultCompany.name.split(" ")[0]}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

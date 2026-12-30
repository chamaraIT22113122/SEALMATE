import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ConstructionProduct, ServiceCategory } from "@/types/buildlink";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `LKR ${Math.round(safeAmount).toLocaleString("en-LK")}`;
}

/**
 * Calculates required units (including 10% construction wastage buffer for area-based work),
 * material cost, estimated labor cost, and total project estimate.
 */
export function calculateProjectEstimate(
  service: ServiceCategory,
  product: ConstructionProduct,
  quantityArea: number,
  wastagePct = 10
) {
  const safeQty =
    Number.isFinite(quantityArea) && quantityArea > 0 ? quantityArea : 1;
  const safeWastage =
    Number.isFinite(wastagePct) && wastagePct >= 0 ? wastagePct : 0;
  const safeCoverage =
    Number.isFinite(product.coveragePerUnit) && product.coveragePerUnit > 0
      ? product.coveragePerUnit
      : 1;
  const effectiveArea =
    service.unitLabel === "sq. ft."
      ? safeQty * (1 + safeWastage / 100)
      : safeQty;
  const unitsNeeded = Math.max(1, Math.ceil(effectiveArea / safeCoverage));
  const materialCost = unitsNeeded * (Number.isFinite(product.unitPrice) ? product.unitPrice : 0);
  const laborCost = Math.round(
    safeQty * (Number.isFinite(service.avgLaborRate) ? service.avgLaborRate : 0)
  );
  const totalCost = materialCost + laborCost;

  return {
    unitsNeeded,
    materialCost,
    laborCost,
    totalCost,
    wastageApplied: service.unitLabel === "sq. ft." ? safeWastage : 0,
  };
}

/**
 * 100% Free Click-to-WhatsApp deep link (replaces paid WhatsApp Business API).
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function tierBadgeStyles(tier: "economy" | "standard" | "premium"): string {
  switch (tier) {
    case "economy":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "standard":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "premium":
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

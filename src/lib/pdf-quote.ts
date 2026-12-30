import type { ProjectQuote } from "@/types/buildlink";
import { formatCurrency } from "./utils";

/**
 * 100% free client-side branded PDF quote exporter.
 * Dynamically imports jsPDF on demand to keep initial page bundles lean.
 */
export async function downloadQuotePdf(quote: ProjectQuote): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 44;
  let y = 52;

  // Header bar
  doc.setFillColor(12, 45, 92);
  doc.rect(0, 0, 595, 86, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("SEALMATE", margin, 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(245, 184, 0);
  doc.text("CONNECT • HIRE • BUILD BETTER — VERIFIED QUOTE & SPECIFICATION", margin, 60);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`Quote ID: ${quote.id.toUpperCase()}`, 430, 42);
  doc.text(`Valid Until: ${quote.validUntil}`, 430, 58);

  y = 118;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(quote.title, margin, y);

  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Prepared by: ${quote.companyName}`, margin, y);
  doc.text(`Service Category: ${quote.serviceName}`, 320, y);

  y += 18;
  doc.text(`Estimated Duration: ${quote.estimatedDays} working days`, margin, y);
  doc.text(`Status: ${quote.status.toUpperCase()}`, 320, y);

  y += 28;
  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y - 14, 507, 24, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Item / Specification", margin + 8, y + 2);
  doc.text("Qty", 335, y + 2);
  doc.text("Unit Price", 395, y + 2);
  doc.text("Line Total", 475, y + 2);

  y += 24;
  doc.setFont("helvetica", "normal");

  quote.materials.forEach((item) => {
    const lineTotal = item.quantity * item.unitPrice;
    doc.setTextColor(15, 23, 42);
    doc.text(`${item.productName} (${item.brand} • ${item.tier.toUpperCase()})`, margin + 8, y);
    doc.text(`${item.quantity} ${item.unit}`, 335, y);
    doc.text(formatCurrency(item.unitPrice), 395, y);
    doc.text(formatCurrency(lineTotal), 475, y);
    y += 22;
  });

  // Labor line
  doc.text("Skilled Labor, Surface Prep & Site Supervision", margin + 8, y);
  doc.text("1 Lot", 335, y);
  doc.text(formatCurrency(quote.laborCost), 395, y);
  doc.text(formatCurrency(quote.laborCost), 475, y);
  y += 28;

  // Divider & Grand Total
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, 551, y);
  y += 24;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 118, 110);
  doc.text("TOTAL ESTIMATED INVESTMENT", margin + 8, y);
  doc.text(formatCurrency(quote.totalCost), 465, y);

  y += 42;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Generated via SealMate (100% client-side PDF). Final quantities subject to on-site measurement.",
    margin,
    y
  );

  doc.save(`SealMate-Quote-${quote.id}.pdf`);
}

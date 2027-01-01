"use client";

import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  XCircle,
} from "lucide-react";
import type { ProjectQuote, SiteVisit, UserRole } from "@/types/buildlink";
import { cn, formatCurrency } from "@/lib/utils";
import { downloadQuotePdf } from "@/lib/pdf-quote";

interface QuotesCompareViewProps {
  role: UserRole;
  quotes: ProjectQuote[];
  siteVisits: SiteVisit[];
  onUpdateQuoteStatus: (quoteId: string, status: "accepted" | "declined") => void;
  onUpdateSiteVisitStatus?: (
    visit: SiteVisit,
    status: "confirmed" | "declined" | "completed"
  ) => void;
  onOpenChat: (conversationId: string) => void;
  onNotify?: (message: string, tone?: "success" | "info" | "warning") => void;
}

export function QuotesCompareView({
  role,
  quotes,
  siteVisits,
  onUpdateQuoteStatus,
  onUpdateSiteVisitStatus,
  onOpenChat,
  onNotify,
}: QuotesCompareViewProps) {
  const canDecideQuote = role === "homeowner" || role === "admin";
  const canManageVisit = role === "company" || role === "admin";
  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
          <FileText className="h-6 w-6 text-teal-700" />
          Quotes Comparison &amp; Site Visits
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Compare itemized labor + material quotes side-by-side and export branded PDFs for free.
        </p>
      </div>

      {/* Side-by-Side Quotes Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {quotes.map((quote) => {
          const materialsTotal = quote.materials.reduce(
            (sum, m) => sum + m.quantity * m.unitPrice,
            0
          );

          return (
            <article
              key={quote.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-teal-700">
                      {quote.serviceName} • {quote.id.toUpperCase()}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {quote.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      By <strong>{quote.companyName}</strong> • {quote.createdAt}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase",
                      quote.status === "accepted"
                        ? "bg-emerald-100 text-emerald-700"
                        : quote.status === "declined"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                    )}
                  >
                    {quote.status}
                  </span>
                </div>

                {/* Breakdown */}
                <div className="rounded-xl bg-slate-50 p-3.5 space-y-2 text-xs">
                  {quote.materials.map((m) => (
                    <div
                      key={m.productId}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-700">
                        {m.quantity} × {m.productName} ({m.brand} •{" "}
                        <span className="uppercase">{m.tier}</span>)
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(m.quantity * m.unitPrice)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-slate-600 pt-1 border-t border-slate-200">
                    <span>Materials Subtotal</span>
                    <span className="font-semibold">
                      {formatCurrency(materialsTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Labor &amp; Supervision ({quote.estimatedDays} days)</span>
                    <span className="font-semibold">
                      {formatCurrency(quote.laborCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-extrabold">
                    <span>Grand Total</span>
                    <span className="font-mono num-tabular text-lg text-teal-700">
                      {formatCurrency(quote.totalCost)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> Est. {quote.estimatedDays} days
                  </span>
                  <span>Valid until {quote.validUntil}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={async () => {
                    await downloadQuotePdf(quote);
                    onNotify?.(`Exported PDF for ${quote.id.toUpperCase()}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChat(quote.conversationId)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Open Chat
                </button>
                {quote.status === "pending" && canDecideQuote && (
                  <div className="ml-auto flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQuoteStatus(quote.id, "accepted")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateQuoteStatus(quote.id, "declined")}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Scheduled Site Visits */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-sky-600" />
          Scheduled Site Visits ({siteVisits.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {siteVisits.map((visit) => (
            <div
              key={visit.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">{visit.companyName}</p>
                  <p className="text-slate-600">
                    {visit.date} • {visit.timeSlot}
                  </p>
                  <p className="text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-teal-700" />
                    {visit.address}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                    visit.status === "confirmed"
                      ? "bg-emerald-100 text-emerald-700"
                      : visit.status === "completed"
                        ? "bg-sky-100 text-sky-700"
                        : visit.status === "declined"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                  )}
                >
                  {visit.status}
                </span>
              </div>

              {/* 3-Step Visual Visit Progress Bar */}
              {visit.status !== "declined" && (
                <div className="flex items-center gap-1.5 text-[10px] font-bold">
                  {(["requested", "confirmed", "completed"] as const).map(
                    (step, idx) => {
                      const stepOrder = { requested: 0, confirmed: 1, completed: 2 };
                      const currentIdx = stepOrder[visit.status as keyof typeof stepOrder] ?? 0;
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step} className="flex-1 space-y-1">
                          <div
                            className={cn(
                              "h-1.5 rounded-full transition-colors",
                              reached ? "bg-teal-600" : "bg-slate-200"
                            )}
                          />
                          <span
                            className={cn(
                              "block capitalize",
                              reached ? "text-teal-800" : "text-slate-400"
                            )}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5">
                <button
                  type="button"
                  onClick={() => onOpenChat(visit.conversationId)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Open Chat
                </button>
                {canManageVisit && onUpdateSiteVisitStatus && visit.status === "requested" && (
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateSiteVisitStatus(visit, "confirmed")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSiteVisitStatus(visit, "declined")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                )}
                {canManageVisit && onUpdateSiteVisitStatus && visit.status === "confirmed" && (
                  <button
                    type="button"
                    onClick={() => onUpdateSiteVisitStatus(visit, "completed")}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

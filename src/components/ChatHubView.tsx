"use client";

import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Mic,
  Package,
  Paperclip,
  Send,
  X,
} from "lucide-react";
import type {
  ChatMessage,
  ConstructionCompany,
  ConstructionProduct,
  Conversation,
  ProjectQuote,
  ServiceCategory,
  UserRole,
} from "@/types/buildlink";
import {
  buildWhatsAppUrl,
  cn,
  formatCurrency,
  tierBadgeStyles,
} from "@/lib/utils";
import { compressImageFile } from "@/lib/image-upload";
import { downloadQuotePdf } from "@/lib/pdf-quote";

interface ChatHubViewProps {
  role: UserRole;
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  companies: ConstructionCompany[];
  services: ServiceCategory[];
  products: ConstructionProduct[];
  quotes: ProjectQuote[];
  onSendMessage: (conversationId: string, message: Omit<ChatMessage, "id" | "timestamp">) => void;
  onCreateQuote: (
    conversationId: string,
    payload: {
      title: string;
      laborCost: number;
      estimatedDays: number;
      productId: string;
      quantity: number;
    }
  ) => void;
  onUpdateQuoteStatus: (quoteId: string, status: "accepted" | "declined") => void;
  onBookSiteVisit: (
    conversationId: string,
    visit: { date: string; timeSlot: string; address: string }
  ) => void;
  onWhatsAppClick?: (companyId: string) => void;
}

export function ChatHubView({
  role,
  conversations,
  activeConversationId,
  onSelectConversation,
  companies,
  services,
  products,
  quotes,
  onSendMessage,
  onCreateQuote,
  onUpdateQuoteStatus,
  onBookSiteVisit,
  onWhatsAppClick,
}: ChatHubViewProps) {
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeConversationId));
  const [text, setText] = useState("");
  const [activeToolModal, setActiveToolModal] = useState<
    null | "product_kit" | "quote_builder" | "site_visit"
  >(null);

  // Product kit picker state
  const [selectedKitIds, setSelectedKitIds] = useState<string[]>([]);

  // Quote builder state
  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];
  const activeCompany = companies.find((c) => c.id === activeConv?.companyId);
  const activeService = services.find((s) => s.id === activeConv?.serviceId);
  const serviceProducts = products.filter(
    (p) => p.serviceId === activeConv?.serviceId
  );

  const [quoteTitle, setQuoteTitle] = useState("");
  const [quoteLabor, setQuoteLabor] = useState(420000);
  const [quoteDays, setQuoteDays] = useState(5);
  const [quoteProductId, setQuoteProductId] = useState("");
  const [quoteQty, setQuoteQty] = useState(4);

  // Site visit state (initialized to tomorrow on client to avoid hardcoded stale dates)
  const [visitDate, setVisitDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [visitSlot, setVisitSlot] = useState("10:00 AM - 11:30 AM");
  const [visitAddress, setVisitAddress] = useState(activeConv?.location ?? "Colombo");

  if (!activeConv || !activeCompany) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No conversations yet. Start a project brief from the Marketplace!
      </div>
    );
  }

  const senderRole = role === "company" ? "company" : "homeowner";
  const senderName =
    role === "company" ? activeCompany.name : activeConv.homeownerName;

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(activeConv.id, {
      senderRole,
      senderName,
      type: "text",
      body: text.trim(),
    });
    setText("");
  };

  return (
    <div className="relative -mx-3.5 sm:mx-0 flex h-[calc(100dvh-10.25rem)] md:h-[calc(100dvh-7.25rem)] overflow-hidden rounded-none sm:rounded-2xl border-y sm:border border-slate-200 bg-white shadow-sm">
      {/* Left Pane: Conversation List */}
      <aside
        className={cn(
          "w-full md:w-80 lg:w-96 shrink-0 border-r border-slate-200 flex flex-col bg-slate-50/50",
          mobileShowThread ? "hidden md:flex" : "flex"
        )}
      >
        <div className="border-b border-slate-200 bg-white px-4 py-3.5">
          <h1 className="text-base font-bold text-slate-900">
            Conversations ({conversations.length})
          </h1>
          <p className="text-xs text-slate-500">
            Chat, share product kits, send quotes &amp; book visits
          </p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversations.map((conv) => {
            const cmp = companies.find((c) => c.id === conv.companyId);
            const srv = services.find((s) => s.id === conv.serviceId);
            const isSelected = conv.id === activeConv.id;
            const lastMsg = conv.messages[conv.messages.length - 1];

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  onSelectConversation(conv.id);
                  setMobileShowThread(true);
                }}
                className={cn(
                  "w-full text-left px-4 py-3.5 transition cursor-pointer",
                  isSelected ? "bg-orange-50/80 border-l-4 border-orange-600" : "hover:bg-white"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {role === "company" ? conv.homeownerName : cmp?.name}
                    </p>
                    <p className="text-xs font-medium text-orange-600 truncate">
                      {conv.projectTitle}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {conv.updatedAt}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                  {lastMsg?.body}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {srv?.name} • {conv.stage.replace("_", " ")}
                  </span>
                  {conv.unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[10px] font-bold text-white">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Pane: Active Chat Thread */}
      <section
        className={cn(
          "flex-1 flex flex-col bg-white min-w-0",
          mobileShowThread ? "flex" : "hidden md:flex"
        )}
      >
        {/* Chat Header */}
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 sm:px-5 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileShowThread(false)}
              className="md:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Back to conversations"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {role === "company"
                    ? `${activeConv.homeownerName} — ${activeConv.projectTitle}`
                    : activeCompany.name}
                </h2>
                {activeCompany.verified && (
                  <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {activeService?.name} • {activeConv.areaSqFt}{" "}
                {activeService?.unitLabel} • {activeConv.location}
              </p>
            </div>
          </div>

          <a
            href={buildWhatsAppUrl(
              activeCompany.whatsappPhone,
              `Hi ${activeCompany.name}, following up on my SealMate project "${activeConv.projectTitle}" (${activeConv.areaSqFt} ${activeService?.unitLabel ?? "sq. ft."}).`
            )}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onWhatsAppClick?.(activeCompany.id)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </header>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-50/60">
          {activeConv.messages.map((msg) => {
            const isMine = msg.senderRole === senderRole;
            const linkedQuote = msg.quoteId
              ? quotes.find((q) => q.id === msg.quoteId)
              : undefined;

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col max-w-[92%] sm:max-w-[78%]",
                  isMine ? "ml-auto items-end" : "mr-auto items-start"
                )}
              >
                <span className="mb-1 px-1 text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                  <span>
                    {msg.senderName} • {msg.timestamp}
                  </span>
                  {isMine && (
                    <span
                      className={cn(
                        "text-[10px] font-bold",
                        msg.read !== false ? "text-teal-600" : "text-slate-400"
                      )}
                    >
                      {msg.read !== false ? "✓✓ Seen" : "✓ Sent"}
                    </span>
                  )}
                </span>

                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm shadow-xs space-y-2.5 w-full",
                    isMine
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-800"
                  )}
                >
                  <p className="leading-relaxed">{msg.body}</p>

                  {/* Structured Brief Summary */}
                  {msg.type === "brief" && msg.briefSummary && (
                    <div className="rounded-xl bg-white/10 border border-white/15 p-3 text-xs grid grid-cols-2 gap-2">
                      <div>
                        <span className="opacity-70 block">Service</span>
                        <strong>{msg.briefSummary.serviceName}</strong>
                      </div>
                      <div>
                        <span className="opacity-70 block">Scope</span>
                        <strong>{msg.briefSummary.areaSqFt} units/sq.ft.</strong>
                      </div>
                      <div>
                        <span className="opacity-70 block">Tier</span>
                        <strong className="capitalize">
                          {msg.briefSummary.budgetTier}
                        </strong>
                      </div>
                      <div>
                        <span className="opacity-70 block">Timeline</span>
                        <strong>{msg.briefSummary.timeline}</strong>
                      </div>
                    </div>
                  )}

                  {/* Curated Product Kit */}
                  {msg.type === "product_kit" && msg.productIds && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {msg.productIds.map((pid) => {
                        const p = products.find((item) => item.id === pid);
                        if (!p) return null;
                        return (
                          <div
                            key={p.id}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                {p.brand}
                              </span>
                              <span className="font-bold text-orange-600">
                                {formatCurrency(p.unitPrice)}/{p.unit}
                              </span>
                            </div>
                            <p className="font-bold text-slate-900">{p.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.brand} • {p.warrantyYears}-yr warranty •{" "}
                              {p.coveragePerUnit} {p.coverageUnit}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Itemized Quote Card */}
                  {msg.type === "quote" && linkedQuote && (
                    <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3.5 text-slate-900 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700">
                          <FileText className="h-4 w-4" />
                          Itemized Quote • {linkedQuote.id.toUpperCase()}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                            linkedQuote.status === "accepted"
                              ? "bg-emerald-100 text-emerald-700"
                              : linkedQuote.status === "declined"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-800"
                          )}
                        >
                          {linkedQuote.status}
                        </span>
                      </div>

                      <p className="text-sm font-bold">{linkedQuote.title}</p>

                      <div className="space-y-1 text-xs border-t border-orange-200/70 pt-2">
                        {linkedQuote.materials.map((m) => (
                          <div
                            key={m.productId}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-slate-700">
                              {m.quantity} × {m.productName} ({m.brand})
                            </span>
                            <span className="font-semibold">
                              {formatCurrency(m.quantity * m.unitPrice)}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between text-slate-700">
                          <span>Labor &amp; Site Supervision ({linkedQuote.estimatedDays} days)</span>
                          <span className="font-semibold">
                            {formatCurrency(linkedQuote.laborCost)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-orange-200 pt-1.5 text-sm font-extrabold">
                          <span>Total Estimate</span>
                          <span className="text-orange-600">
                            {formatCurrency(linkedQuote.totalCost)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => downloadQuotePdf(linkedQuote)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF Quote
                        </button>
                        {linkedQuote.status === "pending" && role !== "company" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuoteStatus(linkedQuote.id, "accepted")
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept Quote
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuoteStatus(linkedQuote.id, "declined")
                              }
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Site Visit Card */}
                  {msg.type === "site_visit" && msg.siteVisit && (
                    <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-slate-800 space-y-1">
                      <p className="font-bold text-sky-800 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Site Inspection Scheduled
                      </p>
                      <p>
                        <strong>Date:</strong> {msg.siteVisit.date} ({msg.siteVisit.timeSlot})
                      </p>
                      <p>
                        <strong>Address:</strong> {msg.siteVisit.address}
                      </p>
                    </div>
                  )}

                  {/* Attachment */}
                  {msg.type === "attachment" && msg.attachmentName && (
                    <div className="space-y-2">
                      {msg.attachmentUrl && (
                        <img
                          src={msg.attachmentUrl}
                          alt={msg.attachmentName}
                          className="max-h-56 w-auto rounded-xl object-cover border border-white/20 shadow-xs"
                        />
                      )}
                      <div className="inline-flex items-center gap-2 rounded-lg bg-white/15 border border-slate-200/30 px-3 py-1.5 text-xs font-medium">
                        <Paperclip className="h-3.5 w-3.5" />
                        {msg.attachmentName}
                      </div>
                    </div>
                  )}

                  {/* Voice Note */}
                  {msg.type === "voice_note" && (
                    <div className="flex items-center gap-2.5 rounded-xl bg-orange-500/20 px-3 py-2 text-xs">
                      <Mic className="h-4 w-4 text-orange-400" />
                      <div className="h-1.5 flex-1 rounded-full bg-orange-300/40 overflow-hidden">
                        <div className="h-full w-2/3 bg-orange-400 rounded-full" />
                      </div>
                      <span className="font-mono">
                        0:{String(msg.voiceDurationSec ?? 18).padStart(2, "0")}
                      </span>
                    </div>
                  )}

                  {/* OpenStreetMap Location Pin */}
                  {msg.type === "location" && msg.locationCoords && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${msg.locationCoords.lat}&mlon=${msg.locationCoords.lng}#map=16/${msg.locationCoords.lat}/${msg.locationCoords.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MapPin className="h-4 w-4 text-emerald-600" />
                      <span>
                        Open Site Pin: {msg.locationCoords.label} (OpenStreetMap)
                      </span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Rich Chat Action Bar & Composer */}
        <div className="border-t border-slate-200 bg-white p-2.5 sm:p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedKitIds(serviceProducts.slice(0, 2).map((p) => p.id));
                setActiveToolModal("product_kit");
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 cursor-pointer"
            >
              <Package className="h-3.5 w-3.5 text-orange-600" />
              Suggest Products
            </button>
            {(role === "company" || role === "admin") && products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuoteTitle(`${activeConv.projectTitle} — Official Quote`);
                  setQuoteProductId(
                    serviceProducts[1]?.id ??
                      serviceProducts[0]?.id ??
                      products[0]?.id ??
                      ""
                  );
                  setActiveToolModal("quote_builder");
                }}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-orange-600" />
                Build Quote
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setVisitAddress(activeConv.location);
                setActiveToolModal("site_visit");
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-sky-600" />
              Book Visit
            </button>
            <label className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
              <Paperclip className="h-3.5 w-3.5" />
              Photo/PDF
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  let attachmentUrl: string | undefined;
                  if (file.type.startsWith("image/")) {
                    try {
                      attachmentUrl = await compressImageFile(file, 720, 0.8);
                    } catch {
                      attachmentUrl = undefined;
                    }
                  }
                  onSendMessage(activeConv.id, {
                    senderRole,
                    senderName,
                    type: "attachment",
                    body: attachmentUrl
                      ? "Shared a site photo."
                      : "Shared a site document.",
                    attachmentName: file.name,
                    attachmentUrl,
                  });
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={() =>
                onSendMessage(activeConv.id, {
                  senderRole,
                  senderName,
                  type: "voice_note",
                  body: "Voice note recorded on-site",
                  voiceDurationSec: 22,
                })
              }
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5" />
              Voice Note
            </button>
            <button
              type="button"
              onClick={() =>
                onSendMessage(activeConv.id, {
                  senderRole,
                  senderName,
                  type: "location",
                  body: "Shared project site location pin.",
                  locationCoords: {
                    label: activeConv.location,
                    lat: 6.8941,
                    lng: 79.8886,
                  },
                })
              }
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              Pin Location
            </button>
          </div>

          <form className="flex gap-2" onSubmit={handleTextSubmit}>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message as ${senderName}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Modal: Attach Product Kit */}
      {activeToolModal === "product_kit" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Attach Curated Product Kit
              </h3>
              <button
                type="button"
                onClick={() => setActiveToolModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              {(serviceProducts.length > 0 ? serviceProducts : products.slice(0, 6)).map(
                (prod) => {
                  const checked = selectedKitIds.includes(prod.id);
                  return (
                    <label
                      key={prod.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border p-3 text-xs cursor-pointer",
                        checked
                          ? "border-orange-500 bg-orange-50/50"
                          : "border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedKitIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== prod.id)
                                : [...prev, prod.id]
                            )
                          }
                          className="h-4 w-4 accent-orange-600"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{prod.name}</p>
                          <p className="text-slate-500">
                            {prod.brand} • {prod.tier.toUpperCase()} •{" "}
                            {prod.warrantyYears}-yr warranty
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-orange-600">
                        {formatCurrency(prod.unitPrice)}
                      </span>
                    </label>
                  );
                }
              )}
            </div>
            <button
              type="button"
              disabled={selectedKitIds.length === 0}
              onClick={() => {
                onSendMessage(activeConv.id, {
                  senderRole,
                  senderName,
                  type: "product_kit",
                  body: "Here are the recommended materials from the BuildLink product database for your project:",
                  productIds: selectedKitIds,
                });
                setActiveToolModal(null);
              }}
              className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-50 cursor-pointer"
            >
              Send {selectedKitIds.length} Product(s) to Chat
            </button>
          </div>
        </div>
      )}

      {/* Modal: Quick Itemized Quote Builder */}
      {activeToolModal === "quote_builder" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Quick Itemized Quote Builder
              </h3>
              <button
                type="button"
                onClick={() => setActiveToolModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                onCreateQuote(activeConv.id, {
                  title: quoteTitle || `${activeConv.projectTitle} Quote`,
                  laborCost: quoteLabor,
                  estimatedDays: quoteDays,
                  productId: quoteProductId || products[0].id,
                  quantity: quoteQty,
                });
                setActiveToolModal(null);
              }}
            >
              <label className="block text-xs font-semibold text-slate-700">
                Quote Title
                <input
                  type="text"
                  required
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Primary Material from Database
                <select
                  value={quoteProductId}
                  onChange={(e) => setQuoteProductId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  {(serviceProducts.length > 0 ? serviceProducts : products).map(
                    (p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.tier.toUpperCase()}) — {formatCurrency(p.unitPrice)}/{p.unit}
                      </option>
                    )
                  )}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Material Qty
                  <input
                    type="number"
                    min={1}
                    value={quoteQty}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuoteQty(Number.isFinite(val) && val >= 1 ? Math.floor(val) : 1);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Labor (LKR)
                  <input
                    type="number"
                    min={0}
                    value={quoteLabor}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuoteLabor(Number.isFinite(val) && val >= 0 ? val : 0);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Est. Days
                  <input
                    type="number"
                    min={1}
                    value={quoteDays}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuoteDays(Number.isFinite(val) && val >= 1 ? Math.floor(val) : 1);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 cursor-pointer"
              >
                Send Itemized Quote Card
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Site Visit Scheduler */}
      {activeToolModal === "site_visit" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Schedule On-Site Inspection
              </h3>
              <button
                type="button"
                onClick={() => setActiveToolModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                onBookSiteVisit(activeConv.id, {
                  date: visitDate,
                  timeSlot: visitSlot,
                  address: visitAddress,
                });
                setActiveToolModal(null);
              }}
            >
              <label className="block text-xs font-semibold text-slate-700">
                Inspection Date
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Time Slot
                <select
                  value={visitSlot}
                  onChange={(e) => setVisitSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option>09:00 AM - 10:30 AM</option>
                  <option>10:00 AM - 11:30 AM</option>
                  <option>02:00 PM - 03:30 PM</option>
                  <option>04:00 PM - 05:30 PM</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Site Address
                <input
                  type="text"
                  required
                  value={visitAddress}
                  onChange={(e) => setVisitAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 cursor-pointer"
              >
                Confirm Site Visit Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

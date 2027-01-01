"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  Database,
  DollarSign,
  FolderPlus,
  MessageSquare,
  PackagePlus,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  Conversation,
  LeadStage,
  ProjectQuote,
  ServiceCategory,
  UserRole,
} from "@/types/buildlink";
import { cn, formatCurrency } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isFirebaseConfigured } from "@/lib/firebase";

interface ContractorCrmViewProps {
  role: UserRole;
  conversations: Conversation[];
  companies: ConstructionCompany[];
  products: ConstructionProduct[];
  services: ServiceCategory[];
  quotes: ProjectQuote[];
  onChangeLeadStage: (conversationId: string, stage: LeadStage) => void;
  onOpenChat: (conversationId: string) => void;
  onToggleCompanyVerified: (companyId: string) => void;
  onToggleCompanyFeatured: (companyId: string) => void;
  onToggleProductSponsored: (productId: string) => void;
  onOpenAddProduct?: () => void;
  onOpenAddPortfolio?: () => void;
  onOpenCidaVerification?: () => void;
}

const STAGES: { id: LeadStage; label: string; color: string }[] = [
  { id: "new", label: "New Inquiry", color: "bg-slate-100 text-slate-700" },
  { id: "site_visit", label: "Site Visit", color: "bg-sky-100 text-sky-700" },
  { id: "quoted", label: "Quoted", color: "bg-amber-100 text-amber-800" },
  { id: "won", label: "Won", color: "bg-emerald-100 text-emerald-700" },
  { id: "completed", label: "Completed", color: "bg-indigo-100 text-indigo-700" },
];

export function ContractorCrmView({
  role,
  conversations,
  companies,
  products,
  services,
  quotes,
  onChangeLeadStage,
  onOpenChat,
  onToggleCompanyVerified,
  onToggleCompanyFeatured,
  onToggleProductSponsored,
  onOpenAddProduct,
  onOpenAddPortfolio,
  onOpenCidaVerification,
}: ContractorCrmViewProps) {
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const totalPipelineValue = conversations.reduce(
    (sum, c) => sum + c.budgetEstimate,
    0
  );
  const wonValue = quotes
    .filter((q) => q.status === "accepted")
    .reduce((sum, q) => sum + q.totalCost, 0);
  const totalWhatsAppClicks = companies.reduce(
    (sum, c) => sum + (c.whatsappClicks ?? 0),
    0
  );
  const totalProfileViews = companies.reduce(
    (sum, c) => sum + (c.profileViews ?? 0),
    0
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Pro Lead Analytics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">Profile Views</p>
          <p className="text-xl font-extrabold text-[#0c2d5c] mt-0.5 num-tabular">
            {totalProfileViews}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">Direct Chat Leads</p>
          <p className="text-xl font-extrabold text-teal-700 mt-0.5 num-tabular">
            {conversations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">WhatsApp Clicks</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-0.5 num-tabular">
            {totalWhatsAppClicks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">Won Quotes (LKR)</p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5 num-tabular truncate">
            {formatCurrency(wonValue)}
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-orange-600" />
            {role === "admin"
              ? "Admin Console, Verification & Monetization"
              : "Contractor Lead CRM & Pipeline"}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {role === "admin"
              ? "Verify company licenses, manage featured listings & sponsored products, and monitor database status."
              : "Track homeowner leads from initial brief to completed project."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === "company" && onOpenAddPortfolio && (
            <button
              type="button"
              onClick={onOpenAddPortfolio}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c2d5c] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#092246] transition cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
              Add Portfolio Project
            </button>
          )}
          {onOpenAddProduct && (
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-800 transition cursor-pointer"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Add Product
            </button>
          )}
          {role === "company" && onOpenCidaVerification && (
            <button
              type="button"
              onClick={onOpenCidaVerification}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
              CIDA Verification
            </button>
          )}
          {role === "admin" && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
              <Database className="h-4 w-4 text-orange-600" />
              <span>
                DB Mode:{" "}
                {isFirebaseConfigured()
                  ? "Firebase Cloud Firestore"
                  : isSupabaseConfigured()
                    ? "Supabase Live PostgreSQL"
                    : "Local Demo DB"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Active Leads</span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {conversations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">
            Pipeline Value
          </span>
          <p className="mt-1 text-2xl font-extrabold text-orange-600">
            {formatCurrency(totalPipelineValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">
            Accepted Quotes
          </span>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">
            {formatCurrency(wonValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">
            Catalog Products
          </span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {products.length}
          </p>
        </div>
      </section>

      {/* Lead CRM Pipeline Board */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Lead Pipeline (Drag cards or use stage selector)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {STAGES.map((stage) => {
            const stageLeads = conversations.filter((c) => c.stage === stage.id);
            const isDropTarget = dragOverStage === stage.id;
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== stage.id) setDragOverStage(stage.id);
                }}
                onDragLeave={() => {
                  if (dragOverStage === stage.id) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const leadId =
                    e.dataTransfer.getData("text/plain") || draggingLeadId;
                  if (leadId) {
                    onChangeLeadStage(leadId, stage.id);
                  }
                  setDraggingLeadId(null);
                  setDragOverStage(null);
                }}
                className={cn(
                  "rounded-2xl border p-3 space-y-2.5 transition-colors",
                  isDropTarget
                    ? "border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/20"
                    : "border-slate-200 bg-slate-100/70"
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      stage.color
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {stageLeads.length}
                  </span>
                </div>

                {stageLeads.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-[11px] text-slate-400">
                    {isDropTarget ? "Drop lead here" : "No leads here"}
                  </p>
                ) : (
                  stageLeads.map((lead) => {
                    const srv = services.find((s) => s.id === lead.serviceId);
                    return (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingLeadId(lead.id);
                          e.dataTransfer.setData("text/plain", lead.id);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => {
                          setDraggingLeadId(null);
                          setDragOverStage(null);
                        }}
                        className={cn(
                          "rounded-xl border border-slate-200 bg-white p-3 shadow-xs space-y-2 text-xs cursor-grab active:cursor-grabbing transition",
                          draggingLeadId === lead.id && "opacity-50 ring-2 ring-teal-500"
                        )}
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {lead.projectTitle}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {lead.homeownerName} • {lead.location}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">{srv?.name}</span>
                          <span className="font-bold text-orange-600">
                            {formatCurrency(lead.budgetEstimate)}
                          </span>
                        </div>
                        <select
                          aria-label="Update lead stage"
                          value={lead.stage}
                          onChange={(e) =>
                            onChangeLeadStage(lead.id, e.target.value as LeadStage)
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          {STAGES.map((st) => (
                            <option key={st.id} value={st.id}>
                              Stage: {st.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onOpenChat(lead.id)}
                          className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-600 cursor-pointer"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Open Conversation
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Admin Verification & Monetization Controls (Platform Admin Only) */}
      {role === "admin" && (
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Company Verification &amp; Featured Listings (Monetization)
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {companies.map((cmp) => (
              <div
                key={cmp.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">{cmp.name}</p>
                  <p className="text-[11px] text-slate-500">
                    License: {cmp.licenseNumber} • {cmp.city}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleCompanyVerified(cmp.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer",
                      cmp.verified
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {cmp.verified ? "Verified" : "Verify"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCompanyFeatured(cmp.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer",
                      cmp.featured
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    {cmp.featured ? "Featured" : "Promote"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-orange-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Sponsored Product Placements (Supplier Revenue)
            </h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {products.slice(0, 10).map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{prod.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {prod.brand} • {prod.supplierName} •{" "}
                    {formatCurrency(prod.unitPrice)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleProductSponsored(prod.id)}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer",
                    prod.sponsored
                      ? "bg-orange-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {prod.sponsored ? "Sponsored ★" : "Sponsor"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}

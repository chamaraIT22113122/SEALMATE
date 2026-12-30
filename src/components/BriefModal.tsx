"use client";

import { useState } from "react";
import { Paperclip, Send, X } from "lucide-react";
import { ModalShell } from "./ui/ModalShell";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ProductTier,
  ServiceCategory,
} from "@/types/buildlink";

interface BriefModalProps {
  company: ConstructionCompany;
  services: ServiceCategory[];
  initialServiceId?: string;
  prefillProduct?: ConstructionProduct;
  onClose: () => void;
  onSubmit: (data: {
    companyId: string;
    serviceId: string;
    title: string;
    areaSqFt: number;
    budgetTier: ProductTier;
    timeline: string;
    location: string;
    notes: string;
    attachmentName?: string;
    prefillProductId?: string;
  }) => void;
}

export function BriefModal({
  company,
  services,
  initialServiceId,
  prefillProduct,
  onClose,
  onSubmit,
}: BriefModalProps) {
  const companyServices = services.filter((s) => company.serviceIds.includes(s.id));
  const defaultService =
    initialServiceId ?? companyServices[0]?.id ?? services[0]?.id ?? "";

  const [serviceId, setServiceId] = useState(defaultService);
  const [title, setTitle] = useState(
    prefillProduct
      ? `${prefillProduct.name} Installation`
      : `${services.find((s) => s.id === defaultService)?.name ?? "Construction"} Project`
  );
  const [areaSqFt, setAreaSqFt] = useState(650);
  const [budgetTier, setBudgetTier] = useState<ProductTier>(
    prefillProduct?.tier ?? "standard"
  );
  const [timeline, setTimeline] = useState("Within 2 weeks");
  const [location, setLocation] = useState("Colombo 05");
  const [notes, setNotes] = useState(
    prefillProduct
      ? `Interested in using ${prefillProduct.name} (${prefillProduct.brand}). Please share labor + material quote.`
      : "Looking for a site inspection and itemized quote with recommended materials."
  );
  const [attachmentName, setAttachmentName] = useState<string | undefined>(
    undefined
  );

  const selectedService = services.find((s) => s.id === serviceId);

  return (
    <ModalShell
      ariaLabel="Send Structured Project Brief"
      onClose={onClose}
      maxWidthClass="sm:max-w-lg"
    >
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 backdrop-blur-sm px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              30-Second Project Brief
            </p>
            <h2 className="text-base font-bold text-slate-900">
              Connect with {company.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project brief modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              companyId: company.id,
              serviceId,
              title,
              areaSqFt,
              budgetTier,
              timeline,
              location,
              notes,
              attachmentName,
              prefillProductId: prefillProduct?.id,
            });
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              Service Category
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              Estimated Size ({selectedService?.unitLabel ?? "sq. ft."})
              <input
                type="number"
                min={1}
                value={areaSqFt}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAreaSqFt(Number.isFinite(val) && val >= 1 ? val : 1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-semibold text-slate-700">
            Project Title
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </label>

          <div className="space-y-1">
            <span className="block text-xs font-semibold text-slate-700">
              Preferred Material Tier
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(["economy", "standard", "premium"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setBudgetTier(tier)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                    budgetTier === tier
                      ? "border-orange-600 bg-orange-50 text-orange-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              Timeline
              <select
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              >
                <option>Urgent (This week)</option>
                <option>Within 2 weeks</option>
                <option>Next 30 days</option>
                <option>Planning / Flexible</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              Site Location / City
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-semibold text-slate-700">
            Project Notes
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <Paperclip className="h-4 w-4 text-orange-600" />
              <span>
                {attachmentName
                  ? `Attached: ${attachmentName}`
                  : "Attach site photo or floor plan (PDF/JPG)"}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) =>
                  setAttachmentName(e.target.files?.[0]?.name ?? undefined)
                }
              />
            </label>
            {attachmentName && (
              <button
                type="button"
                onClick={() => setAttachmentName(undefined)}
                className="text-xs text-rose-600 hover:underline cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Send Brief &amp; Start Chat
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

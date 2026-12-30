"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, MapPin, Send, Sparkles, X } from "lucide-react";
import type { ProductTier, ServiceCategory } from "@/types/buildlink";
import {
  getDistrictById,
  SRI_LANKA_DISTRICTS,
} from "@/data/sri-lanka-locations";
import { ModalShell } from "@/components/ui/ModalShell";

export interface MultiQuotePayload {
  serviceId: string;
  title: string;
  districtId: string;
  city: string;
  areaSqFt: number;
  budgetTier: ProductTier;
  timeline: string;
  phone: string;
  notes: string;
  publishToFeed: boolean;
}

interface MultiQuoteRequestModalProps {
  services: ServiceCategory[];
  defaultPhone?: string;
  defaultCity?: string;
  onClose: () => void;
  onSubmit: (payload: MultiQuotePayload) => void;
}

export function MultiQuoteRequestModal({
  services,
  defaultPhone = "+94 77 ",
  defaultCity = "Colombo 05",
  onClose,
  onSubmit,
}: MultiQuoteRequestModalProps) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [districtId, setDistrictId] = useState("colombo");
  const [city, setCity] = useState(defaultCity);
  const [areaSqFt, setAreaSqFt] = useState(750);
  const [budgetTier, setBudgetTier] = useState<ProductTier>("standard");
  const [timeline, setTimeline] = useState("Within 2 weeks");
  const [phone, setPhone] = useState(defaultPhone);
  const [notes, setNotes] = useState("");
  const [publishToFeed, setPublishToFeed] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedDistrict = useMemo(
    () => getDistrictById(districtId) ?? SRI_LANKA_DISTRICTS[0],
    [districtId]
  );
  const selectedService = services.find((s) => s.id === serviceId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Please enter a short project title (e.g., Roof slab leak repair).");
      return;
    }
    if (!notes.trim() || notes.trim().length < 10) {
      setError("Please describe the issue or scope in at least 10 characters.");
      return;
    }
    onSubmit({
      serviceId,
      title: title.trim(),
      districtId,
      city: city.trim() || selectedDistrict.nameEn,
      areaSqFt: Math.max(1, Number.isFinite(areaSqFt) ? areaSqFt : 100),
      budgetTier,
      timeline,
      phone: phone.trim(),
      notes: notes.trim(),
      publishToFeed,
    });
  };

  return (
    <ModalShell
      ariaLabel="Request Free Quotes from Verified Specialists"
      onClose={onClose}
      maxWidthClass="sm:max-w-xl"
    >
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 backdrop-blur-sm px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0c2d5c] text-amber-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Multi-Quote Job Request
              </p>
              <h2 className="text-base font-extrabold text-slate-900">
                Get Free Quotes from Verified Pros
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close request quotes modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="mq-service"
                className="block text-xs font-bold text-slate-700"
              >
                Service Category
              </label>
              <select
                id="mq-service"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="mq-area"
                className="block text-xs font-bold text-slate-700"
              >
                Estimated Area ({selectedService?.unitLabel ?? "sq. ft."})
              </label>
              <input
                id="mq-area"
                type="number"
                min={1}
                value={areaSqFt}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAreaSqFt(Number.isFinite(v) && v >= 1 ? v : 1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mq-title"
              className="block text-xs font-bold text-slate-700"
            >
              Project Title
            </label>
            <input
              id="mq-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 2nd floor flat roof slab PU waterproofing (850 sq.ft)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="mq-district"
                className="flex items-center gap-1 text-xs font-bold text-slate-700"
              >
                <MapPin className="h-3.5 w-3.5 text-teal-700" />
                District
              </label>
              <select
                id="mq-district"
                value={districtId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDistrictId(nextId);
                  const d = getDistrictById(nextId);
                  if (d?.cities[0]) setCity(d.cities[0]);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="mq-city"
                className="block text-xs font-bold text-slate-700"
              >
                City / Town
              </label>
              <select
                id="mq-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {!selectedDistrict.cities.includes(city) && city && (
                  <option value={city}>{city}</option>
                )}
                {selectedDistrict.cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="mq-tier"
                className="block text-xs font-bold text-slate-700"
              >
                Material Tier
              </label>
              <select
                id="mq-tier"
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as ProductTier)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="economy">Economy</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="mq-timeline"
                className="block text-xs font-bold text-slate-700"
              >
                Target Timeline
              </label>
              <select
                id="mq-timeline"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option>Urgent (This week)</option>
                <option>Within 2 weeks</option>
                <option>Within 1 month</option>
                <option>Planning / Flexible</option>
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="mq-phone"
                className="block text-xs font-bold text-slate-700"
              >
                Phone / WhatsApp
              </label>
              <input
                id="mq-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mq-notes"
              className="block text-xs font-bold text-slate-700"
            >
              Project Details &amp; Symptoms
            </label>
            <textarea
              id="mq-notes"
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe leaks, cracks, current surface (concrete/tiles), and preferred inspection days..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={publishToFeed}
              onChange={(e) => setPublishToFeed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            <span>
              <strong className="text-slate-900">
                Also publish to the SealMate Community Feed
              </strong>{" "}
              so nearby verified specialists can comment and send competitive quotes.
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#0c2d5c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#092246] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5 text-amber-400" />
              Request Quotes
              <CheckCircle2 className="h-3.5 w-3.5 hidden sm:inline" />
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

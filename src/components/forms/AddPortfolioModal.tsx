"use client";

import { useState } from "react";
import { FolderPlus, ImagePlus, X } from "lucide-react";
import type { PortfolioItem, ServiceCategory } from "@/types/buildlink";
import { compressImageFile } from "@/lib/image-upload";
import { ModalShell } from "@/components/ui/ModalShell";

const PROJECT_IMAGE_PRESETS = [
  { label: "Roof Slab Waterproofing", url: "/images/projects/waterproofing.jpg" },
  { label: "Bathroom / Porcelain Tiling", url: "/images/projects/porcelain-tiling.jpg" },
  { label: "Kitchen & Wet Area Remodel", url: "/images/projects/kitchen-remodel.jpg" },
  { label: "Terrace / Rooftop Solar Prep", url: "/images/projects/solar-electrical.jpg" },
];

interface AddPortfolioModalProps {
  companyName: string;
  services: ServiceCategory[];
  onClose: () => void;
  onSubmit: (item: Omit<PortfolioItem, "id">) => void;
}

export function AddPortfolioModal({
  companyName,
  services,
  onClose,
  onSubmit,
}: AddPortfolioModalProps) {
  const [title, setTitle] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [location, setLocation] = useState("Colombo 05");
  const [durationDays, setDurationDays] = useState(5);
  const [budgetLkr, setBudgetLkr] = useState(480000);
  const [areaSqFt, setAreaSqFt] = useState(900);
  const [surfaceType, setSurfaceType] = useState("Reinforced Concrete Slab");
  const [warrantyLabel, setWarrantyLabel] = useState("10-Year Written Warranty");
  const [testResult, setTestResult] = useState("Passed 48h Ponding Flood Test");
  const [beforeSummary, setBeforeSummary] = useState("");
  const [afterSummary, setAfterSummary] = useState("");
  const [imageUrl, setImageUrl] = useState(PROJECT_IMAGE_PRESETS[0].url);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !beforeSummary.trim() || !afterSummary.trim()) {
      setError("Please fill in the project title, before summary, and after summary.");
      return;
    }
    onSubmit({
      title: title.trim(),
      serviceId,
      location: location.trim() || "Colombo",
      durationDays: Math.max(1, Number.isFinite(durationDays) ? Math.floor(durationDays) : 3),
      budgetUsd: Math.max(1000, Number.isFinite(budgetLkr) ? budgetLkr : 150000),
      areaSqFt: Math.max(10, Number.isFinite(areaSqFt) ? areaSqFt : 500),
      surfaceType: surfaceType.trim() || "Concrete",
      warrantyLabel: warrantyLabel.trim() || "5-Year Warranty",
      testResult: testResult.trim() || "Flood Test Passed",
      beforeSummary: beforeSummary.trim(),
      afterSummary: afterSummary.trim(),
      productsUsed: [],
      accentGradient: "from-teal-700 to-slate-900",
      imageUrl,
    });
  };

  return (
    <ModalShell
      ariaLabel="Add Portfolio Project"
      onClose={onClose}
      maxWidthClass="sm:max-w-xl"
    >
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 backdrop-blur-sm px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0c2d5c] text-amber-400">
              <FolderPlus className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Company Portfolio Showcase
              </p>
              <h2 className="text-base font-extrabold text-slate-900">
                Add Completed Project — {companyName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add portfolio modal"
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

          <div className="space-y-1">
            <label htmlFor="pf-title" className="block text-xs font-bold text-slate-700">
              Project Title
            </label>
            <input
              id="pf-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Nawala Luxury Villa Rooftop PU Membrane"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="pf-service" className="block text-xs font-bold text-slate-700">
                Service Category
              </label>
              <select
                id="pf-service"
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
              <label htmlFor="pf-location" className="block text-xs font-bold text-slate-700">
                Location
              </label>
              <input
                id="pf-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Colombo 05"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="pf-area" className="block text-xs font-bold text-slate-700">
                Area (sq. ft.)
              </label>
              <input
                id="pf-area"
                type="number"
                min={10}
                value={areaSqFt}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAreaSqFt(Number.isFinite(v) && v >= 10 ? v : 10);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pf-days" className="block text-xs font-bold text-slate-700">
                Days
              </label>
              <input
                id="pf-days"
                type="number"
                min={1}
                value={durationDays}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDurationDays(Number.isFinite(v) && v >= 1 ? v : 1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pf-budget" className="block text-xs font-bold text-slate-700">
                Budget (LKR)
              </label>
              <input
                id="pf-budget"
                type="number"
                min={1000}
                value={budgetLkr}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setBudgetLkr(Number.isFinite(v) && v >= 0 ? v : 0);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="pf-before" className="block text-xs font-bold text-slate-700">
                Before Condition
              </label>
              <textarea
                id="pf-before"
                rows={2}
                required
                value={beforeSummary}
                onChange={(e) => setBeforeSummary(e.target.value)}
                placeholder="Hairline cracks, ponding water, and damp ceiling stains."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pf-after" className="block text-xs font-bold text-slate-700">
                After Result
              </label>
              <textarea
                id="pf-after"
                rows={2}
                required
                value={afterSummary}
                onChange={(e) => setAfterSummary(e.target.value)}
                placeholder="2-coat elastomeric PU membrane with fiber mesh; zero seepage."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="pf-surface" className="block text-xs font-bold text-slate-700">
                Surface Type
              </label>
              <input
                id="pf-surface"
                type="text"
                value={surfaceType}
                onChange={(e) => setSurfaceType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pf-warranty" className="block text-xs font-bold text-slate-700">
                Warranty
              </label>
              <input
                id="pf-warranty"
                type="text"
                value={warrantyLabel}
                onChange={(e) => setWarrantyLabel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pf-img" className="block text-xs font-bold text-slate-700">
                Showcase Photo
              </label>
              <div className="flex items-center gap-1.5">
                <label className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[#0c2d5c] px-2.5 py-2 text-[11px] font-bold text-white hover:bg-[#092246] cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFile(file, 840, 0.82);
                        setImageUrl(dataUrl);
                      } catch {
                        setError("Please select a valid image file.");
                      }
                    }}
                    className="sr-only"
                  />
                </label>
                <select
                  id="pf-img"
                  value={imageUrl.startsWith("data:") ? "custom" : imageUrl}
                  onChange={(e) => {
                    if (e.target.value !== "custom") setImageUrl(e.target.value);
                  }}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  {imageUrl.startsWith("data:") && (
                    <option value="custom">Uploaded photo</option>
                  )}
                  {PROJECT_IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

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
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#092246] cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
              Publish Showcase
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

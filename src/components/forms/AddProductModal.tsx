"use client";

import { useState } from "react";
import { ImagePlus, PackagePlus, X } from "lucide-react";
import type {
  ConstructionProduct,
  ProductTier,
  ServiceCategory,
} from "@/types/buildlink";
import { compressImageFile } from "@/lib/image-upload";
import { ModalShell } from "@/components/ui/ModalShell";

const PRODUCT_IMAGE_PRESETS = [
  { label: "Waterproofing Membrane", url: "/images/products/product-waterproof.jpg" },
  { label: "Exterior Coating / Paint", url: "/images/products/product-paint.jpg" },
  { label: "Tile Adhesive & Grout", url: "/images/products/product-tiles.jpg" },
  { label: "Electrical / Utility", url: "/images/products/product-electrical.jpg" },
];

interface AddProductModalProps {
  services: ServiceCategory[];
  defaultSupplierName?: string;
  canSponsor?: boolean;
  onClose: () => void;
  onSubmit: (product: Omit<ConstructionProduct, "id">) => void;
}

export function AddProductModal({
  services,
  defaultSupplierName = "",
  canSponsor = false,
  onClose,
  onSubmit,
}: AddProductModalProps) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [supplierName, setSupplierName] = useState(defaultSupplierName);
  const [tier, setTier] = useState<ProductTier>("standard");
  const [unit, setUnit] = useState("20L Pail");
  const [unitPrice, setUnitPrice] = useState(28500);
  const [coveragePerUnit, setCoveragePerUnit] = useState(120);
  const [coverageUnit, setCoverageUnit] = useState("sq. ft.");
  const [warrantyYears, setWarrantyYears] = useState(7);
  const [recommendedFor, setRecommendedFor] = useState("");
  const [specsText, setSpecsText] = useState(
    "UV-resistant elastomeric film\nCrack-bridging up to 2mm\nLow-VOC tropical grade"
  );
  const [imageUrl, setImageUrl] = useState(PRODUCT_IMAGE_PRESETS[0].url);
  const [inStock, setInStock] = useState(true);
  const [sponsored, setSponsored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !brand.trim()) {
      setError("Product name and brand are required.");
      return;
    }
    const specs = specsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    onSubmit({
      serviceId,
      name: name.trim(),
      brand: brand.trim(),
      supplierName: supplierName.trim() || "SealMate Verified Supplier",
      tier,
      unit: unit.trim() || "Unit",
      unitPrice: Math.max(100, Number.isFinite(unitPrice) ? unitPrice : 1000),
      coveragePerUnit: Math.max(
        1,
        Number.isFinite(coveragePerUnit) ? coveragePerUnit : 100
      ),
      coverageUnit: coverageUnit.trim() || "sq. ft.",
      warrantyYears: Math.max(
        1,
        Number.isFinite(warrantyYears) ? Math.floor(warrantyYears) : 5
      ),
      recommendedFor:
        recommendedFor.trim() || "Flat roofs, balconies, and wet areas",
      specs: specs.length > 0 ? specs : ["Verified commercial-grade specification"],
      inStock,
      sponsored: canSponsor ? sponsored : false,
      imageUrl,
    });
  };

  return (
    <ModalShell
      ariaLabel="Add Product to Catalog"
      onClose={onClose}
      maxWidthClass="sm:max-w-xl"
    >
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 backdrop-blur-sm px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <PackagePlus className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Product Catalog Form
              </p>
              <h2 className="text-base font-extrabold text-slate-900">
                Add Waterproofing Material / Product
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add product modal"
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
              <label htmlFor="prod-name" className="block text-xs font-bold text-slate-700">
                Product Name
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., SikaFill-300 Elastomeric PU"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-brand" className="block text-xs font-bold text-slate-700">
                Brand / Manufacturer
              </label>
              <input
                id="prod-brand"
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Sika, Fosroc, Mapei, Dr. Fixit"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="prod-service" className="block text-xs font-bold text-slate-700">
                Service Category
              </label>
              <select
                id="prod-service"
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
              <label htmlFor="prod-supplier" className="block text-xs font-bold text-slate-700">
                Supplier Name
              </label>
              <input
                id="prod-supplier"
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Colombo Hardware Hub"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="prod-price" className="block text-xs font-bold text-slate-700">
                Price (LKR)
              </label>
              <input
                id="prod-price"
                type="number"
                min={100}
                value={unitPrice}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setUnitPrice(Number.isFinite(v) && v >= 0 ? v : 0);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-unit" className="block text-xs font-bold text-slate-700">
                Pack Unit
              </label>
              <input
                id="prod-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="20L Pail"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-cov" className="block text-xs font-bold text-slate-700">
                Coverage
              </label>
              <input
                id="prod-cov"
                type="number"
                min={1}
                value={coveragePerUnit}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setCoveragePerUnit(Number.isFinite(v) && v >= 1 ? v : 1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-warranty" className="block text-xs font-bold text-slate-700">
                Warranty (Yrs)
              </label>
              <input
                id="prod-warranty"
                type="number"
                min={1}
                max={25}
                value={warrantyYears}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setWarrantyYears(Number.isFinite(v) && v >= 1 ? v : 1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="prod-rec" className="block text-xs font-bold text-slate-700">
                Recommended For
              </label>
              <input
                id="prod-rec"
                type="text"
                value={recommendedFor}
                onChange={(e) => setRecommendedFor(e.target.value)}
                placeholder="e.g., Exposed concrete roof slabs & terraces"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-img" className="block text-xs font-bold text-slate-700">
                Product Photo (Upload or Preset)
              </label>
              <div className="flex items-center gap-2">
                <label className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0c2d5c] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#092246] cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFile(file, 720, 0.82);
                        setImageUrl(dataUrl);
                      } catch {
                        setError("Please select a valid image file.");
                      }
                    }}
                    className="sr-only"
                  />
                </label>
                <select
                  id="prod-img"
                  value={imageUrl.startsWith("data:") ? "custom" : imageUrl}
                  onChange={(e) => {
                    if (e.target.value !== "custom") setImageUrl(e.target.value);
                  }}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  {imageUrl.startsWith("data:") && (
                    <option value="custom">Uploaded custom photo</option>
                  )}
                  {PRODUCT_IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prod-specs" className="block text-xs font-bold text-slate-700">
              Technical Specifications (one per line)
            </label>
            <textarea
              id="prod-specs"
              rows={3}
              value={specsText}
              onChange={(e) => setSpecsText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              In Stock &amp; Available
            </label>

            {canSponsor && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sponsored}
                  onChange={(e) => setSponsored(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                />
                Mark as Sponsored Placement
              </label>
            )}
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
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Add to Catalog
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

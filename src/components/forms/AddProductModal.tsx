"use client";

import { useState } from "react";
import { FileText, FileUp, ImagePlus, PackagePlus, Trash2, X } from "lucide-react";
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
  defaultSupplierPhone?: string;
  defaultSupplierLocation?: string;
  defaultCompanyId?: string;
  addedByAccountId?: string;
  canSponsor?: boolean;
  onClose: () => void;
  onSubmit: (product: Omit<ConstructionProduct, "id">) => void;
}

export function AddProductModal({
  services,
  defaultSupplierName = "",
  defaultSupplierPhone = "",
  defaultSupplierLocation = "",
  defaultCompanyId,
  addedByAccountId,
  canSponsor = false,
  onClose,
  onSubmit,
}: AddProductModalProps) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [supplierName, setSupplierName] = useState(defaultSupplierName);
  const [supplierPhone, setSupplierPhone] = useState(defaultSupplierPhone);
  const [supplierLocation, setSupplierLocation] = useState(
    defaultSupplierLocation
  );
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
  // TDS fields
  const [tdsUrl, setTdsUrl] = useState("");
  const [tdsFileName, setTdsFileName] = useState("");
  const [tdsChemistry, setTdsChemistry] = useState(
    "Acrylic Elastomeric Waterproofing Membrane"
  );
  const [tdsCoats, setTdsCoats] = useState(2);
  const [tdsCuringTime, setTdsCuringTime] = useState(
    "4–6 hrs recoat • 48 hrs full cure"
  );
  const [tdsUvResistant, setTdsUvResistant] = useState(true);
  const [tdsPotableSafe, setTdsPotableSafe] = useState(false);
  const [tdsNegativePressure, setTdsNegativePressure] = useState(false);
  const [extraSystemIds, setExtraSystemIds] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState(PRODUCT_IMAGE_PRESETS[0].url);
  const [inStock, setInStock] = useState(true);
  const [sponsored, setSponsored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleExtraSystem = (id: string) => {
    setExtraSystemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !brand.trim()) {
      setError("Product name and brand are required.");
      return;
    }
    if (!tdsChemistry.trim()) {
      setError("TDS Chemistry / System Type is required for calculator recommendations.");
      return;
    }
    const specs = specsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const suitableSystemIds = Array.from(
      new Set([serviceId, ...extraSystemIds].filter(Boolean))
    );
    onSubmit({
      serviceId,
      name: name.trim(),
      brand: brand.trim(),
      supplierName: supplierName.trim() || "SealMate Verified Supplier",
      supplierPhone: supplierPhone.trim() || undefined,
      supplierLocation: supplierLocation.trim() || undefined,
      companyId: defaultCompanyId,
      addedByAccountId,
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
      tds: {
        tdsUrl: tdsUrl.trim() || undefined,
        tdsFileName: tdsFileName || undefined,
        chemistry: tdsChemistry.trim(),
        recommendedCoats: Math.max(1, Math.min(5, Math.floor(tdsCoats) || 2)),
        curingTime: tdsCuringTime.trim() || undefined,
        uvResistant: tdsUvResistant,
        potableWaterSafe: tdsPotableSafe,
        negativePressureRated: tdsNegativePressure,
        suitableSystemIds,
      },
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
                placeholder="e.g., MEGAKEM Megaproof Ultra"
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
                placeholder="e.g., MEGAKEM"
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

          {/* TDS & Store Info */}
          <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
              <FileText className="h-3.5 w-3.5" />
              Technical Data Sheet (TDS) — Used by Calculator
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="prod-tds-chem" className="block text-xs font-bold text-slate-700">
                  TDS Chemistry / System Type *
                </label>
                <input
                  id="prod-tds-chem"
                  type="text"
                  required
                  value={tdsChemistry}
                  onChange={(e) => setTdsChemistry(e.target.value)}
                  placeholder="e.g., 2K Polymer Cementitious Slurry"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prod-tds-url" className="block text-xs font-bold text-slate-700">
                  Attach TDS (Upload PDF or Paste Link)
                </label>
                <div className="flex items-center gap-2">
                  <label className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer">
                    <FileUp className="h-3.5 w-3.5" />
                    Upload TDS
                    <input
                      type="file"
                      accept=".pdf,application/pdf,image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          setError("TDS file must be under 2 MB (or paste a Google Drive / web PDF link instead).");
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setTdsUrl(reader.result);
                            setTdsFileName(file.name);
                            setError(null);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="sr-only"
                    />
                  </label>
                  {tdsFileName ? (
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-white px-3 py-1.5 text-xs text-teal-900">
                      <span className="truncate font-semibold">{tdsFileName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setTdsFileName("");
                          setTdsUrl("");
                        }}
                        aria-label="Remove uploaded TDS file"
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <input
                      id="prod-tds-url"
                      type="url"
                      value={tdsUrl}
                      onChange={(e) => setTdsUrl(e.target.value)}
                      placeholder="https://.../product-tds.pdf"
                      className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="prod-tds-coats" className="block text-xs font-bold text-slate-700">
                  Recommended Coats
                </label>
                <input
                  id="prod-tds-coats"
                  type="number"
                  min={1}
                  max={5}
                  value={tdsCoats}
                  onChange={(e) => setTdsCoats(Number(e.target.value) || 2)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="prod-tds-cure" className="block text-xs font-bold text-slate-700">
                  Curing / Recoat Time
                </label>
                <input
                  id="prod-tds-cure"
                  type="text"
                  value={tdsCuringTime}
                  onChange={(e) => setTdsCuringTime(e.target.value)}
                  placeholder="4–6 hrs recoat • 48 hrs flood test"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tdsUvResistant}
                  onChange={(e) => setTdsUvResistant(e.target.checked)}
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                UV Resistant (Roofs/Terraces)
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tdsPotableSafe}
                  onChange={(e) => setTdsPotableSafe(e.target.checked)}
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                Potable Water Safe (Tanks)
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tdsNegativePressure}
                  onChange={(e) => setTdsNegativePressure(e.target.checked)}
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                Negative Pressure Rated (Basements)
              </label>
            </div>
            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-slate-600">
                Also Suitable For (TDS-Approved Systems):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {services
                  .filter((s) => s.id !== serviceId)
                  .map((s) => {
                    const active = extraSystemIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleExtraSystem(s.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? "border-teal-700 bg-teal-700 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label htmlFor="prod-sup-phone" className="block text-xs font-bold text-slate-700">
                  Where to Buy — Phone / WhatsApp
                </label>
                <input
                  id="prod-sup-phone"
                  type="text"
                  value={supplierPhone}
                  onChange={(e) => setSupplierPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prod-sup-loc" className="block text-xs font-bold text-slate-700">
                  Store / Outlet Location
                </label>
                <input
                  id="prod-sup-loc"
                  type="text"
                  value={supplierLocation}
                  onChange={(e) => setSupplierLocation(e.target.value)}
                  placeholder="Colombo / Nawala / Kandy"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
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

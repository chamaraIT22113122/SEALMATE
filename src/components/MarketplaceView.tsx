"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Bell,
  Calculator,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  MaintenanceReminder,
  ProductTier,
  ServiceCategory,
} from "@/types/buildlink";
import { buildWhatsAppUrl, cn, formatCurrency, tierBadgeStyles } from "@/lib/utils";
import { getServiceLabel, UI_COPY, type Language } from "@/lib/i18n";
import {
  getDistrictById,
  SRI_LANKA_DISTRICTS,
} from "@/data/sri-lanka-locations";
import { ServiceIcon } from "./ServiceIcon";

interface MarketplaceViewProps {
  language?: Language;
  services: ServiceCategory[];
  companies: ConstructionCompany[];
  products: ConstructionProduct[];
  reminders: MaintenanceReminder[];
  followedCompanyIds?: string[];
  onToggleFollow?: (companyId: string) => void;
  externalSearchQuery?: string;
  onToggleReminder: (id: string) => void;
  onOpenCompany: (company: ConstructionCompany) => void;
  onOpenProduct: (product: ConstructionProduct) => void;
  onStartBrief: (company: ConstructionCompany, serviceId?: string, prefillProduct?: ConstructionProduct) => void;
  onOpenCalculator: (serviceId: string, tier?: ProductTier) => void;
  onOpenAssistant: () => void;
  onOpenMultiQuote?: () => void;
  onOpenAddReminder?: () => void;
  onOpenAddProduct?: () => void;
  canManageCatalog?: boolean;
}

export function MarketplaceView({
  language = "en",
  services,
  companies,
  products,
  reminders,
  followedCompanyIds = [],
  onToggleFollow,
  externalSearchQuery = "",
  onToggleReminder,
  onOpenCompany,
  onOpenProduct,
  onStartBrief,
  onOpenCalculator,
  onOpenAssistant,
  onOpenMultiQuote,
  onOpenAddReminder,
  onOpenAddProduct,
  canManageCatalog = false,
}: MarketplaceViewProps) {
  const t = UI_COPY[language];
  const [selectedServiceId, setSelectedServiceId] = useState<string>("all");
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>("all");
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [offeringFilter, setOfferingFilter] = useState<
    "all" | "products" | "services"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const effectiveSearch = (searchQuery.trim() || externalSearchQuery.trim()).toLowerCase();
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [productTierFilter, setProductTierFilter] = useState<ProductTier | "all">("all");
  const [activeTab, setActiveTab] = useState<
    "companies" | "following" | "products"
  >("companies");

  const followedCompanies = useMemo(
    () => companies.filter((c) => followedCompanyIds.includes(c.id)),
    [companies, followedCompanyIds]
  );

  const activeDistrict = useMemo(
    () =>
      selectedDistrictId !== "all"
        ? getDistrictById(selectedDistrictId)
        : undefined,
    [selectedDistrictId]
  );

  const availableCities = activeDistrict?.cities ?? [];

  const filteredCompanies = useMemo(() => {
    return companies
      .filter((c) => {
        if (offeringFilter === "products" && c.offeringType === "services") {
          return false;
        }
        if (offeringFilter === "services" && c.offeringType === "products") {
          return false;
        }
        if (selectedServiceId !== "all" && !c.serviceIds.includes(selectedServiceId)) {
          return false;
        }
        if (verifiedOnly && !c.verified) return false;
        if (selectedDistrictId !== "all") {
          const coversDistrict =
            c.district === selectedDistrictId ||
            c.serviceDistricts?.includes(selectedDistrictId);
          if (!coversDistrict) return false;
        }
        if (selectedCity !== "all") {
          const targetLower = selectedCity.toLowerCase();
          const shortTarget = targetLower.split(" - ")[0];
          const coversCity =
            c.city.toLowerCase() === targetLower ||
            c.city.toLowerCase().includes(shortTarget) ||
            Boolean(
              c.serviceCities?.some(
                (city) =>
                  city.toLowerCase() === targetLower ||
                  city.toLowerCase().includes(shortTarget)
              )
            );
          if (!coversCity) return false;
        }
        if (effectiveSearch) {
          return (
            c.name.toLowerCase().includes(effectiveSearch) ||
            c.tagline.toLowerCase().includes(effectiveSearch) ||
            c.city.toLowerCase().includes(effectiveSearch) ||
            Boolean(
              c.serviceCities?.some((city) =>
                city.toLowerCase().includes(effectiveSearch)
              )
            )
          );
        }
        return true;
      })
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
  }, [
    companies,
    offeringFilter,
    selectedServiceId,
    verifiedOnly,
    selectedDistrictId,
    selectedCity,
    effectiveSearch,
  ]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedServiceId !== "all" && p.serviceId !== selectedServiceId) return false;
        if (productTierFilter !== "all" && p.tier !== productTierFilter) return false;
        if (effectiveSearch) {
          return (
            p.name.toLowerCase().includes(effectiveSearch) ||
            p.brand.toLowerCase().includes(effectiveSearch) ||
            p.recommendedFor.toLowerCase().includes(effectiveSearch)
          );
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.sponsored)) - Number(Boolean(a.sponsored)));
  }, [products, selectedServiceId, productTierFilter, effectiveSearch]);

  const serviceById = useMemo(
    () => Object.fromEntries(services.map((s) => [s.id, s])),
    [services]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 sm:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 bottom-0 h-40 w-40 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/15 px-3 py-1 text-xs font-semibold text-teal-200 backdrop-blur-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
            {t.discoverBadge}
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
            {t.discoverTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {t.discoverSubtitle}
          </p>

          {/* Search & Quick Tool Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.discoverSearchPlaceholder}
                className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-teal-400 focus:bg-white/15 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {onOpenMultiQuote && (
                <button
                  type="button"
                  onClick={onOpenMultiQuote}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-[#0c2d5c] shadow hover:bg-amber-300 transition cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Start Chat</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAssistant}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-teal-400 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t.aiLeakAdvisor}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenCalculator(
                    selectedServiceId === "all"
                      ? services[0]?.id ?? ""
                      : selectedServiceId
                  )
                }
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              >
                <Calculator className="h-4 w-4" />
                <span>{t.calculateCost}</span>
              </button>
              {canManageCatalog && onOpenAddProduct && (
                <button
                  type="button"
                  onClick={onOpenAddProduct}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Product</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sri Lanka 25-District & City Filter Bar */}
      <section className="premium-surface rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-teal-700" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              {t.filterByLocation}
            </h2>
          </div>
          {(selectedDistrictId !== "all" || selectedCity !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSelectedDistrictId("all");
                setSelectedCity("all");
              }}
              className="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
            >
              {t.resetLocation}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* District Select */}
          <label className="block space-y-1 text-xs font-bold text-slate-600">
            <span>{t.districtLabel}</span>
            <select
              value={selectedDistrictId}
              onChange={(e) => {
                setSelectedDistrictId(e.target.value);
                setSelectedCity("all");
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none cursor-pointer"
            >
              <option value="all">{t.allDistricts}</option>
              {SRI_LANKA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {language === "si"
                    ? `${d.nameSi} (${d.nameEn})`
                    : `${d.nameEn} — ${d.nameSi}`}
                </option>
              ))}
            </select>
          </label>

          {/* City Select (All in District OR specific city) */}
          <label className="block space-y-1 text-xs font-bold text-slate-600">
            <span>{t.cityLabel}</span>
            <select
              value={selectedCity}
              disabled={selectedDistrictId === "all"}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              <option value="all">
                {activeDistrict
                  ? t.allCitiesInDistrict(
                      language === "si"
                        ? activeDistrict.nameSi
                        : activeDistrict.nameEn
                    )
                  : t.allCitiesIslandwide}
              </option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Popular District Quick Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {(
            [
              ["all", language === "si" ? "සියලුම (ශ්‍රී ලංකාව)" : "All Sri Lanka"],
              ["colombo", language === "si" ? "කොළඹ" : "Colombo"],
              ["gampaha", language === "si" ? "ගම්පහ" : "Gampaha"],
              ["kalutara", language === "si" ? "කළුතර" : "Kalutara"],
              ["kandy", language === "si" ? "මහනුවර" : "Kandy"],
              ["galle", language === "si" ? "ගාල්ල" : "Galle"],
              ["kurunegala", language === "si" ? "කුරුණෑගල" : "Kurunegala"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelectedDistrictId(id);
                setSelectedCity("all");
              }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer",
                selectedDistrictId === id
                  ? "border-teal-700 bg-teal-700 text-white shadow-2xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Horizontal Service Categories Strip */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {t.waterproofingSystems}
          </h2>
          <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
            {(
              [
                { id: "all", label: "All Pros" },
                { id: "products", label: "Product Suppliers" },
                { id: "services", label: "Service Contractors" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOfferingFilter(opt.id)}
                className={cn(
                  "rounded-full px-3 py-1 transition cursor-pointer",
                  offeringFilter === opt.id
                    ? "bg-teal-700 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {selectedServiceId !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedServiceId("all")}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedServiceId("all")}
            className={cn(
              "shrink-0 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition cursor-pointer",
              selectedServiceId === "all"
                ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
            )}
          >
            {t.allSystems} ({services.length})
          </button>
          {services.map((service) => {
            const active = selectedServiceId === service.id;
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => setSelectedServiceId(service.id)}
                className={cn(
                  "shrink-0 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition cursor-pointer",
                  active
                    ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
                )}
              >
                <ServiceIcon name={service.icon} className="h-3.5 w-3.5" />
                <span>{getServiceLabel(service.id, service.name, language)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Facebook-style Quick Following Strip */}
      {followedCompanies.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Users className="h-4 w-4 text-teal-700" />
              Following ({followedCompanies.length})
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("following")}
              className="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
            {followedCompanies.map((cmp) => (
              <button
                key={cmp.id}
                type="button"
                onClick={() => onOpenCompany(cmp)}
                className="shrink-0 flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 pl-1.5 pr-3 py-1 hover:border-teal-300 hover:bg-teal-50/60 transition cursor-pointer"
              >
                <img
                  src={cmp.logoUrl}
                  alt={cmp.name}
                  className="h-7 w-7 rounded-full object-cover border border-white shadow-2xs"
                />
                <span className="text-xs font-bold text-slate-800 max-w-[140px] truncate">
                  {cmp.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Switcher: Waterproofing Specialists vs Following vs Membrane Catalog */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div className="inline-flex flex-wrap rounded-full bg-slate-200/70 p-1 gap-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("companies")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer",
              activeTab === "companies"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            {t.waterproofingPros} ({filteredCompanies.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("following")}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer",
              activeTab === "following"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <UserCheck className="h-3.5 w-3.5 text-teal-700" />
            Following ({followedCompanies.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer",
              activeTab === "products"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            {t.membranesProducts} ({filteredProducts.length})
          </button>
        </div>

        {activeTab === "companies" ? (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            {t.verifiedCidaOnly}
          </label>
        ) : null}
      </div>

      {/* Following List Tab (Facebook-style) */}
      {activeTab === "following" && (
        <section className="space-y-4">
          {followedCompanies.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Your Following list is empty
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Follow waterproofing specialists in Discover to keep them in your quick-access list and see their updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("companies")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-5 py-2 text-xs font-bold text-white hover:bg-[#092246] transition cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5 text-amber-400" />
                Explore Specialists
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {followedCompanies.map((company) => (
                <article
                  key={company.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div
                    className={cn(
                      "relative h-20 bg-gradient-to-r p-3 text-white overflow-hidden",
                      company.coverColor
                    )}
                  >
                    {company.coverImageUrl && (
                      <>
                        <img
                          src={company.coverImageUrl}
                          alt={`${company.name} cover`}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-950/35" />
                      </>
                    )}
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={company.logoUrl}
                        alt={company.name}
                        className="h-12 w-12 shrink-0 -mt-8 rounded-2xl border-2 border-white bg-white shadow-md object-cover relative z-10"
                      />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenCompany(company)}
                          className="text-left text-sm font-bold text-slate-900 hover:text-teal-700 truncate block cursor-pointer"
                        >
                          {company.name}
                        </button>
                        <p className="text-xs text-slate-500 truncate">
                          {company.city} • ★ {company.rating}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {company.tagline}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onStartBrief(company, company.serviceIds[0])}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat Now
                      </button>
                      {onToggleFollow && (
                        <button
                          type="button"
                          onClick={() => onToggleFollow(company.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Following
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Companies Grid */}
      {activeTab === "companies" && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCompanies.map((company) => (
            <article
              key={company.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div>
                {/* Cover / Gradient Banner */}
                <div
                  className={cn(
                    "relative h-24 bg-gradient-to-r p-4 text-white overflow-hidden",
                    company.coverColor
                  )}
                >
                  {company.coverImageUrl && (
                    <>
                      <img
                        src={company.coverImageUrl}
                        alt={`${company.name} cover`}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/35" />
                    </>
                  )}
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {company.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                          <TrendingUp className="h-3 w-3" /> Featured Pro
                        </span>
                      )}
                      {company.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-900/50 px-2.5 py-0.5 text-[11px] font-medium">
                          Unverified
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm">
                      <Clock className="h-3 w-3 text-amber-300" />
                      ~{company.responseTimeMins}m reply
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={company.logoUrl}
                      alt={company.name}
                      className="h-12 w-12 shrink-0 -mt-8 rounded-2xl border-2 border-white bg-white shadow-md object-cover relative z-10"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenCompany(company)}
                          className="text-left text-base font-bold text-slate-900 hover:text-orange-600 transition cursor-pointer truncate"
                        >
                          {company.name}
                        </button>
                        <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {company.rating.toFixed(1)}
                          <span className="font-normal text-amber-700">
                            ({company.reviewCount})
                          </span>
                        </div>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                        {company.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {company.city}
                    </span>
                    <span>• {company.yearsExperience} yrs exp</span>
                    {company.offeringType !== "products" && (
                      <span>• {company.completedProjects} jobs</span>
                    )}
                  </div>

                  {/* Offering & Service Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {company.offeringType === "products" ? (
                      <span className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                        Products Supplier
                      </span>
                    ) : (
                      <>
                        {company.offeringType === "services" && (
                          <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                            Services Only
                          </span>
                        )}
                        {company.serviceIds.map((sid) => {
                          const srv = serviceById[sid];
                          if (!srv) return null;
                          return (
                            <span
                              key={sid}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {srv.name}
                            </span>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 p-3">
                <button
                  type="button"
                  onClick={() =>
                    onStartBrief(
                      company,
                      selectedServiceId === "all"
                        ? company.serviceIds[0]
                        : selectedServiceId
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 transition cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Chat Now
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCompany(company)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Portfolio
                </button>
                {onToggleFollow && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(company.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition cursor-pointer",
                      followedCompanyIds.includes(company.id)
                        ? "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                        : "border-slate-200 bg-white text-slate-700 hover:border-[#0c2d5c] hover:text-[#0c2d5c]"
                    )}
                  >
                    {followedCompanyIds.includes(company.id) ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        Follow
                      </>
                    )}
                  </button>
                )}
                <a
                  href={buildWhatsAppUrl(
                    company.whatsappPhone,
                    `Hi ${company.name}, I found you on SealMate and would like to chat about a waterproofing project.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Free Click-to-WhatsApp"
                  className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100 transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Products Grid (3-Tier Suggestions) */}
      {activeTab === "products" && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredProducts.map((product) => {
            const service = serviceById[product.serviceId];
            const matchingCompany =
              companies.find((c) => c.serviceIds.includes(product.serviceId)) ??
              companies[0];

            return (
              <article
                key={product.id}
                onClick={() => onOpenProduct(product)}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition cursor-pointer"
              >
                <div>
                  {product.imageUrl && (
                    <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        <span className="rounded-full bg-white/95 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800 shadow-xs">
                          {product.brand}
                        </span>
                        {product.sponsored && (
                          <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                            Sponsored
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-orange-600">
                          {product.brand} • {service?.name}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                          {product.name}
                        </h3>
                      </div>
                      <span className="text-right shrink-0">
                        <span className="text-lg font-bold text-slate-900">
                          {formatCurrency(product.unitPrice)}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          per {product.unit}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {product.recommendedFor}
                    </p>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                      <div>
                        <span className="text-slate-500 block">Coverage</span>
                        <span className="font-semibold text-slate-800">
                          {product.coveragePerUnit} {product.coverageUnit}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Warranty</span>
                        <span className="font-semibold text-slate-800">
                          {product.warrantyYears} years
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1">
                      {product.specs.slice(0, 2).map((spec) => (
                        <li
                          key={spec}
                          className="flex items-center gap-1.5 text-xs text-slate-600"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 p-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProduct(product);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartBrief(matchingCompany, product.serviceId, product);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat with Pro
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Seasonal Home Maintenance Reminders (Retention Feature) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Seasonal Home Maintenance Reminders
              </h2>
              <p className="text-xs text-slate-500">
                Stay ahead of weather damage and keep your property value high.
              </p>
            </div>
          </div>
          {onOpenAddReminder && (
            <button
              type="button"
              onClick={onOpenAddReminder}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Reminder
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {reminders.map((rem) => (
            <div
              key={rem.id}
              className={cn(
                "rounded-xl border p-3.5 transition",
                rem.completed
                  ? "border-emerald-200 bg-emerald-50/40 opacity-75"
                  : "border-slate-200 bg-slate-50/50"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                    rem.urgency === "high"
                      ? "bg-rose-100 text-rose-700"
                      : rem.urgency === "medium"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-200 text-slate-700"
                  )}
                >
                  {rem.season}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleReminder(rem.id)}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  {rem.completed ? "Done ✓" : "Mark done"}
                </button>
              </div>
              <h3 className="mt-2 text-xs font-bold text-slate-900">
                {rem.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600">{rem.tip}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

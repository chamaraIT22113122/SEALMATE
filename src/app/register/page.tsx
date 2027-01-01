"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  HardHat,
  Loader2,
  MapPin,
  Phone,
  Shield,
  User,
  UserPlus,
} from "lucide-react";
import { AVATAR_GRADIENTS, computeInitials } from "@/data/accounts";
import { SERVICES } from "@/data/dummy-db";
import {
  getDistrictById,
  SRI_LANKA_DISTRICTS,
} from "@/data/sri-lanka-locations";
import {
  getStoredAccounts,
  getStoredCompanies,
  getStoredLanguage,
  isEmailIdentifier,
  isIdentifierTaken,
  isPhoneIdentifier,
  writeStoredWorkspace,
} from "@/lib/auth-store";
import { registerFirebaseAccount } from "@/lib/firebase-sync";
import type { Language } from "@/lib/i18n";
import type {
  CompanyOfferingType,
  ConstructionCompany,
  UserAccount,
  UserRole,
} from "@/types/buildlink";
import { cn } from "@/lib/utils";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";

export default function RegisterPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en");
  const [role, setRole] = useState<Exclude<UserRole, "admin">>("homeowner");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [districtId, setDistrictId] = useState("colombo");
  const [city, setCity] = useState("Colombo 05 - Nawala / Havelock");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [offeringType, setOfferingType] = useState<CompanyOfferingType>("both");
  const [yearsExperience, setYearsExperience] = useState(5);
  const [tagline, setTagline] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    SERVICES.slice(0, 2).map((s) => s.id)
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((s) => s !== id)
          : prev
        : [...prev, id]
    );
  };

  useEffect(() => {
    setLanguage(getStoredLanguage());
  }, []);

  const selectedDistrict = useMemo(
    () => getDistrictById(districtId) ?? SRI_LANKA_DISTRICTS[0],
    [districtId]
  );

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    writeStoredWorkspace({ language: lang });
  };

  const passwordStrength =
    password.length === 0
      ? 0
      : password.length < 6
        ? 1
        : password.length < 10
          ? 2
          : 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const accounts = getStoredAccounts();
    const rawContact = email.trim();
    const isEmail = isEmailIdentifier(rawContact);
    const isPhone = isPhoneIdentifier(rawContact);

    if (!name.trim()) {
      setError("Please enter your full name or company name.");
      return;
    }
    if (!isEmail && !isPhone) {
      setError("Please enter a valid email address or phone number.");
      return;
    }
    if (isIdentifierTaken(accounts, rawContact)) {
      setError(
        "An account with this email or phone number already exists. Please sign in instead."
      );
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please accept the terms to create your account.");
      return;
    }

    const resolvedEmail = isEmail ? rawContact.toLowerCase() : rawContact;
    const resolvedPhone = isPhone
      ? rawContact
      : phone.trim() || "+94 77 000 0000";

    const companyId =
      role === "company" ? `cmp-custom-${Date.now()}` : undefined;

    const newAccount: UserAccount = {
      id: `acc-${Date.now()}`,
      role,
      status: role === "company" ? "pending" : "active",
      name: name.trim(),
      email: resolvedEmail,
      password,
      phone: resolvedPhone,
      city,
      bio:
        role === "company"
          ? `Specialist waterproofing contractor serving ${city} and ${selectedDistrict.nameEn} District.`
          : `Homeowner in ${city} (${selectedDistrict.nameEn}) discovering verified waterproofing pros & materials.`,
      initials: computeInitials(name),
      avatarGradient:
        AVATAR_GRADIENTS[accounts.length % AVATAR_GRADIENTS.length],
      verified: false,
      twoFactorEnabled: false,
      defaultMaterialTier: "standard",
      companyId,
      offeringType: role === "company" ? offeringType : undefined,
      licenseNumber: licenseNumber.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
      notifications: {
        quoteAlerts: true,
        directMessages: true,
        siteVisitReminders: true,
        whatsappHandoff: true,
        materialPriceDrops: true,
      },
      sessions: [
        {
          id: `sess-${Date.now()}`,
          device: "Current Browser Session",
          location: `${city}, Sri Lanka`,
          lastActive: "Active now",
          current: true,
        },
      ],
    };

    const nextAccounts = [...accounts, newAccount];
    let nextCompanies = getStoredCompanies();

    if (role === "company" && companyId) {
      const newCompany: ConstructionCompany = {
        id: companyId,
        name: newAccount.name,
        tagline:
          tagline.trim() ||
          `Specialist waterproofing contractor in ${city}, ${selectedDistrict.nameEn}`,
        description: newAccount.bio,
        city,
        district: districtId,
        serviceDistricts: [districtId],
        serviceCities: [city],
        serviceIds:
          selectedServiceIds.length > 0
            ? selectedServiceIds
            : SERVICES.slice(0, 2).map((s) => s.id),
        offeringType,
        verified: false,
        featured: false,
        licenseNumber: newAccount.licenseNumber ?? "Pending CIDA Audit",
        insured: true,
        yearsExperience: Math.max(
          1,
          Number.isFinite(yearsExperience) ? Math.floor(yearsExperience) : 5
        ),
        responseTimeMins: 15,
        rating: 5.0,
        reviewCount: 0,
        completedProjects: 0,
        whatsappPhone: newAccount.phone,
        coverColor: "from-teal-700 to-slate-900",
        logoUrl: "/images/logos/sealmate-logo.png",
        portfolio: [],
      };
      nextCompanies = [newCompany, ...nextCompanies];
    }

    setSubmitting(true);
    const cloudResult = await registerFirebaseAccount(newAccount);
    if (cloudResult.error) {
      setSubmitting(false);
      setError(cloudResult.error);
      return;
    }
    writeStoredWorkspace({
      accounts: nextAccounts,
      activeAccountId: newAccount.id,
      companies: nextCompanies,
      language,
    });

    router.push("/");
  };

  const isSi = language === "si";

  return (
    <AuthLayoutShell
      language={language}
      onChangeLanguage={handleLanguageChange}
      title={isSi ? "නව ගිණුමක් සාදන්න" : "Create your SealMate account"}
      subtitle={
        isSi
          ? "හොඳම ජල ආරක්ෂණ සේවා සොයා ගැනීමට හෝ ඔබේ ආයතනය ලියාපදිංචි කිරීමට එක්වන්න."
          : "Join Sri Lanka's waterproofing community to discover pros, compare products, or grow your business."
      }
    >
      <form
        onSubmit={handleSubmit}
        className="premium-surface rounded-3xl p-6 space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Account Type */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-slate-700">
            {isSi ? "ගිණුම් වර්ගය තෝරන්න" : "Choose Account Type"}
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRole("homeowner")}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border p-3 text-left transition cursor-pointer",
                role === "homeowner"
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              )}
            >
              <User className="h-4 w-4 text-teal-700 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {isSi ? "පුද්ගලික / නිවාස හිමි" : "Homeowner"}
                </p>
                <p className="text-[10px] text-slate-500">
                  {isSi ? "සේවා සහ නිෂ්පාදන සොයන්න" : "Find pros & quotes"}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setRole("company")}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border p-3 text-left transition cursor-pointer",
                role === "company"
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              )}
            >
              <HardHat className="h-4 w-4 text-teal-700 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {isSi ? "ජල ආරක්ෂණ ආයතනයක්" : "Pro Company"}
                </p>
                <p className="text-[10px] text-slate-500">
                  {isSi ? "ව්‍යාපෘති සහ CRM" : "Showcase, quotes & CRM"}
                </p>
              </div>
            </button>
          </div>
        </div>

        <label className="block space-y-1 text-xs font-bold text-slate-700">
          {role === "company"
            ? isSi
              ? "ආයතනයේ නම"
              : "Company Legal Name"
            : isSi
              ? "සම්පූර්ණ නම"
              : "Full Name"}
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              role === "company"
                ? "e.g., Lanka Crest Waterproofing (Pvt) Ltd"
                : "e.g., Dilshan Fernando"
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1 text-xs font-bold text-slate-700">
            <label htmlFor="reg-contact" className="block">
              {isSi
                ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය"
                : "Email Address or Phone Number"}
            </label>
            <input
              id="reg-contact"
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                isSi
                  ? "විද්‍යුත් තැපෑල හෝ දුරකථන අංකය ඇතුළත් කරන්න"
                  : "Enter email or phone number"
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="space-y-1 text-xs font-bold text-slate-700">
            <label htmlFor="reg-whatsapp" className="block">
              {isSi ? "WhatsApp අංකය (විකල්ප)" : "WhatsApp Number (Optional)"}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="reg-whatsapp"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={isSi ? "දුරකථන අංකය ඇතුළත් කරන්න" : "Enter phone number"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-8 pr-3 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Sri Lanka District & City */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-bold text-slate-700">
            {isSi ? "දිස්ත්‍රික්කය" : "District"}
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={districtId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDistrictId(nextId);
                  const d = getDistrictById(nextId);
                  if (d && d.cities.length > 0) setCity(d.cities[0]);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-8 pr-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isSi ? `${d.nameSi} (${d.nameEn})` : `${d.nameEn} — ${d.nameSi}`}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="block space-y-1 text-xs font-bold text-slate-700">
            {isSi ? "නගරය" : "City / Town"}
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {selectedDistrict.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        {role === "company" && (
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0c2d5c]">
              {isSi ? "ආයතනික තොරතුරු" : "Pro Company Details"}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 text-xs font-bold text-slate-700">
                <label htmlFor="reg-cida" className="block">
                  {isSi ? "CIDA / ලියාපදිංචි අංකය" : "CIDA / Business License No."}
                </label>
                <div className="relative">
                  <Shield className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reg-cida"
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder={isSi ? "බලපත්‍ර අංකය ඇතුළත් කරන්න" : "Enter license number"}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1 text-xs font-bold text-slate-700">
                <label htmlFor="reg-years" className="block">
                  {isSi ? "පළපුරුද්ද (වසර)" : "Years of Experience"}
                </label>
                <input
                  id="reg-years"
                  type="number"
                  min={1}
                  max={60}
                  value={yearsExperience}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setYearsExperience(Number.isFinite(v) && v >= 1 ? v : 1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1 text-xs font-bold text-slate-700">
              <label htmlFor="reg-tagline" className="block">
                {isSi ? "ආයතන හැඳින්වීම (විකල්ප)" : "Company Tagline (Optional)"}
              </label>
              <input
                id="reg-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g., 10-year guaranteed PU roof & bathroom waterproofing"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                {isSi ? "ඔබේ ආයතනය සපයන්නේ" : "What does your company offer?"}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "both", label: "Products & Services" },
                    { id: "products", label: "Products Only" },
                    { id: "services", label: "Services Only" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOfferingType(opt.id)}
                    className={cn(
                      "rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer",
                      offeringType === opt.id
                        ? "border-teal-600 bg-teal-700 text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {offeringType !== "products" && (
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  {isSi ? "ඔබ සපයන සේවාවන්" : "Services Offered"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICES.map((srv) => {
                    const selected = selectedServiceIds.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => toggleService(srv.id)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                          selected
                            ? "border-teal-600 bg-teal-700 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                        )}
                      >
                        {srv.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-bold text-slate-700">
            {isSi ? "මුරපදය" : "Password"}
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-9 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          <label className="block space-y-1 text-xs font-bold text-slate-700">
            {isSi ? "මුරපදය තහවුරු කරන්න" : "Confirm Password"}
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        {passwordStrength > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  passwordStrength === 1 && "w-1/3 bg-rose-500",
                  passwordStrength === 2 && "w-2/3 bg-amber-500",
                  passwordStrength === 3 && "w-full bg-emerald-600"
                )}
              />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {passwordStrength === 1
                ? "Weak"
                : passwordStrength === 2
                  ? "Good"
                  : "Strong"}
            </span>
          </div>
        )}

        <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
          />
          <span>
            {isSi
              ? "SealMate ප්‍රජා නීති සහ රහස්‍යතා ප්‍රතිපත්තියට මම එකඟ වෙමි."
              : "I agree to SealMate's community standards, verified review rules, and privacy policy."}
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0c2d5c] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#092246] disabled:opacity-75 cursor-pointer"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          ) : (
            <UserPlus className="h-4 w-4 text-amber-400" />
          )}
          {submitting
            ? isSi
              ? "ගිණුම සාදමින්..."
              : "Creating Account…"
            : isSi
              ? "ගිණුම සාදා පිවිසෙන්න"
              : `Create ${role === "company" ? "Company" : "Personal"} Account`}
        </button>

        <p className="text-center text-xs text-slate-600 pt-1">
          {isSi ? "දැනටමත් ගිණුමක් තිබේද?" : "Already have an account?"}{" "}
          <Link
            href="/login"
            className="font-bold text-teal-700 hover:underline"
          >
            {isSi ? "පිවිසෙන්න" : "Sign In"}
          </Link>
        </p>
      </form>
    </AuthLayoutShell>
  );
}

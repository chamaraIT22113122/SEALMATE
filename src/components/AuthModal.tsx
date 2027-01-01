"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
  UserPlus,
  X,
} from "lucide-react";
import type {
  CompanyOfferingType,
  UserAccount,
  UserRole,
} from "@/types/buildlink";
import {
  AVATAR_GRADIENTS,
  computeInitials,
  roleBadgeClasses,
  roleLabel,
} from "@/data/accounts";
import { SERVICES } from "@/data/dummy-db";
import {
  getDistrictById,
  SRI_LANKA_DISTRICTS,
} from "@/data/sri-lanka-locations";
import {
  findAccountByIdentifier,
  isEmailIdentifier,
  isIdentifierTaken,
  isPhoneIdentifier,
} from "@/lib/auth-store";
import {
  loginWithFirebaseIdentifier,
  registerFirebaseAccount,
} from "@/lib/firebase-sync";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { ModalShell } from "./ui/ModalShell";

export interface CompanyRegistrationMeta {
  districtId: string;
  serviceIds: string[];
  offeringType: CompanyOfferingType;
  yearsExperience: number;
  tagline?: string;
}

interface AuthModalProps {
  initialMode?: "signin" | "signup";
  accounts: UserAccount[];
  activeAccountId: string | null;
  bannerTitle?: string;
  bannerSubtitle?: string;
  onClose: () => void;
  onSignIn: (account: UserAccount) => void;
  onRegister: (account: UserAccount, companyMeta?: CompanyRegistrationMeta) => void;
}

export function AuthModal({
  initialMode = "signin",
  accounts,
  activeAccountId,
  bannerTitle,
  bannerSubtitle,
  onClose,
  onSignIn,
  onRegister,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sign-in form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign-up form
  const [signupRole, setSignupRole] = useState<Exclude<UserRole, "admin">>("homeowner");
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
  const [agreed, setAgreed] = useState(true);

  const selectedDistrict = useMemo(
    () => getDistrictById(districtId) ?? SRI_LANKA_DISTRICTS[0],
    [districtId]
  );

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((s) => s !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const candidate = findAccountByIdentifier(accounts, email);
    let match =
      candidate && candidate.password === password ? candidate : undefined;
    if (!match) {
      const cloudAccount = await loginWithFirebaseIdentifier(email, password);
      if (cloudAccount) match = cloudAccount;
    }
    if (!match) {
      setError(
        "Invalid email, phone number, or password. Please check your credentials or create a new account."
      );
      return;
    }
    if (match.status === "suspended") {
      setError("This account has been suspended by a SealMate administrator.");
      return;
    }
    onSignIn(match);
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const rawContact = signupEmail.trim();
    const isEmail = isEmailIdentifier(rawContact);
    const isPhone = isPhoneIdentifier(rawContact);

    if (!fullName.trim()) {
      setError("Please enter your full name or company name.");
      return;
    }
    if (!isEmail && !isPhone) {
      setError("Please enter a valid email address or phone number.");
      return;
    }
    if (signupPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please accept the SealMate community terms to continue.");
      return;
    }
    if (isIdentifierTaken(accounts, rawContact)) {
      setError(
        "An account with this email or phone number already exists. Please sign in instead."
      );
      return;
    }

    const resolvedEmail = isEmail ? rawContact.toLowerCase() : rawContact;
    const resolvedPhone = isPhone
      ? rawContact
      : phone.trim() || "+94 77 000 0000";

    const newCompanyId =
      signupRole === "company" ? `cmp-custom-${Date.now()}` : undefined;

    const newAccount: UserAccount = {
      id: `acc-${Date.now()}`,
      role: signupRole,
      status: signupRole === "company" ? "pending" : "active",
      name: fullName.trim(),
      email: resolvedEmail,
      password: signupPassword,
      phone: resolvedPhone,
      city: city.trim() || "Colombo",
      bio:
        signupRole === "company"
          ? `Registered construction contractor based in ${city.trim() || "Colombo"}.`
          : `Homeowner planning construction projects in ${city.trim() || "Colombo"}.`,
      initials: computeInitials(fullName),
      avatarGradient:
        AVATAR_GRADIENTS[accounts.length % AVATAR_GRADIENTS.length],
      verified: false,
      twoFactorEnabled: false,
      defaultMaterialTier: "standard",
      companyId: newCompanyId,
      offeringType: signupRole === "company" ? offeringType : undefined,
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
          location: `${city.trim() || "Colombo"}, Sri Lanka`,
          lastActive: "Active now",
          current: true,
        },
      ],
    };

    const cloudResult = await registerFirebaseAccount(newAccount);
    if (cloudResult.error) {
      setError(cloudResult.error);
      return;
    }

    onRegister(
      newAccount,
      signupRole === "company"
        ? {
            districtId,
            offeringType,
            serviceIds:
              selectedServiceIds.length > 0
                ? selectedServiceIds
                : SERVICES.slice(0, 2).map((s) => s.id),
            yearsExperience: Math.max(
              1,
              Number.isFinite(yearsExperience) ? Math.floor(yearsExperience) : 5
            ),
            tagline: tagline.trim() || undefined,
          }
        : undefined
    );
  };

  return (
    <ModalShell
      ariaLabel={mode === "signin" ? "Sign in to SealMate" : "Create SealMate account"}
      onClose={onClose}
      maxWidthClass="sm:max-w-lg"
    >
      <div>
        {/* Header */}
        <div className="relative bg-gradient-to-br from-[#0c2d5c] via-slate-900 to-teal-950 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3">
            <BrandLogo size="sm" className="ring-amber-400/60" />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight leading-none">
                {bannerTitle ??
                  (mode === "signin" ? "Sign in to SealMate" : "Create your SealMate account")}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {bannerSubtitle ??
                  "Sign in with your email address or phone number"}
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="mt-4 inline-flex rounded-full bg-white/10 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={cn(
                "rounded-full px-4 py-1.5 transition cursor-pointer",
                mode === "signin"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-200 hover:text-white"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={cn(
                "rounded-full px-4 py-1.5 transition cursor-pointer",
                mode === "signup"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-200 hover:text-white"
              )}
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {mode === "signin" ? (
            <>
              <form onSubmit={handleSignInSubmit} className="space-y-3.5">
                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-signin-id" className="block">
                    Email Address or Phone Number
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="am-signin-id"
                      type="text"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email or phone number"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span className="flex items-center justify-between">
                    <span>Password</span>
                    <Link
                      href="/forgot-password"
                      onClick={onClose}
                      className="text-[11px] font-bold text-teal-700 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </span>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                >
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
              {/* Account Type Selector */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Account Type
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSignupRole("homeowner")}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer",
                      signupRole === "homeowner"
                        ? "border-teal-600 bg-teal-50/60 ring-1 ring-teal-600"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <User className="h-4 w-4 text-teal-700 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Homeowner</p>
                      <p className="text-[10px] text-slate-500">Post projects &amp; hire</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignupRole("company")}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer",
                      signupRole === "company"
                        ? "border-teal-600 bg-teal-50/60 ring-1 ring-teal-600"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <HardHat className="h-4 w-4 text-teal-700 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Pro Company</p>
                      <p className="text-[10px] text-slate-500">Quotes, CRM &amp; leads</p>
                    </div>
                  </button>
                </div>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                {signupRole === "company" ? "Company Legal Name" : "Full Name"}
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    signupRole === "company"
                      ? "e.g., Lanka Crest Builders (Pvt) Ltd"
                      : "e.g., Dilshan Fernando"
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-email" className="block">
                    Email Address or Phone Number
                  </label>
                  <input
                    id="am-email"
                    type="text"
                    required
                    autoComplete="username"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="Enter email or phone number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-phone" className="block">
                    WhatsApp Number (Optional)
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="am-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter phone number"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-8 pr-3 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-district" className="block">
                    District
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <select
                      id="am-district"
                      value={districtId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setDistrictId(nextId);
                        const d = getDistrictById(nextId);
                        if (d?.cities[0]) setCity(d.cities[0]);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-8 pr-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    >
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-city" className="block">
                    City / Town
                  </label>
                  <select
                    id="am-city"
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
                </div>
              </div>

              {signupRole === "company" && (
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-slate-700">
                      What does your company offer?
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1 text-xs font-semibold text-slate-700">
                      <label htmlFor="am-cida" className="block">
                        CIDA / License No. (Optional)
                      </label>
                      <div className="relative">
                        <Shield className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          id="am-cida"
                          type="text"
                          value={licenseNumber}
                          onChange={(e) => setLicenseNumber(e.target.value)}
                          placeholder="Enter license number"
                          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-1 text-xs font-semibold text-slate-700">
                      <label htmlFor="am-years" className="block">
                        Years Experience
                      </label>
                      <input
                        id="am-years"
                        type="number"
                        min={1}
                        max={60}
                        value={yearsExperience}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setYearsExperience(Number.isFinite(v) && v >= 1 ? v : 1);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-xs font-semibold text-slate-700">
                    <label htmlFor="am-tagline" className="block">
                      Company Tagline (Optional)
                    </label>
                    <input
                      id="am-tagline"
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="e.g., 10-year guaranteed PU roof & bathroom waterproofing"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  {offeringType !== "products" && (
                    <div className="space-y-1">
                      <span className="block text-xs font-semibold text-slate-700">
                        Services Offered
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
                                "rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer",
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
                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-pass" className="block">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="am-pass"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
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
                </div>

                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <label htmlFor="am-confirm" className="block">
                    Confirm Password
                  </label>
                  <input
                    id="am-confirm"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
                />
                <span>
                  I agree to SealMate&apos;s community standards and privacy policy.
                </span>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c2d5c] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#092246] cursor-pointer"
              >
                <UserPlus className="h-4 w-4 text-amber-400" />
                Create {signupRole === "company" ? "Company" : "Personal"} Account
              </button>
            </form>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

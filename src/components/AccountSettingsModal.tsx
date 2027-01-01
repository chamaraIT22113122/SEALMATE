"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Bell,
  Building2,
  Camera,
  Check,
  Database,
  Download,
  FileCheck2,
  FolderPlus,
  ImagePlus,
  KeyRound,
  Laptop,
  LogOut,
  MailCheck,
  Package,
  PackagePlus,
  PauseCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import type {
  AccountNotificationPrefs,
  CompanyOfferingType,
  ConstructionCompany,
  ConstructionProduct,
  ProductTier,
  PromotionPlanType,
  UserAccount,
} from "@/types/buildlink";
import { SERVICES } from "@/data/dummy-db";
import {
  AVATAR_GRADIENTS,
  computeInitials,
  roleBadgeClasses,
  roleLabel,
} from "@/data/accounts";
import { cn, formatCurrency } from "@/lib/utils";
import {
  compressImageFile,
  readVerificationDocument,
} from "@/lib/image-upload";
import {
  isCurrentFirebaseEmailVerified,
  sendFirebaseEmailVerification,
  updateFirebaseUserPassword,
} from "@/lib/firebase-sync";
import { ModalShell } from "./ui/ModalShell";

type SettingsTab = "profile" | "security" | "notifications" | "data";

interface AccountSettingsModalProps {
  account: UserAccount;
  existingEmails?: string[];
  linkedCompany?: ConstructionCompany;
  companyProducts?: ConstructionProduct[];
  onClose: () => void;
  onUpdateAccount: (updated: UserAccount, companyPatch?: Partial<ConstructionCompany>) => void;
  onOpenAddProduct?: () => void;
  onOpenAddPortfolio?: () => void;
  onRemovePortfolioItem?: (portfolioId: string) => void;
  onRemoveProduct?: (productId: string) => void;
  onToggleProductStock?: (productId: string) => void;
  onRequestPromotion?: (payload: {
    planType: PromotionPlanType;
    productId?: string;
    productName?: string;
    paymentRef: string;
  }) => void;
  onExportData: () => void;
  onRequestResetDemo: () => void;
  onOpenSwitchAccount: () => void;
  onSignOut: () => void;
  onDeactivateAccount: (accountId: string, reason?: string) => void;
  onDeleteAccount: (accountId: string) => void;
  onNotify: (message: string, tone?: "success" | "info" | "warning") => void;
}

export function AccountSettingsModal({
  account,
  existingEmails = [],
  linkedCompany,
  companyProducts = [],
  onClose,
  onUpdateAccount,
  onOpenAddProduct,
  onOpenAddPortfolio,
  onRemovePortfolioItem,
  onRemoveProduct,
  onToggleProductStock,
  onRequestPromotion,
  onExportData,
  onRequestResetDemo,
  onOpenSwitchAccount,
  onSignOut,
  onDeactivateAccount,
  onDeleteAccount,
  onNotify,
}: AccountSettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>("profile");

  // Profile state
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [phone, setPhone] = useState(account.phone);
  const [city, setCity] = useState(account.city);
  const [bio, setBio] = useState(account.bio);
  const [avatarGradient, setAvatarGradient] = useState(account.avatarGradient);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(account.avatarUrl);

  // Company-specific fields
  const [coverImageUrl, setCoverImageUrl] = useState<string | undefined>(
    linkedCompany?.coverImageUrl
  );
  const [tagline, setTagline] = useState(linkedCompany?.tagline ?? "");
  const [licenseNumber, setLicenseNumber] = useState(
    linkedCompany?.licenseNumber ?? account.licenseNumber ?? ""
  );
  const [yearsExperience, setYearsExperience] = useState(
    linkedCompany?.yearsExperience ?? 5
  );
  const [serviceIds, setServiceIds] = useState<string[]>(
    linkedCompany?.serviceIds ?? SERVICES.slice(0, 2).map((s) => s.id)
  );
  const [offeringType, setOfferingType] = useState<CompanyOfferingType>(
    linkedCompany?.offeringType ?? account.offeringType ?? "both"
  );
  const [promoPlan, setPromoPlan] = useState<PromotionPlanType>("verified_pro");
  const [promoProductId, setPromoProductId] = useState<string>(
    companyProducts[0]?.id ?? ""
  );
  const [promoPaymentRef, setPromoPaymentRef] = useState("");
  const [responseTimeMins, setResponseTimeMins] = useState(
    linkedCompany?.responseTimeMins ?? 15
  );
  const [insured, setInsured] = useState(linkedCompany?.insured ?? true);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 360, 0.85);
      setAvatarUrl(compressed);
      onNotify("Profile photo ready — click Save Profile Changes to apply", "info");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Could not process image",
        "warning"
      );
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1080, 0.82);
      setCoverImageUrl(compressed);
      onNotify("Cover photo ready — click Save Profile Changes to apply", "info");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Could not process cover image",
        "warning"
      );
    }
  };

  const toggleCompanyService = (id: string) => {
    setServiceIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((s) => s !== id)
          : prev
        : [...prev, id]
    );
  };

  const profileChecks = [
    Boolean(name.trim()),
    Boolean(phone.trim()),
    Boolean(city.trim()),
    bio.trim().length >= 15,
    Boolean(avatarUrl),
    ...(account.role === "company"
      ? [
          Boolean(coverImageUrl),
          Boolean(tagline.trim()),
          (linkedCompany?.portfolio.length ?? 0) > 0,
        ]
      : []),
  ];
  const completionPct = Math.round(
    (profileChecks.filter(Boolean).length / profileChecks.length) * 100
  );

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    account.twoFactorEnabled
  );
  const [sessions, setSessions] = useState(account.sessions);
  const [cidaDocUrl, setCidaDocUrl] = useState<string | undefined>(
    account.cidaDocUrl
  );
  const [cidaDocName, setCidaDocName] = useState<string | undefined>(
    account.cidaDocName
  );
  const [sendingVerifyEmail, setSendingVerifyEmail] = useState(false);
  const emailVerified = isCurrentFirebaseEmailVerified();

  // Preferences & notifications state
  const [notifications, setNotifications] = useState<AccountNotificationPrefs>(
    account.notifications
  );
  const [defaultTier, setDefaultTier] = useState<ProductTier>(
    account.defaultMaterialTier
  );

  // Deactivation & delete confirmation guards
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivationReason, setDeactivationReason] = useState("Taking a temporary break");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim() || account.name;
    const normalizedEmail = (email.trim() || account.email).toLowerCase();
    const isDuplicateEmail = existingEmails.some(
      (other) =>
        other.toLowerCase() === normalizedEmail &&
        other.toLowerCase() !== account.email.toLowerCase()
    );
    if (isDuplicateEmail) {
      onNotify("That email address is already used by another account.", "warning");
      return;
    }
    const updated: UserAccount = {
      ...account,
      name: trimmedName,
      email: normalizedEmail,
      phone: phone.trim(),
      city: city.trim(),
      bio: bio.trim(),
      initials: computeInitials(trimmedName),
      avatarGradient,
      avatarUrl,
      coverImageUrl,
      offeringType: account.role === "company" ? offeringType : undefined,
      licenseNumber: licenseNumber.trim() || undefined,
      cidaDocUrl,
      cidaDocName,
    };
    const companyPatch: Partial<ConstructionCompany> | undefined =
      account.role === "company"
        ? {
            name: trimmedName,
            city: city.trim(),
            whatsappPhone: phone.trim(),
            description: bio.trim() || linkedCompany?.description,
            tagline: tagline.trim() || linkedCompany?.tagline,
            licenseNumber: licenseNumber.trim() || linkedCompany?.licenseNumber,
            yearsExperience: Math.max(1, Number(yearsExperience) || 5),
            serviceIds:
              serviceIds.length > 0
                ? serviceIds
                : linkedCompany?.serviceIds ?? SERVICES.slice(0, 2).map((s) => s.id),
            offeringType,
            responseTimeMins: Math.max(5, Number(responseTimeMins) || 15),
            insured,
            logoUrl: avatarUrl || linkedCompany?.logoUrl || "/images/logos/sealmate-logo.png",
            coverImageUrl,
          }
        : undefined;
    onUpdateAccount(updated, companyPatch);
    onNotify("Account profile saved");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (currentPassword !== account.password) {
      setPasswordError("Current password is incorrect.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    const cloudRes = await updateFirebaseUserPassword(
      currentPassword,
      newPassword
    );
    if (!cloudRes.ok && cloudRes.message) {
      setPasswordError(cloudRes.message);
      return;
    }
    onUpdateAccount({ ...account, password: newPassword });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    onNotify("Password updated securely");
  };

  const handleToggle2FA = () => {
    const next = !twoFactorEnabled;
    setTwoFactorEnabled(next);
    onUpdateAccount({ ...account, twoFactorEnabled: next });
    onNotify(
      next
        ? "Two-factor authentication enabled"
        : "Two-factor authentication disabled",
      next ? "success" : "info"
    );
  };

  const handleRevokeOtherSessions = () => {
    const kept = sessions.filter((s) => s.current);
    setSessions(kept);
    onUpdateAccount({ ...account, sessions: kept });
    onNotify("Signed out all other devices", "info");
  };

  const handleSavePreferences = () => {
    onUpdateAccount({
      ...account,
      notifications,
      defaultMaterialTier: defaultTier,
    });
    onNotify("Notification & material preferences saved");
  };

  const passwordStrength =
    newPassword.length === 0
      ? 0
      : newPassword.length < 6
        ? 1
        : newPassword.length < 10
          ? 2
          : 3;

  const navItems: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "notifications", label: "Preferences", icon: Bell },
    { id: "data", label: "Account & Data", icon: Database },
  ];

  return (
    <ModalShell
      ariaLabel="Account Settings"
      onClose={onClose}
      maxWidthClass="sm:max-w-3xl"
    >
      <div className="flex flex-col">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white shadow-xs",
                avatarGradient
              )}
            >
              {computeInitials(name)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Account Settings
                </h2>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                    roleBadgeClasses(account.role)
                  )}
                >
                  {roleLabel(account.role)}
                </span>
              </div>
              <p className="text-xs text-slate-500">{account.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Layout: Sidebar tabs on desktop, horizontal pills on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-4">
          <nav
            aria-label="Account settings sections"
            className="flex md:flex-col gap-1 border-b md:border-b-0 md:border-r border-slate-100 bg-slate-50/70 p-3 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer",
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}

            <div className="hidden md:block mt-auto pt-4 border-t border-slate-200/70 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSwitchAccount();
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <Users className="h-4 w-4" />
                Switch Account
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </nav>

          {/* Content Panel */}
          <div className="md:col-span-3 p-6 space-y-6">
            {tab === "profile" && (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Profile &amp; Identity
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    This information appears on your posts, project briefs, and chat threads.
                  </p>
                </div>

                {/* Profile Completion Meter */}
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      Profile Completion
                    </span>
                    <span className="font-extrabold text-teal-700 num-tabular">
                      {completionPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0c2d5c] via-teal-600 to-emerald-500 transition-all duration-300"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>
                  {completionPct < 100 && (
                    <p className="text-[11px] text-slate-500">
                      Upload a profile photo{account.role === "company" ? ", cover banner, and portfolio projects" : " and complete your bio"} to build trust on SealMate.
                    </p>
                  )}
                </div>

                {/* Profile Picture Upload + Avatar Theme */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4">
                  <div className="relative h-16 w-16 shrink-0 rounded-2xl overflow-hidden shadow-sm">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className={cn(
                          "flex h-full w-full items-center justify-center bg-gradient-to-br text-lg font-extrabold text-white",
                          avatarGradient
                        )}
                      >
                        {computeInitials(name || account.name)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#092246] transition cursor-pointer">
                        <Camera className="h-3.5 w-3.5 text-amber-400" />
                        Upload Profile Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="sr-only"
                        />
                      </label>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrl(undefined)}
                          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 mr-1">
                        Or theme:
                      </span>
                      {AVATAR_GRADIENTS.map((grad) => (
                        <button
                          key={grad}
                          type="button"
                          onClick={() => setAvatarGradient(grad)}
                          aria-label={`Select avatar theme ${grad}`}
                          className={cn(
                            "h-6 w-6 rounded-full bg-gradient-to-br flex items-center justify-center text-white transition cursor-pointer",
                            grad,
                            avatarGradient === grad
                              ? "ring-2 ring-teal-700 ring-offset-1 scale-105"
                              : "opacity-80 hover:opacity-100"
                          )}
                        >
                          {avatarGradient === grad && <Check className="h-3 w-3" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    {account.role === "company" ? "Company Name" : "Full Name"}
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Email or Phone Login
                    <input
                      type="text"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Phone / WhatsApp
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    City / District
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  Bio / Summary
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </label>

                {account.role === "company" && (
                  <div className="rounded-2xl border border-teal-200/70 bg-teal-50/40 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                        <Building2 className="h-3.5 w-3.5" />
                        Company Studio (Cover, Services, Portfolio &amp; Products)
                      </span>
                      {account.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>

                    {/* Cover Banner Upload */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700">
                        Company Cover Banner
                      </span>
                      <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-r from-[#0c2d5c] via-teal-800 to-slate-900">
                        {coverImageUrl && (
                          <img
                            src={coverImageUrl}
                            alt="Company cover banner"
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow hover:bg-white transition cursor-pointer">
                            <ImagePlus className="h-3.5 w-3.5 text-teal-700" />
                            {coverImageUrl ? "Change Cover" : "Upload Cover Photo"}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleCoverUpload}
                              className="sr-only"
                            />
                          </label>
                          {coverImageUrl && (
                            <button
                              type="button"
                              onClick={() => setCoverImageUrl(undefined)}
                              className="rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      Marketplace Tagline
                      <input
                        type="text"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block space-y-1 text-xs font-semibold text-slate-700">
                        CIDA License No.
                        <input
                          type="text"
                          value={licenseNumber}
                          onChange={(e) => setLicenseNumber(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-semibold text-slate-700">
                        Years Experience
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={yearsExperience}
                          onChange={(e) =>
                            setYearsExperience(Math.max(1, Number(e.target.value) || 1))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-semibold text-slate-700">
                        Avg. Reply (mins)
                        <input
                          type="number"
                          min={5}
                          max={240}
                          value={responseTimeMins}
                          onChange={(e) =>
                            setResponseTimeMins(Math.max(5, Number(e.target.value) || 15))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                    </div>

                    {/* Business Offering Selector (Products / Services / Both) */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700">
                        What does your company show &amp; offer?
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            {
                              id: "both",
                              label: "Products & Services",
                              desc: "Show catalog & portfolio",
                            },
                            {
                              id: "products",
                              label: "Products Only",
                              desc: "Show products & pricing only",
                            },
                            {
                              id: "services",
                              label: "Services Only",
                              desc: "Show services & portfolio only",
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOfferingType(opt.id)}
                            className={cn(
                              "rounded-xl border p-2.5 text-left transition cursor-pointer",
                              offeringType === opt.id
                                ? "border-teal-600 bg-teal-700 text-white shadow-xs"
                                : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
                            )}
                          >
                            <span className="block text-xs font-bold">
                              {opt.label}
                            </span>
                            <span
                              className={cn(
                                "block text-[10px] mt-0.5",
                                offeringType === opt.id
                                  ? "text-teal-100"
                                  : "text-slate-500"
                              )}
                            >
                              {opt.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Services Offered (hidden for Products-only accounts) */}
                    {offeringType !== "products" && (
                      <div className="space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-700">
                          Services Offered
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {SERVICES.map((srv) => {
                            const active = serviceIds.includes(srv.id);
                            return (
                              <button
                                key={srv.id}
                                type="button"
                                onClick={() => toggleCompanyService(srv.id)}
                                className={cn(
                                  "rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                                  active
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

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={insured}
                        onChange={(e) => setInsured(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700"
                      />
                      Active Public Liability &amp; Workmen Compensation Insurance
                    </label>

                    {/* Manage Portfolio Projects (hidden for Products-only accounts) */}
                    {offeringType !== "products" && (
                      <div className="border-t border-teal-200/70 pt-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-800">
                            Portfolio Projects ({linkedCompany?.portfolio.length ?? 0})
                          </span>
                          {onOpenAddPortfolio && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAddPortfolio();
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#0c2d5c] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#092246] cursor-pointer"
                            >
                              <FolderPlus className="h-3 w-3 text-amber-400" />
                              Add Project
                            </button>
                          )}
                        </div>
                        {linkedCompany && linkedCompany.portfolio.length > 0 ? (
                          <div className="space-y-1.5">
                            {linkedCompany.portfolio.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {item.location} • {item.durationDays}d
                                  </p>
                                </div>
                                {onRemovePortfolioItem && (
                                  <button
                                    type="button"
                                    onClick={() => onRemovePortfolioItem(item.id)}
                                    className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            No portfolio showcases yet — add your completed waterproofing projects to win more chats.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Manage Company Products (hidden for Services-only accounts) */}
                    {offeringType !== "services" && (
                      <div className="border-t border-teal-200/70 pt-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Package className="h-3.5 w-3.5 text-teal-700" />
                            Your Listed Products ({companyProducts.length})
                          </span>
                          {onOpenAddProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAddProduct();
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-teal-800 cursor-pointer"
                            >
                              <PackagePlus className="h-3 w-3" />
                              Add Product
                            </button>
                          )}
                        </div>
                        {companyProducts.length > 0 ? (
                          <div className="space-y-1.5">
                            {companyProducts.map((prod) => (
                              <div
                                key={prod.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">
                                    {prod.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {prod.brand} • {formatCurrency(prod.unitPrice)}/{prod.unit}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {onToggleProductStock && (
                                    <button
                                      type="button"
                                      onClick={() => onToggleProductStock(prod.id)}
                                      className={cn(
                                        "rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer",
                                        prod.inStock
                                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                          : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                      )}
                                    >
                                      {prod.inStock ? "In Stock" : "Out of Stock"}
                                    </button>
                                  )}
                                  {onRemoveProduct && (
                                    <button
                                      type="button"
                                      onClick={() => onRemoveProduct(prod.id)}
                                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            List your waterproofing membranes, primers, or sealants so homeowners can find them.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Monthly Verification & Sponsored Product Promotion Request */}
                    {onRequestPromotion && (
                      <div className="border-t border-teal-200/70 pt-3.5 space-y-2.5">
                        <div>
                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                            <BadgeCheck className="h-3.5 w-3.5 text-amber-600" />
                            Monthly Pro Verification &amp; Product Promotion
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Billed monthly (like Meta Verified). Submit your payment slip reference and Admin will activate your 30-day cycle.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPromoPlan("verified_pro")}
                            className={cn(
                              "rounded-xl border p-2.5 text-left text-xs transition cursor-pointer",
                              promoPlan === "verified_pro"
                                ? "border-amber-500 bg-amber-50 text-amber-950"
                                : "border-slate-200 bg-white text-slate-700"
                            )}
                          >
                            <span className="block font-extrabold">
                              Verified &amp; Featured Pro
                            </span>
                            <span className="text-[11px] text-slate-600">
                              LKR 15,000 / month
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPromoPlan("sponsored_product")}
                            className={cn(
                              "rounded-xl border p-2.5 text-left text-xs transition cursor-pointer",
                              promoPlan === "sponsored_product"
                                ? "border-amber-500 bg-amber-50 text-amber-950"
                                : "border-slate-200 bg-white text-slate-700"
                            )}
                          >
                            <span className="block font-extrabold">
                              Sponsored Product Boost
                            </span>
                            <span className="text-[11px] text-slate-600">
                              LKR 7,500 / month
                            </span>
                          </button>
                        </div>
                        {promoPlan === "sponsored_product" && companyProducts.length > 0 && (
                          <select
                            value={promoProductId || companyProducts[0].id}
                            onChange={(e) => setPromoProductId(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                          >
                            {companyProducts.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({formatCurrency(p.unitPrice)})
                              </option>
                            ))}
                          </select>
                        )}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={promoPaymentRef}
                            onChange={(e) => setPromoPaymentRef(e.target.value)}
                            placeholder="Bank slip / payment ref (e.g., BOC-2027-8841)"
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!promoPaymentRef.trim()) {
                                onNotify("Please enter your payment slip or reference number.", "warning");
                                return;
                              }
                              const chosenProd =
                                promoPlan === "sponsored_product"
                                  ? companyProducts.find(
                                      (p) => p.id === (promoProductId || companyProducts[0]?.id)
                                    )
                                  : undefined;
                              onRequestPromotion({
                                planType: promoPlan,
                                productId: chosenProd?.id,
                                productName: chosenProd?.name,
                                paymentRef: promoPaymentRef.trim(),
                              });
                              setPromoPaymentRef("");
                            }}
                            className="shrink-0 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                          >
                            Submit Payment
                          </button>
                        </div>
                      </div>
                    )}

                    {/* CIDA / Business Registration Proof Upload */}
                    <div className="border-t border-teal-200/70 pt-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <FileCheck2 className="h-3.5 w-3.5 text-teal-700" />
                          CIDA / Business Verification Document
                        </span>
                        <label className="inline-flex items-center gap-1 rounded-full bg-[#0c2d5c] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#092246] cursor-pointer">
                          <Upload className="h-3 w-3 text-amber-400" />
                          {cidaDocUrl ? "Replace Proof" : "Upload Proof"}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const doc = await readVerificationDocument(file);
                                setCidaDocUrl(doc.url);
                                setCidaDocName(doc.name);
                                onNotify(
                                  "CIDA document attached — click Save Profile Changes to submit for Admin verification"
                                );
                              } catch (err) {
                                onNotify(
                                  err instanceof Error
                                    ? err.message
                                    : "Could not read file",
                                  "warning"
                                );
                              }
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      {cidaDocUrl ? (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
                          <span className="font-semibold text-emerald-900 truncate">
                            ✓ {cidaDocName ?? "CIDA Verification Document"}
                          </span>
                          <a
                            href={cidaDocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 font-bold text-teal-700 hover:underline"
                          >
                            Preview
                          </a>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          Upload your CIDA registration certificate or business registration (JPG/PNG/PDF) so a SealMate Admin can verify your company badge.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Profile Changes
                  </button>
                </div>
              </form>
            )}

            {tab === "security" && (
              <div className="space-y-6">
                {/* Cloud Email Verification */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <MailCheck
                      className={cn(
                        "h-5 w-5 shrink-0 mt-0.5",
                        emailVerified ? "text-emerald-600" : "text-teal-700"
                      )}
                    />
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900">
                        Email Verification
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {emailVerified
                          ? "Your email address is verified."
                          : "Verify your email address to strengthen account recovery and trust."}
                      </p>
                    </div>
                  </div>
                  {emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 shrink-0">
                      <Check className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={sendingVerifyEmail}
                      onClick={async () => {
                        setSendingVerifyEmail(true);
                        const res = await sendFirebaseEmailVerification();
                        setSendingVerifyEmail(false);
                        onNotify(res.message, res.ok ? "success" : "info");
                      }}
                      className="shrink-0 rounded-full border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 disabled:opacity-60 cursor-pointer"
                    >
                      {sendingVerifyEmail ? "Sending…" : "Send Verification Email"}
                    </button>
                  )}
                </div>

                {/* Change Password */}
                <form onSubmit={handleChangePassword} className="space-y-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <KeyRound className="h-4 w-4 text-teal-700" />
                      Change Password
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Use a strong password with at least 6 characters.
                    </p>
                  </div>
                  {passwordError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                    >
                      {passwordError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      Current Password
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      New Password
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      Confirm Password
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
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

                  <button
                    type="submit"
                    className="rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>

                {/* Two-Factor Auth */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        Two-Factor Authentication (2FA)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Add an extra verification step when signing in on new devices.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={twoFactorEnabled}
                      onClick={handleToggle2FA}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 rounded-full transition cursor-pointer",
                        twoFactorEnabled ? "bg-teal-700" : "bg-slate-300"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition",
                          twoFactorEnabled ? "translate-x-5.5" : "translate-x-0.5"
                        )}
                      />
                    </button>
                  </div>
                  {twoFactorEnabled && (
                    <div className="rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                      <span>Backup recovery code:</span>
                      <code className="font-mono font-bold text-teal-800">
                        SM-{account.id.slice(-4).toUpperCase()}-{account.initials}-2026
                      </code>
                    </div>
                  )}
                </div>

                {/* Active Sessions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Active Sessions ({sessions.length})
                    </h4>
                    {sessions.length > 1 && (
                      <button
                        type="button"
                        onClick={handleRevokeOtherSessions}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Sign out other devices
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <Laptop className="h-4 w-4 text-slate-500 shrink-0" />
                          <div>
                            <p className="font-bold text-slate-900">{s.device}</p>
                            <p className="text-slate-500">
                              {s.location} • {s.lastActive}
                            </p>
                          </div>
                        </div>
                        {s.current ? (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            This device
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const next = sessions.filter((x) => x.id !== s.id);
                              setSessions(next);
                              onUpdateAccount({ ...account, sessions: next });
                              onNotify(`Signed out ${s.device}`, "info");
                            }}
                            className="text-[11px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "notifications" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <SlidersHorizontal className="h-4 w-4 text-teal-700" />
                    Notifications &amp; Material Defaults
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Control how BuildLink notifies you and pre-fills material estimates.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {(
                    [
                      [
                        "quoteAlerts",
                        "Itemized Quote Alerts",
                        "Notify immediately when a contractor sends or updates an LKR quote.",
                      ],
                      [
                        "directMessages",
                        "Direct Messages & Project Briefs",
                        "Real-time alerts for new chat messages and brief replies.",
                      ],
                      [
                        "siteVisitReminders",
                        "Site Visit Reminders",
                        "Calendar reminders before scheduled on-site inspections.",
                      ],
                      [
                        "whatsappHandoff",
                        "WhatsApp Quick Handoff",
                        "Show direct Click-to-WhatsApp buttons on contractor profiles.",
                      ],
                      [
                        "materialPriceDrops",
                        "Material Price & Stock Updates",
                        "Get notified when tracked waterproofing materials change price or restock.",
                      ],
                    ] as const
                  ).map(([key, title, desc]) => {
                    const enabled = notifications[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-3.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() =>
                            setNotifications((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }))
                          }
                          className={cn(
                            "relative inline-flex h-6 w-11 shrink-0 rounded-full transition cursor-pointer",
                            enabled ? "bg-teal-700" : "bg-slate-300"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition",
                              enabled ? "translate-x-5.5" : "translate-x-0.5"
                            )}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Preferences
                  </button>
                </div>
              </div>
            )}

            {tab === "data" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {account.role === "admin"
                      ? "Admin Backup & Workspace Data"
                      : "Account Status & Management"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Member since {account.createdAt} • Account ID{" "}
                    <code className="font-mono text-slate-700">{account.id}</code>
                  </p>
                </div>

                {/* Backup & Reset Controls — Platform Admin Only */}
                {account.role === "admin" && (
                  <>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Export Admin Backup Archive (JSON)
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Download admin profile, conversations, and workspace backup data.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onExportData}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 cursor-pointer shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export Backup
                      </button>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Restore Default Dataset
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Reset sample posts, quotes, and leads back to the default Sri Lanka catalog.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestResetDemo();
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Dataset
                      </button>
                    </div>
                  </>
                )}

                {/* Temporary Deactivation (Non-Admin Accounts) */}
                {account.role !== "admin" && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-amber-950">
                          Deactivate Account (Temporary)
                        </p>
                        <p className="text-[11px] text-amber-900/80 mt-0.5">
                          Temporarily hide your profile and sign out. Your chats and data stay safe — sign back in anytime to reactivate automatically.
                        </p>
                      </div>
                      {!confirmDeactivate && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeactivate(true);
                            setConfirmDelete(false);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 cursor-pointer shrink-0"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          Deactivate
                        </button>
                      )}
                    </div>

                    {confirmDeactivate && (
                      <div className="rounded-xl border border-amber-200 bg-white p-3.5 space-y-3">
                        <div className="space-y-1">
                          <label
                            htmlFor="deactivate-reason"
                            className="block text-[11px] font-bold text-slate-700"
                          >
                            Reason for deactivating (optional)
                          </label>
                          <select
                            id="deactivate-reason"
                            value={deactivationReason}
                            onChange={(e) => setDeactivationReason(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          >
                            <option>Taking a temporary break</option>
                            <option>My waterproofing project is completed</option>
                            <option>Too many notifications</option>
                            <option>Privacy concern</option>
                            <option>Other</option>
                          </select>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeactivate(false)}
                            className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDeactivateAccount(account.id, deactivationReason)
                            }
                            className="rounded-full bg-amber-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                          >
                            Confirm Deactivate
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Permanent Deletion Danger Zone */}
                <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-rose-900">
                        {account.role === "admin"
                          ? "Sign Out of Admin Session"
                          : "Delete Account Permanently"}
                      </p>
                      <p className="text-[11px] text-rose-700/90 mt-0.5">
                        {account.role === "admin"
                          ? "Primary platform admin accounts cannot be self-deleted. Sign out to end your session safely."
                          : "Permanently remove your account, profile, and login access. This action cannot be undone."}
                      </p>
                    </div>
                    {account.role === "admin" ? (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 cursor-pointer shrink-0"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    ) : !confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDelete(true);
                          setConfirmDeactivate(false);
                          setDeletePassword("");
                          setDeleteError(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Account
                      </button>
                    ) : null}
                  </div>

                  {account.role !== "admin" && confirmDelete && (
                    <div className="rounded-xl border border-rose-200 bg-white p-3.5 space-y-3">
                      {deleteError && (
                        <p className="text-xs font-semibold text-rose-600">
                          {deleteError}
                        </p>
                      )}
                      <div className="space-y-1">
                        <label
                          htmlFor="confirm-delete-pw"
                          className="block text-[11px] font-bold text-slate-700"
                        >
                          Enter your password to permanently delete this account
                        </label>
                        <input
                          id="confirm-delete-pw"
                          type="password"
                          value={deletePassword}
                          onChange={(e) => {
                            setDeletePassword(e.target.value);
                            setDeleteError(null);
                          }}
                          placeholder="Enter current password"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-rose-500 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(false);
                            setDeletePassword("");
                            setDeleteError(null);
                          }}
                          className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (deletePassword !== account.password) {
                              setDeleteError("Incorrect password. Please try again.");
                              return;
                            }
                            onDeleteAccount(account.id);
                          }}
                          className="rounded-full bg-rose-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-800 cursor-pointer"
                        >
                          Confirm Permanent Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

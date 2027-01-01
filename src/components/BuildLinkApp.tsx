"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Briefcase,
  Calculator,
  ChevronDown,
  Compass,
  Database,
  FileText,
  Flame,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  COMPANIES,
  INITIAL_CONVERSATIONS,
  INITIAL_QUOTES,
  INITIAL_REMINDERS,
  INITIAL_REVIEWS,
  INITIAL_SITE_VISITS,
  INITIAL_SOCIAL_POSTS,
  PRODUCTS,
  SERVICES,
} from "@/data/dummy-db";
import {
  INITIAL_ACCOUNTS,
  roleBadgeClasses,
  roleLabel,
} from "@/data/accounts";
import type {
  AdminAuditEntry,
  AppNotification,
  ChatMessage,
  ConstructionCompany,
  ConstructionProduct,
  ContentReport,
  Conversation,
  LeadStage,
  MaintenanceReminder,
  ProductTier,
  ProjectQuote,
  PromotionPlanType,
  PromotionSubscription,
  SiteVisit,
  SocialPost,
  UserAccount,
  UserRole,
  VerifiedReview,
} from "@/types/buildlink";
import { cn } from "@/lib/utils";
import { UI_COPY, type Language } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  addCommentToPostInFirestore,
  deleteCommentFromPostInFirestore,
  deleteConversationFromFirestore,
  deleteMessageFromFirestore,
  deletePostFromFirestore,
  ensureCompanyDocInFirestore,
  saveCompanyToFirestore,
  saveConversationMessageToFirestore,
  saveConversationToFirestore,
  savePostToFirestore,
  saveProductToFirestore,
  saveQuoteToFirestore,
  saveReminderToFirestore,
  saveReviewToFirestore,
  submitReportToFirestore,
  subscribeToFirebaseRealtime,
  subscribeToUserConversations,
  subscribeToUserQuotes,
  syncFirebaseSignIn,
  syncFirebaseSignOut,
  togglePostLikeInFirestore,
  updateCompanyProfileInFirestore,
  updateConversationStageInFirestore,
  updatePostInFirestore,
  updateQuoteStatusInFirestore,
} from "@/lib/firebase-sync";
import { SocialFeedView } from "./SocialFeedView";
import type { CompanyRegistrationMeta } from "./AuthModal";
import { AuthGateView } from "./AuthGateView";
import { BrandLogo } from "./BrandLogo";
import { BrandSplashLoader } from "./BrandSplashLoader";
import { ToastStack, type ToastItem } from "./ui/ToastStack";
import { ConfirmDialog } from "./ui/ConfirmDialog";

function ViewSkeleton() {
  return (
    <div className="space-y-4 animate-page-in" aria-busy="true" aria-label="Loading view">
      <div className="flex items-center gap-3 rounded-3xl bg-white/90 border border-slate-200/70 p-4 shadow-2xs">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            className="absolute inset-0 h-full w-full animate-brand-orbit"
          >
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="rgba(12, 45, 92, 0.12)"
              strokeWidth="2.5"
            />
            <circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="#f5b800"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="34 90"
            />
          </svg>
          <BrandLogo size="sm" className="h-8 w-8 ring-0 shadow-none" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-40 rounded-full skeleton-shimmer" />
          <div className="h-2.5 w-64 max-w-full rounded-full skeleton-shimmer" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-64 rounded-3xl bg-white/85 border border-slate-200/70 p-5 space-y-3">
          <div className="h-32 w-full rounded-2xl skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded-full skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
        </div>
        <div className="h-64 rounded-3xl bg-white/85 border border-slate-200/70 p-5 space-y-3">
          <div className="h-32 w-full rounded-2xl skeleton-shimmer" />
          <div className="h-4 w-2/3 rounded-full skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

const MarketplaceView = dynamic(
  () => import("./MarketplaceView").then((m) => m.MarketplaceView),
  { loading: () => <ViewSkeleton /> }
);
const MaterialCalculatorView = dynamic(
  () => import("./MaterialCalculatorView").then((m) => m.MaterialCalculatorView),
  { loading: () => <ViewSkeleton /> }
);
const AiAssistantView = dynamic(
  () => import("./AiAssistantView").then((m) => m.AiAssistantView),
  { loading: () => <ViewSkeleton /> }
);
const ChatHubView = dynamic(
  () => import("./ChatHubView").then((m) => m.ChatHubView),
  { loading: () => <ViewSkeleton /> }
);
const QuotesCompareView = dynamic(
  () => import("./QuotesCompareView").then((m) => m.QuotesCompareView),
  { loading: () => <ViewSkeleton /> }
);
const ContractorCrmView = dynamic(
  () => import("./ContractorCrmView").then((m) => m.ContractorCrmView),
  { loading: () => <ViewSkeleton /> }
);
const AdminConsoleView = dynamic(
  () => import("./AdminConsoleView").then((m) => m.AdminConsoleView),
  { loading: () => <ViewSkeleton /> }
);
const ProfileView = dynamic(
  () => import("./ProfileView").then((m) => m.ProfileView),
  { loading: () => <ViewSkeleton /> }
);
const StoryViewerModal = dynamic(
  () => import("./StoryViewerModal").then((m) => m.StoryViewerModal),
  { ssr: false }
);
const BriefModal = dynamic(
  () => import("./BriefModal").then((m) => m.BriefModal),
  { ssr: false }
);
const CompanyDetailModal = dynamic(
  () => import("./CompanyDetailModal").then((m) => m.CompanyDetailModal),
  { ssr: false }
);
const ProductDetailModal = dynamic(
  () => import("./ProductDetailModal").then((m) => m.ProductDetailModal),
  { ssr: false }
);
const AuthModal = dynamic(
  () => import("./AuthModal").then((m) => m.AuthModal),
  { ssr: false }
);
const AccountSettingsModal = dynamic(
  () => import("./AccountSettingsModal").then((m) => m.AccountSettingsModal),
  { ssr: false }
);
const MultiQuoteRequestModal = dynamic(
  () =>
    import("./forms/MultiQuoteRequestModal").then(
      (m) => m.MultiQuoteRequestModal
    ),
  { ssr: false }
);
const AddProductModal = dynamic(
  () => import("./forms/AddProductModal").then((m) => m.AddProductModal),
  { ssr: false }
);
const AddPortfolioModal = dynamic(
  () => import("./forms/AddPortfolioModal").then((m) => m.AddPortfolioModal),
  { ssr: false }
);
const AddReminderModal = dynamic(
  () => import("./forms/AddReminderModal").then((m) => m.AddReminderModal),
  { ssr: false }
);
const SupportRequestModal = dynamic(
  () =>
    import("./forms/SupportRequestModal").then((m) => m.SupportRequestModal),
  { ssr: false }
);

type PrimaryTab = "feed" | "discover" | "tools" | "messages" | "profile" | "admin";
type ToolsSubTab = "calculator" | "assistant";
type MessagesSubTab = "chats" | "quotes" | "crm";

const LEGACY_DUMMY_PRODUCT_IDS = new Set([
  "prd-wp-eco",
  "prd-wp-std",
  "prd-wp-pro",
  "prd-bath-eco",
  "prd-bath-std",
  "prd-bath-pro",
  "prd-ter-eco",
  "prd-ter-std",
  "prd-ter-pro",
  "prd-wall-eco",
  "prd-wall-std",
  "prd-wall-pro",
  "prd-base-eco",
  "prd-base-std",
  "prd-base-pro",
  "prd-tank-eco",
  "prd-tank-std",
  "prd-tank-pro",
]);

const LEGACY_DUMMY_BRANDS = new Set([
  "shieldcrete",
  "dr. fixpro",
  "sikatech",
  "lankabond",
  "mapeitech",
  "fosrocpro",
  "xypexlk",
]);

function isLegacyDummyProduct(p: ConstructionProduct): boolean {
  return (
    LEGACY_DUMMY_PRODUCT_IDS.has(p.id) ||
    LEGACY_DUMMY_BRANDS.has((p.brand ?? "").trim().toLowerCase())
  );
}

const STORAGE_KEY = "buildlink_v2_waterproofing_v7";

export function BuildLinkApp() {
  const [language, setLanguage] = useState<Language>("en");
  const t = UI_COPY[language];
  const [activeTab, setActiveTab] = useState<PrimaryTab>("feed");
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>("calculator");
  const [messagesSubTab, setMessagesSubTab] = useState<MessagesSubTab>("chats");
  const [accounts, setAccounts] = useState<UserAccount[]>(INITIAL_ACCOUNTS);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup" | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [browserPushState, setBrowserPushState] = useState<
    "default" | "granted" | "denied" | "unsupported"
  >("default");
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);
  const [isSharedGuestView, setIsSharedGuestView] = useState(false);
  const [guestTimedPrompt, setGuestTimedPrompt] = useState(false);
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [deletedProductIds, setDeletedProductIds] = useState<string[]>([]);
  const [subscriptions, setSubscriptions] = useState<PromotionSubscription[]>([
    {
      id: "sub-mk-pro",
      planType: "verified_pro",
      companyId: "cmp-megakem",
      companyName: "Megakem",
      monthlyFeeLkr: 15000,
      status: "active",
      paymentRef: "BOC-2027-0101",
      startedAt: new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10),
      nextBillingDate: new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10),
      renewalsCount: 3,
    },
    {
      id: "sub-cs-prod",
      planType: "sponsored_product",
      companyId: "cmp-ceylonseal",
      companyName: "CeylonSeal Pro",
      productId: "prd-cs-flexshield-pu",
      productName: "CeylonSeal FlexShield PU-400",
      monthlyFeeLkr: 7500,
      status: "active",
      paymentRef: "COMB-2027-4492",
      startedAt: new Date(Date.now() - 25 * 86_400_000).toISOString().slice(0, 10),
      nextBillingDate: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10),
      renewalsCount: 1,
    },
  ]);
  const [appNotifications, setAppNotifications] = useState<AppNotification[]>(
    []
  );
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    if (typeof window !== "undefined") {
      if ("Notification" in window) {
        setBrowserPushState(Notification.permission);
      } else {
        setBrowserPushState("unsupported");
      }
    }
  }, []);

  const handleRequestBrowserPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      notify("Browser push notifications are not supported on this device.", "info");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setBrowserPushState(perm);
      if (perm === "granted") {
        notify("Push notifications enabled! You'll get live alerts.");
        try {
          new Notification("SealMate Notifications Active", {
            body: "You'll now receive instant alerts for chats, comments, and approvals.",
            icon: "/images/logos/sealmate-logo.png",
          });
        } catch {
          // Ignore service-worker-only browser restriction
        }
      } else if (perm === "denied") {
        notify("Notifications blocked in browser settings.", "warning");
      }
    } catch {
      notify("Could not request notification permission.", "warning");
    }
  };

  const pushNotification = useCallback(
    (title: string, body: string, type: AppNotification["type"] = "social") => {
      setAppNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title,
          body,
          timeAgo: "Just now",
          read: false,
          type,
        },
        ...prev.slice(0, 24),
      ]);
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification(title, {
            body,
            icon: "/images/logos/sealmate-logo.png",
          });
        } catch {
          // Ignore browsers requiring SW registration for Notification constructor
        }
      }
    },
    []
  );

  const unreadNotifCount = appNotifications.filter((n) => !n.read).length;

  const currentAccount =
    accounts.find((a) => a.id === activeAccountId) ?? null;
  const role: UserRole = currentAccount?.role ?? "homeowner";
  const canAccessCrm = role === "company" || role === "admin";

  const [globalSearch, setGlobalSearch] = useState("");
  const deferredSearch = useDeferredValue(globalSearch);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const supabaseLive = isSupabaseConfigured();
  const firebaseConfigured = isFirebaseConfigured();
  const [firebaseStatus, setFirebaseStatus] = useState<
    "connecting" | "connected" | "offline"
  >(firebaseConfigured ? "connecting" : "offline");
  const [firebaseSyncedUid, setFirebaseSyncedUid] = useState<string | null>(
    null
  );
  const currentAccountRef = useRef<UserAccount | null>(currentAccount);
  currentAccountRef.current = currentAccount;
  const firebaseSyncedUidRef = useRef<string | null>(firebaseSyncedUid);
  firebaseSyncedUidRef.current = firebaseSyncedUid;

  const notify = useCallback(
    (message: string, tone: ToastItem["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape" && accountMenuOpen) {
        setAccountMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleShortcut);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [accountMenuOpen]);

  // App state (local persistence)
  const [posts, setPosts] = useState<SocialPost[]>(INITIAL_SOCIAL_POSTS);
  const [followedCompanyIds, setFollowedCompanyIds] = useState<string[]>([
    "cmp-megakem",
  ]);
  const [companies, setCompanies] = useState<ConstructionCompany[]>(COMPANIES);
  const [products, setProducts] = useState<ConstructionProduct[]>(PRODUCTS);

  // Always strip any legacy dummy products even across HMR / cached state
  useEffect(() => {
    setProducts((prev) => {
      const cleaned = prev.filter((p) => !isLegacyDummyProduct(p));
      return cleaned.length === prev.length ? prev : cleaned;
    });
  }, []);
  const [conversations, setConversations] = useState<Conversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [quotes, setQuotes] = useState<ProjectQuote[]>(INITIAL_QUOTES);
  const [siteVisits, setSiteVisits] = useState<SiteVisit[]>(INITIAL_SITE_VISITS);
  const [reviews, setReviews] = useState<VerifiedReview[]>(INITIAL_REVIEWS);
  const [reminders, setReminders] =
    useState<MaintenanceReminder[]>(INITIAL_REMINDERS);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);

  const [activeConversationId, setActiveConversationId] = useState<string>(
    INITIAL_CONVERSATIONS[0]?.id ?? ""
  );
  const [calculatorPreset, setCalculatorPreset] = useState<{
    serviceId?: string;
    tier?: ProductTier;
  }>({});

  const [detailCompany, setDetailCompany] = useState<ConstructionCompany | null>(
    null
  );
  const [detailProduct, setDetailProduct] = useState<ConstructionProduct | null>(
    null
  );
  const [briefTarget, setBriefTarget] = useState<{
    company: ConstructionCompany;
    serviceId?: string;
    prefillProduct?: ConstructionProduct;
  } | null>(null);
  const [multiQuoteOpen, setMultiQuoteOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [addPortfolioOpen, setAddPortfolioOpen] = useState(false);
  const [addReminderOpen, setAddReminderOpen] = useState(false);
  const [supportModalCategory, setSupportModalCategory] = useState<
    null | "general_support" | "cida_verification" | "warranty_claim" | "report_listing"
  >(null);
  const [hydrated, setHydrated] = useState(false);
  const [authTransitionLabel, setAuthTransitionLabel] = useState<string | null>(
    null
  );
  const authTimerRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = authTimerRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const runAuthTransition = useCallback((label: string, callback: () => void) => {
    authTimerRef.current.forEach((id) => window.clearTimeout(id));
    authTimerRef.current = [];
    setAuthTransitionLabel(label);
    const t1 = window.setTimeout(() => {
      callback();
      const t2 = window.setTimeout(() => {
        setAuthTransitionLabel(null);
      }, 260);
      authTimerRef.current.push(t2);
    }, 420);
    authTimerRef.current.push(t1);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const data = parsed as Record<string, unknown>;
          if (
            data.language === "en" ||
            data.language === "si" ||
            data.language === "ta"
          )
            setLanguage(data.language);
          const LEGACY_DUMMY_ACCOUNT_IDS = new Set([
            "acc-homeowner-kasun",
            "acc-company-apex",
          ]);
          const LEGACY_DUMMY_COMPANY_IDS = new Set([
            "cmp-apex",
            "cmp-horizon",
            "cmp-urbancoat",
            "cmp-summit",
            "cmp-kandyshield",
            "cmp-southerncoast",
          ]);
          const LEGACY_DUMMY_POST_IDS = new Set(["post-1", "post-2", "post-3"]);

          if (Array.isArray(data.accounts) && data.accounts.length > 0) {
            const restoredAccs = (data.accounts as UserAccount[])
              .filter((a) => !LEGACY_DUMMY_ACCOUNT_IDS.has(a.id))
              .map((a) =>
                a.id === "acc-company-megakem" ? { ...a, name: "Megakem" } : a
              );
            const existingAccIds = new Set(restoredAccs.map((a) => a.id));
            const missingSeedAccs = INITIAL_ACCOUNTS.filter(
              (a) =>
                (a.id === "acc-company-megakem" ||
                  a.id === "acc-homeowner-kasun" ||
                  a.id === "acc-company-ceylonseal" ||
                  a.id.startsWith("acc-imp-")) &&
                !existingAccIds.has(a.id)
            );
            setAccounts(
              missingSeedAccs.length > 0
                ? [...restoredAccs, ...missingSeedAccs]
                : restoredAccs
            );
          }
          if (
            data.activeAccountId === null ||
            typeof data.activeAccountId === "string"
          ) {
            setActiveAccountId(
              typeof data.activeAccountId === "string" &&
                LEGACY_DUMMY_ACCOUNT_IDS.has(data.activeAccountId)
                ? null
                : data.activeAccountId
            );
          }
          if (Array.isArray(data.posts)) {
            const seedPostById = new Map(
              INITIAL_SOCIAL_POSTS.map((p) => [p.id, p])
            );
            const restoredPosts = (data.posts as SocialPost[])
              .filter((p) => !LEGACY_DUMMY_POST_IDS.has(p.id))
              .map((p) => {
                const seed = seedPostById.get(p.id);
                const patched =
                  p.id === "post-megakem-1" ? { ...p, authorName: "Megakem" } : p;
                if (seed && !patched.imageUrl && seed.imageUrl) {
                  return {
                    ...patched,
                    imageUrl: seed.imageUrl,
                    imageUrls: seed.imageUrls,
                  };
                }
                return patched;
              });
            const existingPostIds = new Set(restoredPosts.map((p) => p.id));
            const missingSeedPosts = INITIAL_SOCIAL_POSTS.filter(
              (p) => !existingPostIds.has(p.id)
            );
            setPosts(
              missingSeedPosts.length > 0
                ? [...missingSeedPosts, ...restoredPosts]
                : restoredPosts
            );
          }
          if (Array.isArray(data.followedCompanyIds))
            setFollowedCompanyIds(
              (data.followedCompanyIds as string[]).filter(
                (id) => !LEGACY_DUMMY_COMPANY_IDS.has(id)
              )
            );
          if (Array.isArray(data.companies)) {
            const restoredCmps = (data.companies as ConstructionCompany[])
              .filter((c) => !LEGACY_DUMMY_COMPANY_IDS.has(c.id))
              .map((c) =>
                c.id === "cmp-megakem" ? { ...c, name: "Megakem" } : c
              );
            const existingCmpIds = new Set(restoredCmps.map((c) => c.id));
            const missingSeedCmps = COMPANIES.filter(
              (c) =>
                (c.id === "cmp-megakem" ||
                  c.id === "cmp-ceylonseal" ||
                  c.id.startsWith("cmp-imp-")) &&
                !existingCmpIds.has(c.id)
            );
            setCompanies(
              missingSeedCmps.length > 0
                ? [...restoredCmps, ...missingSeedCmps]
                : restoredCmps
            );
          }
          const restoredDeletedProductIds = Array.isArray(data.deletedProductIds)
            ? (data.deletedProductIds as string[])
            : [];
          if (restoredDeletedProductIds.length > 0) {
            setDeletedProductIds(restoredDeletedProductIds);
          }
          const deletedProdSet = new Set(restoredDeletedProductIds);

          if (Array.isArray(data.products)) {
            const seedCatalogById = new Map(
              PRODUCTS.filter(
                (p) => p.id.startsWith("prd-mk-") || p.id.startsWith("prd-cs-")
              ).map((p) => [p.id, p])
            );
            const restoredProds = (data.products as ConstructionProduct[])
              .filter(
                (p) => !deletedProdSet.has(p.id) && !isLegacyDummyProduct(p)
              )
              .map((p) => seedCatalogById.get(p.id) ?? p);
            const existingIds = new Set(restoredProds.map((p) => p.id));
            const missingSeedProds = PRODUCTS.filter(
              (p) =>
                (p.id.startsWith("prd-mk-") || p.id.startsWith("prd-cs-")) &&
                !existingIds.has(p.id) &&
                !deletedProdSet.has(p.id)
            );
            setProducts(
              missingSeedProds.length > 0
                ? [...missingSeedProds, ...restoredProds]
                : restoredProds
            );
          }
          if (Array.isArray(data.conversations)) {
            const restoredConvs = data.conversations as Conversation[];
            setConversations(restoredConvs);
            if (restoredConvs.length > 0) {
              setActiveConversationId(restoredConvs[0].id);
            }
          }
          if (Array.isArray(data.quotes))
            setQuotes(data.quotes as ProjectQuote[]);
          if (Array.isArray(data.siteVisits))
            setSiteVisits(data.siteVisits as SiteVisit[]);
          if (Array.isArray(data.reviews))
            setReviews(data.reviews as VerifiedReview[]);
          if (Array.isArray(data.reminders))
            setReminders(data.reminders as MaintenanceReminder[]);
          if (Array.isArray(data.auditLogs))
            setAuditLogs(data.auditLogs as AdminAuditEntry[]);
          if (Array.isArray(data.subscriptions))
            setSubscriptions(data.subscriptions as PromotionSubscription[]);
          if (Array.isArray(data.appNotifications))
            setAppNotifications(
              (data.appNotifications as AppNotification[]).filter(
                (n) => n.id !== "n-welcome"
              )
            );
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
    setHydrated(true);
  }, []);

  // Real-time Firebase Auth & Firestore connection (free Spark tier)
  useEffect(() => {
    if (!hydrated || !firebaseConfigured) return;

    const unsub = subscribeToFirebaseRealtime({
      onStatusChange: (status) => setFirebaseStatus(status),
      onRemotePosts: (remotePosts) => {
        if (remotePosts.length === 0) return;
        setPosts((prev) => {
          const prevById = new Map(prev.map((p) => [p.id, p]));
          const novel = remotePosts.filter((rp) => !prevById.has(rp.id));

          // Notify like Facebook when a followed account publishes a new post
          const activeAcc = currentAccountRef.current;
          if (activeAcc && novel.length > 0) {
            const followedIds = new Set(activeAcc.followedCompanyIds ?? []);
            for (const rp of novel) {
              const isOwn =
                rp.authorId === activeAcc.id ||
                rp.authorId === firebaseSyncedUidRef.current ||
                (Boolean(activeAcc.companyId) &&
                  rp.companyId === activeAcc.companyId);
              if (
                !isOwn &&
                rp.companyId &&
                followedIds.has(rp.companyId)
              ) {
                pushNotification(
                  `${rp.authorName} shared a new post`,
                  rp.headline || rp.caption.slice(0, 80),
                  "social"
                );
              }
            }
          }

          // Also sync remote like counts & notify if your own post gets liked
          const updatedPrev = prev.map((existing) => {
            const remote = remotePosts.find((r) => r.id === existing.id);
            if (!remote) return existing;
            if (remote.likes > existing.likes && activeAcc) {
              const isMine =
                existing.authorId === activeAcc.id ||
                existing.authorId === firebaseSyncedUidRef.current ||
                (Boolean(activeAcc.companyId) &&
                  existing.companyId === activeAcc.companyId);
              if (isMine) {
                pushNotification(
                  "New like on your post",
                  `Someone liked "${existing.headline || existing.caption.slice(0, 50)}"`,
                  "social"
                );
              }
            }
            return remote.likes !== existing.likes
              ? { ...existing, likes: remote.likes }
              : existing;
          });

          return novel.length > 0 ? [...novel, ...updatedPrev] : updatedPrev;
        });
      },
      onRemoteCompanies: (remoteCompanies) => {
        if (remoteCompanies.length === 0) return;
        setCompanies((prev) => {
          const byId = new Map(prev.map((c) => [c.id, c]));
          for (const rc of remoteCompanies) {
            const existing = byId.get(rc.id);
            if (!existing) {
              byId.set(rc.id, rc);
            } else {
              byId.set(rc.id, {
                ...existing,
                name: rc.name || existing.name,
                tagline: rc.tagline || existing.tagline,
                description: rc.description || existing.description,
                city: rc.city || existing.city,
                serviceIds:
                  rc.serviceIds.length > 0 ? rc.serviceIds : existing.serviceIds,
                offeringType: rc.offeringType ?? existing.offeringType,
                coverImageUrl: rc.coverImageUrl || existing.coverImageUrl,
              });
            }
          }
          return Array.from(byId.values());
        });
      },
      onRemoteReports: (remoteReports) => {
        if (remoteReports.length === 0) return;
        setReports((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const novel = remoteReports.filter((rr) => !existingIds.has(rr.id));
          return novel.length > 0 ? [...novel, ...prev] : prev;
        });
      },
    });

    return () => {
      unsub?.();
    };
  }, [hydrated, firebaseConfigured]);

  // Keep Firebase Auth session & company ownership doc synced with active SealMate account
  useEffect(() => {
    if (!hydrated || !firebaseConfigured || !currentAccount) {
      setFirebaseSyncedUid(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const fbUser = await syncFirebaseSignIn(currentAccount);
      if (cancelled) return;
      if (
        fbUser &&
        currentAccount.role === "company" &&
        currentAccount.companyId
      ) {
        const myCompany = companies.find(
          (c) => c.id === currentAccount.companyId
        );
        if (myCompany) {
          await ensureCompanyDocInFirestore(myCompany);
        }
      }
      if (!cancelled) {
        setFirebaseSyncedUid(fbUser?.uid ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Re-sync only when the active user's identity changes (not on every profile tweak)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hydrated,
    firebaseConfigured,
    currentAccount?.id,
    currentAccount?.email,
    currentAccount?.phone,
    currentAccount?.role,
    currentAccount?.companyId,
  ]);

  // Real-time conversations & messages subscription (runs after user/company Firestore docs are synced)
  useEffect(() => {
    if (!hydrated || !firebaseConfigured || !firebaseSyncedUid) return;

    const unsub = subscribeToUserConversations({
      uid: firebaseSyncedUid,
      companyId:
        currentAccount?.role === "company"
          ? currentAccount.companyId
          : undefined,
      isAdmin: currentAccount?.role === "admin",
      onRemoteConversations: (remoteConvs, syncedMessageConvIds) => {
        if (remoteConvs.length === 0) return;
        setConversations((prev) => {
          const byId = new Map(prev.map((c) => [c.id, c]));
          for (const rc of remoteConvs) {
            const existing = byId.get(rc.id);
            const messages =
              existing && !syncedMessageConvIds.has(rc.id)
                ? (() => {
                    const msgMap = new Map(
                      existing.messages.map((m) => [m.id, m])
                    );
                    for (const rm of rc.messages) {
                      if (!msgMap.has(rm.id)) {
                        msgMap.set(rm.id, rm);
                      }
                    }
                    return Array.from(msgMap.values());
                  })()
                : rc.messages;
            // Infer stage if conversation is still "new" in Firestore but already has a site visit or quote message
            let resolvedStage = rc.stage;
            if (resolvedStage === "new") {
              if (messages.some((m) => m.type === "quote")) {
                resolvedStage = "quoted";
              } else if (messages.some((m) => m.type === "site_visit")) {
                resolvedStage = "site_visit";
              }
            }
            if (!existing) {
              byId.set(rc.id, { ...rc, stage: resolvedStage, messages });
            } else {
              byId.set(rc.id, {
                ...existing,
                stage: resolvedStage,
                updatedAt: rc.updatedAt || existing.updatedAt,
                messages,
              });
            }
          }
          return Array.from(byId.values());
        });
      },
      onRemoteConversationRemoved: (removedId) => {
        setConversations((prev) => prev.filter((c) => c.id !== removedId));
      },
    });

    const unsubQuotes = subscribeToUserQuotes({
      uid: firebaseSyncedUid,
      companyId:
        currentAccount?.role === "company"
          ? currentAccount.companyId
          : undefined,
      onRemoteQuotes: (remoteQuotes) => {
        if (remoteQuotes.length === 0) return;
        setQuotes((prev) => {
          const byId = new Map(prev.map((q) => [q.id, q]));
          for (const rq of remoteQuotes) {
            byId.set(rq.id, rq);
          }
          return Array.from(byId.values());
        });
      },
    });

    return () => {
      unsub?.();
      unsubQuotes?.();
    };
  }, [
    hydrated,
    firebaseConfigured,
    firebaseSyncedUid,
    currentAccount?.role,
    currentAccount?.companyId,
  ]);

  // Read shared post (?post=<id>) or company (?company=<id>) link on initial load
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get("post");
    const sharedCompanyId = params.get("company");
    if (sharedId) {
      setHighlightedPostId(sharedId);
      setIsSharedGuestView(true);
      setActiveTab("feed");
    } else if (sharedCompanyId) {
      setIsSharedGuestView(true);
      setActiveTab("discover");
      const found = companies.find((c) => c.id === sharedCompanyId);
      if (found) setDetailCompany(found);
    }
  }, []);

  // Shared-link guest preview timer: show Sign In / Register popup after 1m 30s (90 seconds)
  useEffect(() => {
    if (!hydrated || currentAccount || !isSharedGuestView) {
      setGuestTimedPrompt(false);
      return;
    }
    const timerId = window.setTimeout(() => {
      setGuestTimedPrompt(true);
      setAuthModalMode("signin");
    }, 90 * 1000);
    return () => window.clearTimeout(timerId);
  }, [hydrated, currentAccount, isSharedGuestView]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          language,
          accounts,
          activeAccountId,
          posts,
          followedCompanyIds,
          companies,
          products,
          conversations,
          quotes,
          siteVisits,
          reviews,
          reminders,
          auditLogs,
          subscriptions,
          appNotifications,
          deletedProductIds,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    language,
    accounts,
    activeAccountId,
    posts,
    followedCompanyIds,
    companies,
    products,
    conversations,
    quotes,
    siteVisits,
    reviews,
    reminders,
    auditLogs,
    subscriptions,
    appNotifications,
    deletedProductIds,
  ]);

  // Per-account isolation: each account sees its own chats (and companies see both incoming & outgoing chats)
  const visibleConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (!currentAccount) return false;
      if (role === "admin") return true;
      if (role === "company") {
        return (
          (Boolean(currentAccount.companyId) &&
            c.companyId === currentAccount.companyId) ||
          c.ownerAccountId === currentAccount.id ||
          (Boolean(firebaseSyncedUid) && c.ownerAccountId === firebaseSyncedUid)
        );
      }
      if (c.ownerAccountId) {
        return (
          c.ownerAccountId === currentAccount.id ||
          (Boolean(firebaseSyncedUid) && c.ownerAccountId === firebaseSyncedUid)
        );
      }
      return (
        c.homeownerName.trim().toLowerCase() ===
        currentAccount.name.trim().toLowerCase()
      );
    });
  }, [conversations, currentAccount, role, firebaseSyncedUid]);

  // Keep activeConversationId aligned with the currently signed-in account's chats
  useEffect(() => {
    if (visibleConversations.length === 0) {
      if (activeConversationId !== "") setActiveConversationId("");
      return;
    }
    const stillVisible = visibleConversations.some(
      (c) => c.id === activeConversationId
    );
    if (!stillVisible) {
      setActiveConversationId(visibleConversations[0].id);
    }
  }, [visibleConversations, activeConversationId]);

  const visibleConversationIds = new Set(visibleConversations.map((c) => c.id));
  const visibleQuotes =
    role === "admin"
      ? quotes
      : quotes.filter((q) => visibleConversationIds.has(q.conversationId));
  const visibleSiteVisits = useMemo(() => {
    const visitKey = (
      conversationId: string,
      date: string,
      timeSlot: string,
      address: string
    ) => `${conversationId}|${date}|${timeSlot}|${address}`;

    const byKey = new Map<string, SiteVisit>();
    const base =
      role === "admin"
        ? siteVisits
        : siteVisits.filter((v) => visibleConversationIds.has(v.conversationId));
    for (const v of base) {
      byKey.set(visitKey(v.conversationId, v.date, v.timeSlot, v.address), v);
    }

    for (const conv of visibleConversations) {
      const cmp = companies.find((c) => c.id === conv.companyId);
      for (const msg of conv.messages) {
        if (msg.type === "site_visit" && msg.siteVisit) {
          const key = visitKey(
            conv.id,
            msg.siteVisit.date,
            msg.siteVisit.timeSlot,
            msg.siteVisit.address
          );
          const bodyLower = msg.body.toLowerCase();
          const msgStatus: SiteVisit["status"] = bodyLower.includes("completed")
            ? "completed"
            : bodyLower.includes("declined")
              ? "declined"
              : bodyLower.includes("confirmed")
                ? "confirmed"
                : "requested";
          const existing = byKey.get(key);
          if (!existing) {
            byKey.set(key, {
              id: `sv-msg-${msg.id}`,
              conversationId: conv.id,
              companyId: conv.companyId,
              companyName: cmp?.name ?? "Contractor",
              date: msg.siteVisit.date,
              timeSlot: msg.siteVisit.timeSlot,
              address: msg.siteVisit.address,
              status: msgStatus,
            });
          } else if (msgStatus !== "requested") {
            byKey.set(key, { ...existing, status: msgStatus });
          }
        }
      }
    }
    return Array.from(byKey.values());
  }, [role, siteVisits, visibleConversationIds, visibleConversations, companies]);

  const activeFollowedCompanyIds =
    currentAccount?.followedCompanyIds ?? [];

  const totalUnread = visibleConversations.reduce(
    (sum, c) => sum + c.unreadCount,
    0
  );
  const pendingQuotesCount = visibleQuotes.filter(
    (q) => q.status === "pending"
  ).length;

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );
  };

  const handleSendMessage = (
    conversationId: string,
    message: Omit<ChatMessage, "id" | "timestamp">
  ) => {
    const newMsg: ChatMessage = {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: "Just now",
    };
    const targetConv = conversations.find((c) => c.id === conversationId);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, updatedAt: "Just now", messages: [...c.messages, newMsg] }
          : c
      )
    );
    if (targetConv) {
      void saveConversationMessageToFirestore(
        { ...targetConv, updatedAt: "Just now" },
        newMsg
      );
    }
  };

  const handleDeleteMessage = (conversationId: string, messageId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: c.messages.filter((m) => m.id !== messageId) }
          : c
      )
    );
    void deleteMessageFromFirestore(conversationId, messageId);
    notify("Message deleted");
  };

  const handleDeleteConversation = (conversationId: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    if (activeConversationId === conversationId) {
      setActiveConversationId("");
    }
    void deleteConversationFromFirestore(conversationId);
    notify("Chat deleted");
  };

  const handleDeleteAllConversations = () => {
    const idsToDelete = new Set(visibleConversations.map((c) => c.id));
    if (idsToDelete.size === 0) return;
    setConversations((prev) => prev.filter((c) => !idsToDelete.has(c.id)));
    setActiveConversationId("");
    idsToDelete.forEach((id) => {
      void deleteConversationFromFirestore(id);
    });
    notify("All chats deleted");
  };

  const handleOpenDirectChat = useCallback(
    (
      company: ConstructionCompany,
      serviceId?: string,
      prefillProduct?: ConstructionProduct
    ) => {
      const senderDisplayName = currentAccount?.name ?? "Verified Homeowner";
      const resolvedServiceId =
        serviceId ?? company.serviceIds[0] ?? SERVICES[0]?.id ?? "";
      const srv =
        SERVICES.find((s) => s.id === resolvedServiceId) ?? SERVICES[0];

      const existing = visibleConversations.find(
        (c) => c.companyId === company.id
      );
      if (existing) {
        if (prefillProduct) {
          const prodMsg: ChatMessage = {
            id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            senderRole: "homeowner",
            senderName: senderDisplayName,
            type: "product_kit",
            body: `Hi ${company.name}, I'd like to chat about using ${prefillProduct.name} (${prefillProduct.brand}).`,
            productIds: [prefillProduct.id],
            timestamp: "Just now",
          };
          setConversations((prev) =>
            prev.map((c) =>
              c.id === existing.id
                ? {
                    ...c,
                    unreadCount: 0,
                    updatedAt: "Just now",
                    messages: [...c.messages, prodMsg],
                  }
                : c
            )
          );
          void saveConversationMessageToFirestore(existing, prodMsg);
        } else {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === existing.id ? { ...c, unreadCount: 0 } : c
            )
          );
        }
        setActiveConversationId(existing.id);
      } else {
        const newConvId = `conv-${Date.now()}`;
        const initialMessages: ChatMessage[] = prefillProduct
          ? [
              {
                id: `m-${Date.now()}-1`,
                senderRole: "homeowner",
                senderName: senderDisplayName,
                type: "product_kit",
                body: `Hi ${company.name}, I'd like to chat about ${prefillProduct.name} (${prefillProduct.brand}) for my project.`,
                productIds: [prefillProduct.id],
                timestamp: "Just now",
              },
            ]
          : [
              {
                id: `m-${Date.now()}-1`,
                senderRole: "homeowner",
                senderName: senderDisplayName,
                type: "text",
                body: `Hi ${company.name}, I'd like to chat about ${srv?.name ?? "waterproofing services"}.`,
                timestamp: "Just now",
              },
            ];

        const newConv: Conversation = {
          id: newConvId,
          ownerAccountId: currentAccount?.id,
          homeownerName: senderDisplayName,
          companyId: company.id,
          serviceId: resolvedServiceId,
          projectTitle: prefillProduct
            ? `${prefillProduct.name} Inquiry`
            : `${srv?.name ?? "Waterproofing"} Chat`,
          stage: "new",
          budgetEstimate: Math.round((srv?.avgLaborRate ?? 450) * 500),
          areaSqFt: 500,
          location: currentAccount?.city ?? company.city,
          unreadCount: 0,
          updatedAt: "Just now",
          messages: initialMessages,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConvId);
        void saveConversationToFirestore(newConv);
      }

      setDetailCompany(null);
      setDetailProduct(null);
      setMessagesSubTab("chats");
      setActiveTab("messages");
      notify(`Chat opened with ${company.name}`);
    },
    [
      visibleConversations,
      currentAccount?.id,
      currentAccount?.city,
      currentAccount?.name,
      notify,
    ]
  );

  const handleSubmitBrief = (data: {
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
  }) => {
    const srv = SERVICES.find((s) => s.id === data.serviceId) ?? SERVICES[0];
    const senderDisplayName = currentAccount?.name ?? "Verified Homeowner";
    const newConvId = `conv-${Date.now()}`;
    const messages: ChatMessage[] = [
      {
        id: `m-${Date.now()}-1`,
        senderRole: "homeowner",
        senderName: senderDisplayName,
        type: "brief",
        body: data.notes,
        timestamp: "Just now",
        briefSummary: {
          serviceName: srv.name,
          areaSqFt: data.areaSqFt,
          budgetTier: data.budgetTier,
          timeline: data.timeline,
          location: data.location,
        },
      },
    ];

    if (data.attachmentName) {
      messages.push({
        id: `m-${Date.now()}-2`,
        senderRole: "homeowner",
        senderName: senderDisplayName,
        type: "attachment",
        body: "Attached site reference file.",
        attachmentName: data.attachmentName,
        timestamp: "Just now",
      });
    }

    if (data.prefillProductId) {
      messages.push({
        id: `m-${Date.now()}-3`,
        senderRole: "homeowner",
        senderName: senderDisplayName,
        type: "product_kit",
        body: "Interested in using this product from the SealMate catalog:",
        productIds: [data.prefillProductId],
        timestamp: "Just now",
      });
    }

    const newConv: Conversation = {
      id: newConvId,
      ownerAccountId: currentAccount?.id,
      homeownerName: senderDisplayName,
      companyId: data.companyId,
      serviceId: data.serviceId,
      projectTitle: data.title,
      stage: "new",
      budgetEstimate: Math.round(data.areaSqFt * srv.avgLaborRate * 1.5),
      areaSqFt: data.areaSqFt,
      location: data.location,
      unreadCount: 0,
      updatedAt: "Just now",
      messages,
    };

    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConvId);
    void saveConversationToFirestore(newConv);
    setBriefTarget(null);
    setMessagesSubTab("chats");
    setActiveTab("messages");
    const targetCompany = companies.find((c) => c.id === data.companyId);
    notify(
      `Project brief sent to ${targetCompany?.name ?? "contractor"}`
    );
  };

  const handleOpenSupportChat = useCallback(
    (initialSupportMessage?: { subject: string; body: string }) => {
      const senderDisplayName = currentAccount?.name ?? "SealMate User";
      const existing = visibleConversations.find(
        (c) => c.companyId === "cmp-sealmate-support"
      );
      if (existing) {
        if (initialSupportMessage) {
          const msg: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            senderRole: "homeowner",
            senderName: senderDisplayName,
            type: "text",
            body: `[${initialSupportMessage.subject}] ${initialSupportMessage.body}`,
            timestamp: "Just now",
          };
          setConversations((prev) =>
            prev.map((c) =>
              c.id === existing.id
                ? {
                    ...c,
                    updatedAt: "Just now",
                    messages: [...c.messages, msg],
                  }
                : c
            )
          );
          void saveConversationMessageToFirestore(existing, msg);
        }
        setActiveConversationId(existing.id);
      } else {
        const newConvId = `conv-support-${Date.now()}`;
        const firstMsg: ChatMessage = {
          id: `msg-${Date.now()}-1`,
          senderRole: "homeowner",
          senderName: senderDisplayName,
          type: "text",
          body: initialSupportMessage
            ? `[${initialSupportMessage.subject}] ${initialSupportMessage.body}`
            : "Hi SealMate Support, I need assistance with my account or project.",
          timestamp: "Just now",
        };
        const newConv: Conversation = {
          id: newConvId,
          ownerAccountId: currentAccount?.id,
          homeownerName: senderDisplayName,
          companyId: "cmp-sealmate-support",
          serviceId: SERVICES[0]?.id ?? "srv-waterproofing",
          projectTitle:
            initialSupportMessage?.subject || "SealMate Help & Support",
          stage: "new",
          budgetEstimate: 0,
          areaSqFt: 0,
          location: currentAccount?.city || "Sri Lanka",
          unreadCount: 0,
          updatedAt: "Just now",
          messages: [firstMsg],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConvId);
        void saveConversationToFirestore(newConv);
      }
      setMessagesSubTab("chats");
      setActiveTab("messages");
    },
    [visibleConversations, currentAccount?.id, currentAccount?.name, currentAccount?.city]
  );

  const handleCreateQuote = (
    conversationId: string,
    payload: {
      title: string;
      laborCost: number;
      estimatedDays: number;
      productId: string;
      quantity: number;
    }
  ) => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const cmp = companies.find((c) => c.id === conv.companyId);
    const srv = SERVICES.find((s) => s.id === conv.serviceId);
    const prod = products.find((p) => p.id === payload.productId) ?? products[0];
    if (!prod) return;

    const safeQty = Math.max(1, Number.isFinite(payload.quantity) ? payload.quantity : 1);
    const safeLabor = Math.max(0, Number.isFinite(payload.laborCost) ? payload.laborCost : 0);
    const safeDays = Math.max(1, Number.isFinite(payload.estimatedDays) ? payload.estimatedDays : 1);
    const materialCost = prod.unitPrice * safeQty;
    const totalCost = materialCost + safeLabor;
    const quoteId = `qt-${Math.floor(100 + Math.random() * 900)}`;
    const validUntilDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);

    const newQuote: ProjectQuote = {
      id: quoteId,
      conversationId,
      companyId: conv.companyId,
      companyName: cmp?.name ?? "Contractor",
      serviceId: conv.serviceId,
      serviceName: srv?.name ?? "Construction Service",
      title: payload.title,
      laborCost: safeLabor,
      materials: [
        {
          productId: prod.id,
          productName: prod.name,
          brand: prod.brand,
          tier: prod.tier,
          quantity: safeQty,
          unit: prod.unit,
          unitPrice: prod.unitPrice,
        },
      ],
      totalCost,
      estimatedDays: safeDays,
      validUntil: validUntilDate,
      status: "pending",
      createdAt: "Just now",
    };

    setQuotes((prev) => [newQuote, ...prev]);
    void saveQuoteToFirestore(newQuote, conversationId);
    handleSendMessage(conversationId, {
      senderRole: "company",
      senderName: cmp?.name ?? "Contractor",
      type: "quote",
      body: `Sent itemized quote (${quoteId.toUpperCase()}) including materials and labor.`,
      quoteId,
    });
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, stage: "quoted" } : c))
    );
    void updateConversationStageInFirestore(conversationId, "quoted");
  };

  const handleUpdateQuoteStatus = (
    quoteId: string,
    status: "accepted" | "declined"
  ) => {
    const target = quotes.find((q) => q.id === quoteId);
    setQuotes((prev) =>
      prev.map((q) => (q.id === quoteId ? { ...q, status } : q))
    );
    void updateQuoteStatusInFirestore(quoteId, status);
    if (target && status === "accepted") {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === target.conversationId ? { ...c, stage: "won" } : c
        )
      );
      void updateConversationStageInFirestore(target.conversationId, "won");
      notify(`Quote ${quoteId.toUpperCase()} accepted — project moved to Won`);
    } else if (target) {
      notify(`Quote ${quoteId.toUpperCase()} declined`, "info");
    }
  };

  const handleBookSiteVisit = (
    conversationId: string,
    visit: { date: string; timeSlot: string; address: string }
  ) => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const cmp = companies.find((c) => c.id === conv.companyId);

    const newVisit: SiteVisit = {
      id: `sv-${Date.now()}`,
      conversationId,
      companyId: conv.companyId,
      companyName: cmp?.name ?? "Contractor",
      date: visit.date,
      timeSlot: visit.timeSlot,
      address: visit.address,
      status: "requested",
    };

    setSiteVisits((prev) => [newVisit, ...prev]);
    handleSendMessage(conversationId, {
      senderRole: role === "company" ? "company" : "homeowner",
      senderName:
        role === "company" ? cmp?.name ?? "Contractor" : conv.homeownerName,
      type: "site_visit",
      body: `Site inspection scheduled for ${visit.date} (${visit.timeSlot}).`,
      siteVisit: visit,
    });
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId ? { ...c, stage: "site_visit" } : c
      )
    );
    void updateConversationStageInFirestore(conversationId, "site_visit");
    notify(`Site visit requested for ${visit.date} (${visit.timeSlot})`);
  };

  const handleUpdateSiteVisitStatus = (
    visit: SiteVisit,
    status: "confirmed" | "declined" | "completed"
  ) => {
    setSiteVisits((prev) => {
      const match = prev.some(
        (v) =>
          v.id === visit.id ||
          (v.conversationId === visit.conversationId &&
            v.date === visit.date &&
            v.timeSlot === visit.timeSlot &&
            v.address === visit.address)
      );
      if (match) {
        return prev.map((v) =>
          v.id === visit.id ||
          (v.conversationId === visit.conversationId &&
            v.date === visit.date &&
            v.timeSlot === visit.timeSlot &&
            v.address === visit.address)
            ? { ...v, status }
            : v
        );
      }
      return [{ ...visit, status }, ...prev];
    });

    const conv = conversations.find((c) => c.id === visit.conversationId);
    const cmp = companies.find((c) => c.id === visit.companyId);
    const statusBody =
      status === "confirmed"
        ? `Site inspection confirmed for ${visit.date} (${visit.timeSlot}).`
        : status === "completed"
          ? `Site inspection completed for ${visit.date} (${visit.timeSlot}).`
          : `Site inspection declined for ${visit.date} (${visit.timeSlot}).`;

    if (conv) {
      handleSendMessage(visit.conversationId, {
        senderRole: role === "company" ? "company" : "homeowner",
        senderName:
          role === "company"
            ? cmp?.name ?? visit.companyName
            : currentAccount?.name ?? conv.homeownerName,
        type: "site_visit",
        body: statusBody,
        siteVisit: {
          date: visit.date,
          timeSlot: visit.timeSlot,
          address: visit.address,
        },
      });
    }
    notify(
      status === "confirmed"
        ? `Site visit accepted for ${visit.date} (${visit.timeSlot})`
        : status === "completed"
          ? `Site visit marked completed`
          : `Site visit declined`,
      status === "declined" ? "info" : "success"
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAccounts(INITIAL_ACCOUNTS);
    setActiveAccountId(null);
    setPosts(INITIAL_SOCIAL_POSTS);
    setFollowedCompanyIds(["cmp-megakem"]);
    setCompanies(COMPANIES);
    setProducts(PRODUCTS);
    setConversations(INITIAL_CONVERSATIONS);
    setQuotes(INITIAL_QUOTES);
    setSiteVisits(INITIAL_SITE_VISITS);
    setReviews(INITIAL_REVIEWS);
    setReminders(INITIAL_REMINDERS);
    setActiveConversationId(INITIAL_CONVERSATIONS[0]?.id ?? "");
    setMessagesSubTab("chats");
    setConfirmResetOpen(false);
    notify("Demo workspace restored to defaults", "info");
  };

  const handleSignInAccount = (account: UserAccount) => {
    const wasDeactivated = account.status === "deactivated";
    runAuthTransition(
      wasDeactivated
        ? `Reactivating ${account.name}…`
        : `Signing in as ${account.name}…`,
      () => {
        if (wasDeactivated) {
          setAccounts((prev) =>
            prev.map((a) =>
              a.id === account.id
                ? {
                    ...a,
                    status: "active",
                    deactivatedAt: undefined,
                    deactivationReason: undefined,
                  }
                : a
            )
          );
        } else {
          setAccounts((prev) =>
            prev.some((a) => a.id === account.id) ? prev : [...prev, account]
          );
        }
        setActiveAccountId(account.id);
        setAuthModalMode(null);
        setAccountMenuOpen(false);
        if (account.role === "admin") {
          setActiveTab("admin");
        } else if (activeTab === "admin") {
          setActiveTab("feed");
        }
        if (account.role === "homeowner" && messagesSubTab === "crm") {
          setMessagesSubTab("chats");
        }
        notify(
          wasDeactivated
            ? `Welcome back, ${account.name}! Your account has been reactivated.`
            : `Signed in as ${account.name} (${roleLabel(account.role)})`
        );
      }
    );
  };

  const handleRegisterAccount = (
    newAccount: UserAccount,
    companyMeta?: CompanyRegistrationMeta
  ) => {
    runAuthTransition(`Setting up ${newAccount.name}…`, () => {
      setAccounts((prev) => [...prev, newAccount]);
      if (newAccount.role === "company" && newAccount.companyId) {
        const inferredDistrict =
          companyMeta?.districtId ||
          newAccount.city
            .toLowerCase()
            .replace(/\s+\d+.*$/, "")
            .trim() ||
          "colombo";
        const newCompany: ConstructionCompany = {
          id: newAccount.companyId,
          name: newAccount.name,
          tagline:
            companyMeta?.tagline ||
            `Specialist waterproofing contractor in ${newAccount.city}`,
          description: newAccount.bio,
          city: newAccount.city,
          district: inferredDistrict,
          serviceDistricts: [inferredDistrict],
          serviceCities: [newAccount.city],
          serviceIds:
            companyMeta?.serviceIds && companyMeta.serviceIds.length > 0
              ? companyMeta.serviceIds
              : SERVICES.slice(0, 2).map((s) => s.id),
          offeringType: companyMeta?.offeringType ?? newAccount.offeringType ?? "both",
          verified: false,
          featured: false,
          licenseNumber: newAccount.licenseNumber ?? "Pending CIDA Audit",
          insured: true,
          yearsExperience: companyMeta?.yearsExperience ?? 5,
          responseTimeMins: 15,
          rating: 5.0,
          reviewCount: 0,
          completedProjects: 0,
          whatsappPhone: newAccount.phone,
          coverColor: "from-teal-700 to-slate-800",
          logoUrl: "/images/logos/sealmate-logo.png",
          portfolio: [],
        };
        setCompanies((prev) => [newCompany, ...prev]);
      }
      setActiveAccountId(newAccount.id);
      setAuthModalMode(null);
      notify(`Welcome, ${newAccount.name}! Your ${roleLabel(newAccount.role)} account is ready.`);
    });
  };

  const handleSignOut = () => {
    void syncFirebaseSignOut();
    runAuthTransition("Signing out…", () => {
      setActiveAccountId(null);
      setSettingsOpen(false);
      setAccountMenuOpen(false);
      if (messagesSubTab === "crm") {
        setMessagesSubTab("chats");
      }
      notify("Signed out of your account", "info");
    });
  };

  const handleUpdateAccount = (
    updated: UserAccount,
    companyPatch?: Partial<ConstructionCompany>
  ) => {
    setAccounts((prev) =>
      prev.map((a) => (a.id === updated.id ? updated : a))
    );
    if (companyPatch && updated.companyId) {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === updated.companyId ? { ...c, ...companyPatch } : c
        )
      );
      void updateCompanyProfileInFirestore(updated.companyId, companyPatch);
    }
    if (firebaseConfigured) {
      void syncFirebaseSignIn(updated);
    }
  };

  const handleDeactivateAccount = (accountId: string, reason?: string) => {
    runAuthTransition("Deactivating account…", () => {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === accountId
            ? {
                ...a,
                status: "deactivated",
                deactivatedAt: new Date().toISOString().slice(0, 10),
                deactivationReason: reason,
              }
            : a
        )
      );
      setActiveAccountId(null);
      setSettingsOpen(false);
      setAccountMenuOpen(false);
      notify(
        "Your account has been deactivated. Sign back in anytime to reactivate.",
        "info"
      );
    });
  };

  const handleDeleteAccount = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    runAuthTransition("Deleting account…", () => {
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      if (target?.companyId) {
        setCompanies((prev) => prev.filter((c) => c.id !== target.companyId));
      }
      setActiveAccountId(null);
      setSettingsOpen(false);
      setAccountMenuOpen(false);
      notify("Account deleted permanently", "info");
    });
  };

  const handleExportAccountData = () => {
    if (!currentAccount) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        ...currentAccount,
        password: "[REDACTED]",
      },
      conversations,
      quotes,
      siteVisits,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BuildLink-Account-${currentAccount.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Account archive exported as JSON");
  };

  const requireSignedIn = (action: () => void) => {
    if (!currentAccount) {
      setAuthModalMode("signin");
      notify("Sign in or create an account to continue", "info");
      return;
    }
    action();
  };

  const logAdminAction = useCallback(
    (
      action: string,
      target: string,
      category: AdminAuditEntry["category"]
    ) => {
      const entry: AdminAuditEntry = {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorName: currentAccount?.name ?? "Admin",
        action,
        target,
        category,
        timestamp: new Date().toLocaleTimeString("en-LK", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
    },
    [currentAccount?.name]
  );

  const handleApproveAccount = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId ? { ...a, status: "active", verified: true } : a
      )
    );
    if (target.companyId) {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === target.companyId ? { ...c, verified: true } : c
        )
      );
    }
    logAdminAction("Approved account", `${target.name} (${target.email})`, "account");
    notify(`Approved ${target.name}`);
  };

  const handleToggleSuspendAccount = (accountId: string) => {
    if (accountId === currentAccount?.id) return;
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    const nextStatus = target.status === "suspended" ? "active" : "suspended";
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, status: nextStatus } : a))
    );
    logAdminAction(
      nextStatus === "suspended" ? "Suspended account" : "Reactivated account",
      `${target.name} (${target.email})`,
      "account"
    );
    notify(
      nextStatus === "suspended"
        ? `Suspended ${target.name}`
        : `Reactivated ${target.name}`,
      nextStatus === "suspended" ? "warning" : "success"
    );
  };

  const handleChangeAccountRole = (accountId: string, nextRole: UserRole) => {
    if (accountId === currentAccount?.id) return;
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, role: nextRole } : a))
    );
    logAdminAction(
      `Changed role to ${roleLabel(nextRole)}`,
      `${target.name} (${target.email})`,
      "account"
    );
    notify(`Updated ${target.name} to ${roleLabel(nextRole)}`);
  };

  const handleAdminRemoveAccount = (accountId: string) => {
    if (accountId === currentAccount?.id) return;
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    if (target.companyId) {
      setCompanies((prev) => prev.filter((c) => c.id !== target.companyId));
    }
    logAdminAction("Removed account", `${target.name} (${target.email})`, "account");
    notify(`Removed account ${target.name}`, "info");
  };

  const handleRemovePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    void deletePostFromFirestore(postId);
    logAdminAction("Removed post", target.headline, "post");
    notify("Post removed from feed", "info");
  };

  const handleRemoveComment = (postId: string, commentId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
          : p
      )
    );
    logAdminAction("Removed comment", `Post ${postId}`, "post");
    notify("Comment deleted", "info");
  };

  const handleRemoveCompany = (companyId: string) => {
    const target = companies.find((c) => c.id === companyId);
    if (!target) return;
    setCompanies((prev) => prev.filter((c) => c.id !== companyId));
    logAdminAction("Removed company", target.name, "company");
    notify(`Removed company ${target.name}`, "info");
  };

  const handleRemoveReview = (reviewId: string) => {
    const target = reviews.find((r) => r.id === reviewId);
    if (!target) return;
    const remainingReviews = reviews.filter((r) => r.id !== reviewId);
    setReviews(remainingReviews);
    setCompanies((prev) =>
      prev.map((cmp) => {
        if (cmp.id !== target.companyId) return cmp;
        const nextCount = Math.max(0, cmp.reviewCount - 1);
        return { ...cmp, reviewCount: nextCount };
      })
    );
    logAdminAction("Removed review", `By ${target.authorName}`, "review");
    notify("Review removed", "info");
  };

  const handleToggleProductStock = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, inStock: !p.inStock } : p))
    );
    notify(
      `${target.name} marked ${target.inStock ? "Out of Stock" : "In Stock"}`,
      "info"
    );
  };

  const applySubscriptionBenefits = (
    sub: PromotionSubscription,
    enabled: boolean
  ) => {
    if (sub.planType === "verified_pro") {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === sub.companyId
            ? { ...c, verified: enabled ? true : c.verified, featured: enabled }
            : c
        )
      );
      if (enabled) {
        setAccounts((prev) =>
          prev.map((a) =>
            a.companyId === sub.companyId
              ? { ...a, verified: true, status: "active" }
              : a
          )
        );
      }
    } else if (sub.planType === "sponsored_product" && sub.productId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === sub.productId ? { ...p, sponsored: enabled } : p
        )
      );
    }
  };

  const handleCreateSubscription = (payload: {
    planType: PromotionPlanType;
    companyId: string;
    productId?: string;
    paymentRef: string;
    activateNow?: boolean;
  }) => {
    const cmp = companies.find((c) => c.id === payload.companyId);
    const prod = payload.productId
      ? products.find((p) => p.id === payload.productId)
      : undefined;
    const today = new Date().toISOString().slice(0, 10);
    const next30 = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const newSub: PromotionSubscription = {
      id: `sub-${Date.now()}`,
      planType: payload.planType,
      companyId: payload.companyId,
      companyName: cmp?.name ?? "Company",
      productId: prod?.id,
      productName: prod?.name,
      monthlyFeeLkr: payload.planType === "verified_pro" ? 15000 : 7500,
      status: payload.activateNow ? "active" : "pending_payment",
      paymentRef: payload.paymentRef,
      startedAt: today,
      nextBillingDate: next30,
      renewalsCount: payload.activateNow ? 1 : 0,
    };
    setSubscriptions((prev) => [newSub, ...prev]);
    if (payload.activateNow) {
      applySubscriptionBenefits(newSub, true);
      logAdminAction(
        "Activated monthly plan",
        `${newSub.companyName}${newSub.productName ? ` (${newSub.productName})` : ""} — ${newSub.paymentRef}`,
        "company"
      );
      notify(`Activated 30-day monthly plan for ${newSub.companyName}`);
    } else {
      notify(
        `Payment reference ${payload.paymentRef} submitted for Admin approval`,
        "success"
      );
      pushNotification(
        "Promotion payment submitted",
        `${newSub.companyName} submitted ${payload.paymentRef} for monthly ${payload.planType === "verified_pro" ? "Verified Pro" : "Sponsored Product"} activation.`,
        "system"
      );
    }
  };

  const handleActivateSubscription = (subscriptionId: string) => {
    const target = subscriptions.find((s) => s.id === subscriptionId);
    if (!target) return;
    const next30 = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const updated: PromotionSubscription = {
      ...target,
      status: "active",
      nextBillingDate: next30,
      renewalsCount: Math.max(1, target.renewalsCount + 1),
    };
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === subscriptionId ? updated : s))
    );
    applySubscriptionBenefits(updated, true);
    logAdminAction(
      "Confirmed payment & activated plan",
      `${target.companyName} (${target.paymentRef ?? target.id})`,
      "company"
    );
    notify(`Activated 30-day plan for ${target.companyName}`);
  };

  const handleRenewSubscription = (subscriptionId: string) => {
    const target = subscriptions.find((s) => s.id === subscriptionId);
    if (!target) return;
    const baseMs = Math.max(Date.now(), Date.parse(target.nextBillingDate) || Date.now());
    const nextDate = new Date(baseMs + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === subscriptionId
          ? {
              ...s,
              status: "active",
              nextBillingDate: nextDate,
              renewalsCount: s.renewalsCount + 1,
            }
          : s
      )
    );
    applySubscriptionBenefits(target, true);
    logAdminAction(
      "Renewed monthly subscription (+30d)",
      `${target.companyName} until ${nextDate}`,
      "company"
    );
    notify(`Renewed ${target.companyName} until ${nextDate}`);
  };

  const handleCancelSubscription = (subscriptionId: string) => {
    const target = subscriptions.find((s) => s.id === subscriptionId);
    if (!target) return;
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === subscriptionId ? { ...s, status: "cancelled" } : s
      )
    );
    applySubscriptionBenefits(target, false);
    logAdminAction(
      "Revoked monthly promotion",
      `${target.companyName}${target.productName ? ` (${target.productName})` : ""}`,
      "company"
    );
    notify(`Revoked promotion for ${target.companyName}`, "info");
  };

  const handleRemoveProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setDeletedProductIds((prev) =>
      prev.includes(productId) ? prev : [...prev, productId]
    );
    logAdminAction("Removed product", target.name, "product");
    notify(`Removed ${target.name} from catalog`, "info");
  };

  const handleExportPlatformSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      exportedBy: currentAccount?.email,
      accounts: accounts.map((a) => ({ ...a, password: "[REDACTED]" })),
      companies,
      products,
      posts,
      reviews,
      quotes,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SealMate-Platform-Snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAdminAction("Exported snapshot", "Full platform JSON", "system");
    notify("Platform snapshot exported as JSON");
  };

  const pendingApprovalsCount = accounts.filter(
    (a) => a.status === "pending" || (a.status !== "suspended" && !a.verified)
  ).length;

  const navTabs: {
    id: PrimaryTab;
    label: string;
    icon: typeof Flame;
    badge?: number;
  }[] = [
    { id: "feed", label: t.navFeed, icon: Flame },
    { id: "discover", label: t.navDiscover, icon: Compass },
    { id: "tools", label: t.navTools, icon: Sparkles },
    {
      id: "messages",
      label: t.navMessages,
      icon: MessageCircle,
      badge: totalUnread + pendingQuotesCount,
    },
    { id: "profile", label: "Profile", icon: User },
    ...(role === "admin"
      ? [
          {
            id: "admin" as PrimaryTab,
            label: "Admin",
            icon: ShieldCheck,
            badge: pendingApprovalsCount,
          },
        ]
      : []),
  ];

  if (!hydrated || authTransitionLabel) {
    return (
      <BrandSplashLoader
        label={authTransitionLabel ?? "Loading SealMate…"}
        subtitle="Connect • Hire • Build Better"
      />
    );
  }

  // Default to Facebook-style Login page unless visiting a shared post/company link
  if (!currentAccount && !isSharedGuestView) {
    return (
      <>
        <AuthGateView
          language={language}
          onChangeLanguage={setLanguage}
          accounts={accounts}
          onSignIn={handleSignInAccount}
          onOpenRegister={() => setAuthModalMode("signup")}
        />
        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            accounts={accounts}
            activeAccountId={activeAccountId}
            onClose={() => setAuthModalMode(null)}
            onSignIn={handleSignInAccount}
            onRegister={handleRegisterAccount}
          />
        )}
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-full focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Clean Frosted-Glass Architectural Top Bar */}
      <header className="sticky top-0 z-40 glass-card border-b border-slate-200/75 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveTab("feed")}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer group"
          >
            <BrandLogo
              size="md"
              className="h-8 w-8 sm:h-10 sm:w-10 ring-amber-400/50 group-hover:scale-105"
            />
            <div className="text-left">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#0c2d5c] block leading-none">
                SEAL<span className="text-amber-500">MATE</span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-slate-500 hidden sm:block mt-0.5">
                {t.brandSubtitle}
              </span>
            </div>
          </button>

          {/* Center Pill Search (Desktop / Tablet) */}
          <div className="hidden md:flex relative flex-1 max-w-xs lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              aria-label="Search waterproofing contractors, membranes, and roofs"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-full border border-slate-200/90 bg-white/90 py-2 pl-10 pr-14 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden lg:inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400">
                Ctrl K
              </kbd>
            )}
          </div>

          {/* Desktop 4-Tab Social Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-full bg-slate-100/90 p-1 border border-slate-200/60"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    if (
                      !currentAccount &&
                      (tab.id === "messages" || tab.id === "profile")
                    ) {
                      setGuestTimedPrompt(false);
                      setAuthModalMode("signin");
                      return;
                    }
                    setActiveTab(tab.id);
                  }}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer",
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge ? (
                    <span
                      className={cn(
                        "num-tabular rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                        active
                          ? "bg-white text-teal-700"
                          : "bg-teal-600 text-white"
                      )}
                    >
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Mobile Search + Notifications Bell + Language Switcher + Account Menu */}
          <div className="relative flex items-center gap-1 sm:gap-2 shrink-0" ref={accountMenuRef}>
            <button
              type="button"
              aria-label="Toggle search"
              onClick={() => {
                setMobileSearchOpen((o) => !o);
                setNotifMenuOpen(false);
                setAccountMenuOpen(false);
              }}
              className={cn(
                "md:hidden flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer",
                mobileSearchOpen || globalSearch
                  ? "border-teal-600 bg-teal-50 text-teal-700"
                  : "border-slate-200 bg-white/90 text-slate-600"
              )}
            >
              <Search className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifMenuOpen}
                onClick={() => {
                  setNotifMenuOpen((o) => !o);
                  setAccountMenuOpen(false);
                  setMobileSearchOpen(false);
                }}
                className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-600 hover:border-teal-300 hover:text-teal-700 transition cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white">
                    {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                  </span>
                )}
              </button>

              {notifMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-900/20 sm:hidden"
                    onClick={() => setNotifMenuOpen(false)}
                  />
                  <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 z-50 sm:w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl animate-modal-panel">
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5 text-teal-700" />
                        Notifications
                        {unreadNotifCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                            {unreadNotifCount}
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        {unreadNotifCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setAppNotifications((prev) =>
                                prev.map((n) => ({ ...n, read: true }))
                              )
                            }
                            className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                        {appNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setAppNotifications([])}
                            className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Browser / Mobile Push Permission Prompt (only shown until enabled) */}
                    {browserPushState === "default" && (
                      <div className="my-2 flex items-center justify-between gap-2 rounded-xl border border-teal-100 bg-teal-50/70 px-2.5 py-2 text-[11px]">
                        <span className="font-semibold text-teal-900">
                          Get instant mobile &amp; desktop alerts
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRequestBrowserPush()}
                          className="shrink-0 rounded-full bg-teal-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          Enable
                        </button>
                      </div>
                    )}

                    <div className="max-h-[60vh] sm:max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {appNotifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-400">
                          You&apos;re all caught up! No notifications yet.
                        </p>
                      ) : (
                        appNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setAppNotifications((prev) =>
                                prev.map((item) =>
                                  item.id === n.id ? { ...item, read: true } : item
                                )
                              );
                              setNotifMenuOpen(false);
                              if (n.type === "message") {
                                if (currentAccount) setActiveTab("messages");
                                else setAuthModalMode("signin");
                              } else if (n.type === "social") {
                                setActiveTab("feed");
                              }
                            }}
                            className={cn(
                              "w-full text-left py-2.5 px-2.5 rounded-xl text-xs transition hover:bg-slate-50 cursor-pointer",
                              !n.read && "bg-teal-50/50"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                {!n.read && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />
                                )}
                                {n.title}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {n.timeAgo}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                              {n.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5 text-[10px] sm:text-[11px] font-bold"
            >
              <button
                type="button"
                aria-pressed={language === "en"}
                onClick={() => {
                  setLanguage("en");
                  notify("Language switched to English", "info");
                }}
                className={cn(
                  "rounded-full px-1.5 sm:px-2 py-0.5 sm:py-1 transition cursor-pointer",
                  language === "en"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={language === "si"}
                onClick={() => {
                  setLanguage("si");
                  notify("භාෂාව සිංහල වෙත මාරු කරන ලදී", "info");
                }}
                className={cn(
                  "rounded-full px-1.5 sm:px-2 py-0.5 sm:py-1 transition cursor-pointer",
                  language === "si"
                    ? "bg-teal-700 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                සිං
              </button>
              <button
                type="button"
                aria-pressed={language === "ta"}
                onClick={() => {
                  setLanguage("ta");
                  notify("மொழி தமிழ் ஆக மாற்றப்பட்டது", "info");
                }}
                className={cn(
                  "rounded-full px-1.5 sm:px-2 py-0.5 sm:py-1 transition cursor-pointer",
                  language === "ta"
                    ? "bg-teal-700 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                தமி
              </button>
            </div>

            {currentAccount ? (
              <>
                <button
                  type="button"
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 py-1 pl-1 pr-2.5 shadow-2xs transition hover:border-teal-300 hover:bg-white cursor-pointer"
                >
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-extrabold text-white overflow-hidden",
                      currentAccount.avatarGradient
                    )}
                  >
                    {currentAccount.avatarUrl ? (
                      <img
                        src={currentAccount.avatarUrl}
                        alt={currentAccount.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      currentAccount.initials
                    )}
                  </div>
                  <div className="hidden sm:block text-left leading-tight max-w-[120px]">
                    <span className="block truncate text-xs font-bold text-slate-900">
                      {currentAccount.name}
                    </span>
                    <span className="block truncate text-[10px] font-semibold text-teal-700">
                      {roleLabel(currentAccount.role)}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-slate-400 transition",
                      accountMenuOpen && "rotate-180 text-teal-700"
                    )}
                  />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="animate-modal-panel absolute right-0 top-12 z-50 w-64 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xl shadow-slate-900/10"
                  >
                    <div className="rounded-xl bg-slate-50 px-3 py-2.5 mb-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-extrabold text-slate-900">
                          {currentAccount.name}
                        </p>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[9px] font-bold shrink-0",
                            roleBadgeClasses(currentAccount.role)
                          )}
                        >
                          {roleLabel(currentAccount.role)}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-slate-500 mt-0.5">
                        {currentAccount.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setActiveTab("profile");
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <User className="h-4 w-4 text-[#0c2d5c]" />
                      My Profile &amp; Timeline
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setSettingsOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-teal-700" />
                      Account Settings
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setAuthModalMode("signin");
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <Users className="h-4 w-4 text-slate-500" />
                      Switch Account
                    </button>

                    <Link
                      href="/register"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <UserPlus className="h-4 w-4 text-slate-500" />
                      {t.createAccount}
                    </Link>

                    <div className="my-1.5 border-t border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      {t.signOut}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setGuestTimedPrompt(false);
                    setAuthModalMode("signin");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {t.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuestTimedPrompt(false);
                    setAuthModalMode("signup");
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {t.join}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-slate-200/70 bg-white/95 px-3 py-2.5 animate-page-in">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                autoFocus
                aria-label="Search waterproofing contractors, membranes, and roofs"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 pt-5 pb-24 lg:pb-10"
      >
        {currentAccount && !currentAccount.avatarUrl && activeTab !== "admin" && (
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 to-white px-4 py-3 shadow-2xs">
            <div className="text-xs text-slate-700">
              <strong className="text-[#0c2d5c]">
                Complete your {role === "company" ? "company" : "personal"} profile:
              </strong>{" "}
              {role === "company"
                ? "Add your logo, cover photo, products, and completed portfolio projects so homeowners trust your profile."
                : "Upload a profile picture and add your details so specialists know who they're chatting with."}
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="shrink-0 rounded-full bg-[#0c2d5c] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#092246] transition cursor-pointer"
            >
              Complete Profile
            </button>
          </div>
        )}
        <div key={activeTab} className="animate-page-in">
        {activeTab === "feed" && (
          <SocialFeedView
            language={language}
            role={role}
            currentAccount={currentAccount}
            searchQuery={deferredSearch}
            posts={posts}
            services={SERVICES}
            companies={companies}
            products={products}
            followedCompanyIds={activeFollowedCompanyIds}
            highlightedPostId={highlightedPostId}
            onClearHighlight={() => {
              setHighlightedPostId(null);
              if (typeof window !== "undefined") {
                const url = new URL(window.location.href);
                url.searchParams.delete("post");
                window.history.replaceState({}, "", url.pathname + url.search);
              }
            }}
            onToggleFollow={(companyId) =>
              requireSignedIn(() => {
                if (!currentAccount) return;
                const alreadyFollowing = (
                  currentAccount.followedCompanyIds ?? []
                ).includes(companyId);
                const cmp = companies.find((c) => c.id === companyId);
                setAccounts((prev) =>
                  prev.map((a) => {
                    if (a.id !== currentAccount.id) return a;
                    const currentList = a.followedCompanyIds ?? [];
                    const nextList = currentList.includes(companyId)
                      ? currentList.filter((id) => id !== companyId)
                      : [...currentList, companyId];
                    return { ...a, followedCompanyIds: nextList };
                  })
                );
                if (!alreadyFollowing && cmp) {
                  pushNotification(
                    `Now following ${cmp.name}`,
                    `You'll see ${cmp.name}'s posts in your Timeline and get notified of updates.`,
                    "social"
                  );
                }
              })
            }
            onToggleLike={(postId) =>
              requireSignedIn(() => {
                const target = posts.find((p) => p.id === postId);
                const delta: 1 | -1 = target?.likedByMe ? -1 : 1;
                setPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          likedByMe: !p.likedByMe,
                          likes: Math.max(0, p.likes + delta),
                        }
                      : p
                  )
                );
                void togglePostLikeInFirestore(postId, delta);
                if (delta === 1 && target) {
                  pushNotification(
                    `Liked ${target.authorName}'s post`,
                    target.headline || target.caption.slice(0, 60),
                    "social"
                  );
                }
              })
            }
            onToggleSave={(postId) =>
              requireSignedIn(() =>
                setPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p
                  )
                )
              )
            }
            onAddComment={(postId, text) =>
              requireSignedIn(() => {
                const newComment = {
                  id: `cm-${Date.now()}`,
                  authorId: currentAccount?.id,
                  authorName: currentAccount?.name ?? "User",
                  authorRole:
                    role === "company" ? ("company" as const) : ("homeowner" as const),
                  text,
                  timeAgo: "Just now",
                };
                setPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          comments: [...p.comments, newComment],
                        }
                      : p
                  )
                );
                void addCommentToPostInFirestore(postId, newComment);
                pushNotification(
                  "Comment posted",
                  `You commented: "${text.slice(0, 60)}"`,
                  "social"
                );
              })
            }
            onReplyComment={(postId, commentId, text) =>
              requireSignedIn(() => {
                const newReply = {
                  id: `rep-${Date.now()}`,
                  authorId: currentAccount?.id,
                  authorName: currentAccount?.name ?? "User",
                  authorRole:
                    role === "company" ? ("company" as const) : ("homeowner" as const),
                  text,
                  timeAgo: "Just now",
                };
                setPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          comments: p.comments.map((cm) =>
                            cm.id === commentId
                              ? {
                                  ...cm,
                                  replies: [...(cm.replies ?? []), newReply],
                                }
                              : cm
                          ),
                        }
                      : p
                  )
                );
                void addCommentToPostInFirestore(postId, newReply);
                pushNotification(
                  "Reply posted",
                  `You replied: "${text.slice(0, 60)}"`,
                  "social"
                );
              })
            }
            onDeleteComment={(postId, commentId) => {
              handleRemoveComment(postId, commentId);
              void deleteCommentFromPostInFirestore(postId, commentId);
            }}
            onDeletePost={handleRemovePost}
            onEditPost={(postId, caption) => {
              setPosts((prev) =>
                prev.map((p) => (p.id === postId ? { ...p, caption } : p))
              );
              void updatePostInFirestore(postId, { caption });
              notify("Post updated");
            }}
            onReportPost={(post, reason) =>
              requireSignedIn(() => {
                if (!currentAccount) return;
                const newReport: ContentReport = {
                  id: `rep-${Date.now()}`,
                  reporterId: currentAccount.id,
                  reporterName: currentAccount.name,
                  targetType: "post",
                  targetId: post.id,
                  targetLabel: `${post.authorName}: ${(post.headline || post.caption).slice(0, 60)}`,
                  reason,
                  status: "open",
                  createdAt: new Date().toISOString().slice(0, 10),
                };
                setReports((prev) => [newReport, ...prev]);
                void submitReportToFirestore(newReport);
                pushNotification(
                  "Report received",
                  `Thanks for keeping SealMate safe — our Admin team will review "${reason}".`,
                  "system"
                );
                notify("Report submitted to SealMate Admins", "info");
              })
            }
            onCreatePost={(draft) =>
              requireSignedIn(() => {
                const imgs = draft.imageUrls ?? [];
                const newPost: SocialPost = {
                  id: `post-${Date.now()}`,
                  authorId: currentAccount?.id,
                  kind:
                    role === "company" ? "company_showcase" : "homeowner_request",
                  authorName: currentAccount?.name ?? "SealMate User",
                  authorSubtitle:
                    role === "company"
                      ? "Waterproofing Specialist"
                      : `${currentAccount?.city ?? "Sri Lanka"}`,
                  authorAvatarInitials: currentAccount?.initials ?? "SM",
                  authorGradient:
                    currentAccount?.avatarGradient ?? "from-teal-600 to-emerald-600",
                  authorLogoUrl: currentAccount?.avatarUrl,
                  verified: currentAccount?.verified ?? false,
                  companyId: currentAccount?.companyId,
                  serviceId: draft.serviceId || SERVICES[0]?.id || "srv-waterproof",
                  location: draft.location || currentAccount?.city || "Sri Lanka",
                  timeAgo: "Just now",
                  headline: draft.headline?.trim() || "",
                  caption: draft.caption,
                  visualGradient:
                    role === "company"
                      ? "from-teal-700 via-emerald-700 to-slate-800"
                      : "from-sky-600 via-teal-700 to-slate-800",
                  imageUrl: imgs[0],
                  imageUrls: imgs.length > 0 ? imgs : undefined,
                  taggedProductIds: [],
                  likes: 1,
                  likedByMe: true,
                  savedByMe: false,
                  comments: [],
                };
                setPosts((prev) => [newPost, ...prev]);
                void savePostToFirestore(newPost);
                pushNotification(
                  "Post published to Feed",
                  draft.caption.slice(0, 70),
                  "social"
                );
                notify("Published to Feed");
              })
            }
            onStartChat={(company, serviceId, prefillProduct) =>
              requireSignedIn(() =>
                handleOpenDirectChat(company, serviceId, prefillProduct)
              )
            }
            onOpenCompany={(cmp) => setDetailCompany(cmp)}
            onOpenProduct={(prod) => setDetailProduct(prod)}
            onOpenCalculator={(serviceId, tier) => {
              setCalculatorPreset({ serviceId, tier });
              setToolsSubTab("calculator");
              setActiveTab("tools");
            }}
            onOpenAssistant={() => {
              setToolsSubTab("assistant");
              setActiveTab("tools");
            }}
            onOpenStory={(idx) => setStoryViewerIndex(idx)}
            onNotify={(msg, tone) => {
              notify(msg, tone);
              if (tone !== "info") pushNotification("SealMate Update", msg);
            }}
          />
        )}

        {activeTab === "discover" && (
          <MarketplaceView
            language={language}
            services={SERVICES}
            companies={companies}
            products={products}
            reminders={reminders}
            followedCompanyIds={activeFollowedCompanyIds}
            onToggleFollow={(companyId) => {
              if (!currentAccount) return;
              const alreadyFollowing = (
                currentAccount.followedCompanyIds ?? []
              ).includes(companyId);
              const cmp = companies.find((c) => c.id === companyId);
              setAccounts((prev) =>
                prev.map((a) => {
                  if (a.id !== currentAccount.id) return a;
                  const currentList = a.followedCompanyIds ?? [];
                  const nextList = currentList.includes(companyId)
                    ? currentList.filter((id) => id !== companyId)
                    : [...currentList, companyId];
                  return { ...a, followedCompanyIds: nextList };
                })
              );
              if (!alreadyFollowing && cmp) {
                pushNotification(
                  `Now following ${cmp.name}`,
                  `You'll see ${cmp.name}'s posts in your Timeline and get notified of updates.`,
                  "social"
                );
              }
            }}
            externalSearchQuery={deferredSearch}
            onToggleReminder={(id) =>
              setReminders((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, completed: !r.completed } : r
                )
              )
            }
            onOpenCompany={(cmp) => setDetailCompany(cmp)}
            onOpenProduct={(prod) => setDetailProduct(prod)}
            onStartBrief={(company, serviceId, prefillProduct) =>
              handleOpenDirectChat(company, serviceId, prefillProduct)
            }
            onOpenCalculator={(serviceId, tier) => {
              setCalculatorPreset({ serviceId, tier });
              setToolsSubTab("calculator");
              setActiveTab("tools");
            }}
            onOpenAssistant={() => {
              setToolsSubTab("assistant");
              setActiveTab("tools");
            }}
            onOpenMultiQuote={() => {
              setMessagesSubTab("chats");
              setActiveTab("messages");
            }}
            onOpenAddReminder={() => setAddReminderOpen(true)}
            onOpenAddProduct={() => setAddProductOpen(true)}
            canManageCatalog={canAccessCrm}
          />
        )}

        {activeTab === "tools" && (
          <div className="space-y-4">
            <div className="inline-flex rounded-full glass-card border border-white/80 p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setToolsSubTab("calculator")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer",
                  toolsSubTab === "calculator"
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Calculator className="h-3.5 w-3.5" />
                Material Calculator
              </button>
              <button
                type="button"
                onClick={() => setToolsSubTab("assistant")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer",
                  toolsSubTab === "assistant"
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Project Helper
              </button>
            </div>

            {toolsSubTab === "calculator" ? (
              <MaterialCalculatorView
                services={SERVICES}
                products={products}
                companies={companies}
                initialServiceId={calculatorPreset.serviceId}
                initialTier={calculatorPreset.tier}
                onRequestQuoteWithProduct={(company, serviceId, product) =>
                  handleOpenDirectChat(company, serviceId, product)
                }
              />
            ) : (
              <AiAssistantView
                services={SERVICES}
                products={products}
                companies={companies}
                onStartBrief={(company, serviceId, prefillProduct) =>
                  handleOpenDirectChat(company, serviceId, prefillProduct)
                }
              />
            )}
          </div>
        )}

        {activeTab === "messages" && (
          !currentAccount ? (
            <div className="mx-auto max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <MessageCircle className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Sign in to access your messages &amp; quotes
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Homeowner chats, itemized LKR quotes, Pro Lead CRM, and Admin tools are protected by your personal account.
              </p>
              <div className="mt-5 flex items-center justify-center gap-2.5">
                <Link
                  href="/login"
                  className="rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
                >
                  {t.signIn}
                </Link>
                <Link
                  href="/register"
                  className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {t.createAccount}
                </Link>
              </div>
            </div>
          ) : (
          <div className="space-y-4">
            <div className="inline-flex flex-wrap rounded-full glass-card border border-white/80 p-1 shadow-xs gap-1">
              <button
                type="button"
                onClick={() => setMessagesSubTab("chats")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer",
                  messagesSubTab === "chats"
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Direct Chats ({visibleConversations.length})
              </button>
              <button
                type="button"
                onClick={() => setMessagesSubTab("quotes")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer",
                  messagesSubTab === "quotes"
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FileText className="h-3.5 w-3.5" />
                Quotes &amp; Visits ({visibleQuotes.length + visibleSiteVisits.length})
              </button>
              {canAccessCrm && (
                <button
                  type="button"
                  onClick={() => setMessagesSubTab("crm")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer",
                    messagesSubTab === "crm"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  {role === "admin" ? "Admin Console" : "Pro Lead CRM"}
                </button>
              )}
            </div>

            {messagesSubTab === "chats" && (
              <ChatHubView
                role={role}
                currentCompanyId={currentAccount?.companyId}
                currentAccountName={currentAccount?.name}
                conversations={visibleConversations}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onStartNewChat={() => setActiveTab("discover")}
                companies={companies}
                services={SERVICES}
                products={products}
                quotes={visibleQuotes}
                onSendMessage={handleSendMessage}
                onCreateQuote={handleCreateQuote}
                onUpdateQuoteStatus={handleUpdateQuoteStatus}
                onBookSiteVisit={handleBookSiteVisit}
                onDeleteMessage={handleDeleteMessage}
                onDeleteConversation={handleDeleteConversation}
                onDeleteAllConversations={handleDeleteAllConversations}
              />
            )}

            {messagesSubTab === "quotes" && (
              <QuotesCompareView
                role={role}
                quotes={visibleQuotes}
                siteVisits={visibleSiteVisits}
                onUpdateQuoteStatus={handleUpdateQuoteStatus}
                onUpdateSiteVisitStatus={handleUpdateSiteVisitStatus}
                onOpenChat={(convId) => {
                  handleSelectConversation(convId);
                  setMessagesSubTab("chats");
                }}
                onNotify={notify}
              />
            )}

            {messagesSubTab === "crm" && canAccessCrm && (
              <ContractorCrmView
                role={role}
                conversations={visibleConversations}
                companies={companies}
                products={products}
                services={SERVICES}
                quotes={visibleQuotes}
                onChangeLeadStage={(convId, stage: LeadStage) => {
                  setConversations((prev) =>
                    prev.map((c) => (c.id === convId ? { ...c, stage } : c))
                  );
                  void updateConversationStageInFirestore(convId, stage);
                }}
                onOpenChat={(convId) => {
                  handleSelectConversation(convId);
                  setMessagesSubTab("chats");
                }}
                onToggleCompanyVerified={(companyId) =>
                  setCompanies((prev) =>
                    prev.map((c) =>
                      c.id === companyId ? { ...c, verified: !c.verified } : c
                    )
                  )
                }
                onToggleCompanyFeatured={(companyId) =>
                  setCompanies((prev) =>
                    prev.map((c) =>
                      c.id === companyId ? { ...c, featured: !c.featured } : c
                    )
                  )
                }
                onToggleProductSponsored={(productId) =>
                  setProducts((prev) =>
                    prev.map((p) =>
                      p.id === productId ? { ...p, sponsored: !p.sponsored } : p
                    )
                  )
                }
                onOpenAddProduct={() => setAddProductOpen(true)}
                onOpenAddPortfolio={() => setAddPortfolioOpen(true)}
                onOpenCidaVerification={() =>
                  setSupportModalCategory("cida_verification")
                }
              />
            )}
          </div>
          )
        )}

        {activeTab === "profile" && currentAccount && (
          <ProfileView
            account={currentAccount}
            linkedCompany={companies.find((c) => c.id === currentAccount.companyId)}
            services={SERVICES}
            posts={posts}
            companies={companies}
            products={products}
            followedCompanyIds={activeFollowedCompanyIds}
            onUpdateAvatar={(dataUrl) => {
              setAccounts((prev) =>
                prev.map((a) =>
                  a.id === currentAccount.id ? { ...a, avatarUrl: dataUrl } : a
                )
              );
              if (currentAccount.companyId) {
                setCompanies((prev) =>
                  prev.map((c) =>
                    c.id === currentAccount.companyId
                      ? { ...c, logoUrl: dataUrl }
                      : c
                  )
                );
              }
              notify("Profile picture updated");
            }}
            onUpdateCover={(dataUrl) => {
              setAccounts((prev) =>
                prev.map((a) =>
                  a.id === currentAccount.id
                    ? { ...a, coverImageUrl: dataUrl }
                    : a
                )
              );
              if (currentAccount.companyId) {
                setCompanies((prev) =>
                  prev.map((c) =>
                    c.id === currentAccount.companyId
                      ? { ...c, coverImageUrl: dataUrl }
                      : c
                  )
                );
              }
              notify("Cover photo updated");
            }}
            onOpenEditProfile={() => setSettingsOpen(true)}
            onCreatePost={(draft) => {
              const imgs = draft.imageUrls ?? [];
              const newPost: SocialPost = {
                id: `post-${Date.now()}`,
                authorId: currentAccount.id,
                kind:
                  role === "company" ? "company_showcase" : "homeowner_request",
                authorName: currentAccount.name,
                authorSubtitle:
                  role === "company"
                    ? "Waterproofing Specialist"
                    : `${currentAccount.city || "Sri Lanka"}`,
                authorAvatarInitials: currentAccount.initials,
                authorGradient: currentAccount.avatarGradient,
                authorLogoUrl: currentAccount.avatarUrl,
                verified: currentAccount.verified,
                companyId: currentAccount.companyId,
                serviceId: draft.serviceId || SERVICES[0]?.id || "srv-waterproof",
                location: draft.location || currentAccount.city || "Sri Lanka",
                timeAgo: "Just now",
                headline: draft.headline?.trim() || "",
                caption: draft.caption,
                visualGradient:
                  role === "company"
                    ? "from-teal-700 via-emerald-700 to-slate-800"
                    : "from-sky-600 via-teal-700 to-slate-800",
                imageUrl: imgs[0],
                imageUrls: imgs.length > 0 ? imgs : undefined,
                taggedProductIds: [],
                likes: 1,
                likedByMe: true,
                savedByMe: false,
                comments: [],
              };
              setPosts((prev) => [newPost, ...prev]);
              void savePostToFirestore(newPost);
              notify("Posted to your timeline");
            }}
            onDeletePost={(postId) => {
              setPosts((prev) => prev.filter((p) => p.id !== postId));
              void deletePostFromFirestore(postId);
              notify("Post removed from your timeline", "info");
            }}
            onTogglePinPost={(postId) => {
              setPosts((prev) =>
                prev.map((p) =>
                  p.id === postId ? { ...p, pinned: !p.pinned } : p
                )
              );
              notify("Updated pinned post");
            }}
            onToggleLike={(postId) =>
              setPosts((prev) =>
                prev.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        likedByMe: !p.likedByMe,
                        likes: p.likedByMe ? p.likes - 1 : p.likes + 1,
                      }
                    : p
                )
              )
            }
            onToggleSave={(postId) =>
              setPosts((prev) =>
                prev.map((p) =>
                  p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p
                )
              )
            }
            onAddComment={(postId, text) =>
              setPosts((prev) =>
                prev.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        comments: [
                          ...p.comments,
                          {
                            id: `cm-${Date.now()}`,
                            authorName: currentAccount.name,
                            authorRole:
                              role === "company" ? "company" : "homeowner",
                            text,
                            timeAgo: "Just now",
                          },
                        ],
                      }
                    : p
                )
              )
            }
            onToggleFollow={(companyId) => {
              setAccounts((prev) =>
                prev.map((a) => {
                  if (a.id !== currentAccount.id) return a;
                  const currentList = a.followedCompanyIds ?? [];
                  const nextList = currentList.includes(companyId)
                    ? currentList.filter((id) => id !== companyId)
                    : [...currentList, companyId];
                  return { ...a, followedCompanyIds: nextList };
                })
              );
            }}
            onOpenCompany={(cmp) => setDetailCompany(cmp)}
            onStartChat={(cmp, srvId) => handleOpenDirectChat(cmp, srvId)}
            onOpenAddPortfolio={() => setAddPortfolioOpen(true)}
            onRemovePortfolioItem={(portfolioId) => {
              if (!currentAccount.companyId) return;
              setCompanies((prev) =>
                prev.map((cmp) =>
                  cmp.id === currentAccount.companyId
                    ? {
                        ...cmp,
                        portfolio: cmp.portfolio.filter(
                          (item) => item.id !== portfolioId
                        ),
                      }
                    : cmp
                )
              );
              notify("Portfolio project removed", "info");
            }}
            onOpenAddProduct={() => setAddProductOpen(true)}
            onRemoveProduct={handleRemoveProduct}
            onToggleProductStock={handleToggleProductStock}
            onOpenDiscover={() => setActiveTab("discover")}
            onNotify={notify}
          />
        )}

        {activeTab === "admin" && role === "admin" && currentAccount && (
          <AdminConsoleView
            currentAdminId={currentAccount.id}
            accounts={accounts}
            posts={posts}
            companies={companies}
            products={products}
            reviews={reviews}
            conversations={conversations}
            quotes={quotes}
            auditLogs={auditLogs}
            reports={reports}
            subscriptions={subscriptions}
            onCreateSubscription={handleCreateSubscription}
            onActivateSubscription={handleActivateSubscription}
            onRenewSubscription={handleRenewSubscription}
            onCancelSubscription={handleCancelSubscription}
            onResolveReport={(reportId, status) => {
              setReports((prev) =>
                prev.map((r) => (r.id === reportId ? { ...r, status } : r))
              );
              logAdminAction(
                status === "resolved" ? "Resolved report" : "Dismissed report",
                reportId,
                "post"
              );
              notify(
                status === "resolved" ? "Report resolved" : "Report dismissed",
                "info"
              );
            }}
            onApproveAccount={handleApproveAccount}
            onToggleSuspendAccount={handleToggleSuspendAccount}
            onChangeAccountRole={handleChangeAccountRole}
            onRemoveAccount={handleAdminRemoveAccount}
            onRemovePost={handleRemovePost}
            onRemoveComment={handleRemoveComment}
            onToggleCompanyVerified={(companyId) => {
              const target = companies.find((c) => c.id === companyId);
              setCompanies((prev) =>
                prev.map((c) =>
                  c.id === companyId ? { ...c, verified: !c.verified } : c
                )
              );
              if (target) {
                logAdminAction(
                  target.verified ? "Revoked CIDA badge" : "Verified CIDA badge",
                  target.name,
                  "company"
                );
              }
            }}
            onToggleCompanyFeatured={(companyId) => {
              const target = companies.find((c) => c.id === companyId);
              setCompanies((prev) =>
                prev.map((c) =>
                  c.id === companyId ? { ...c, featured: !c.featured } : c
                )
              );
              if (target) {
                logAdminAction(
                  target.featured ? "Removed Featured status" : "Featured company",
                  target.name,
                  "company"
                );
              }
            }}
            onRemoveCompany={handleRemoveCompany}
            onRemoveReview={handleRemoveReview}
            onToggleProductSponsored={(productId) => {
              const target = products.find((p) => p.id === productId);
              setProducts((prev) =>
                prev.map((p) =>
                  p.id === productId ? { ...p, sponsored: !p.sponsored } : p
                )
              );
              if (target) {
                logAdminAction(
                  target.sponsored ? "Unsponsored product" : "Sponsored product",
                  target.name,
                  "product"
                );
              }
            }}
            onRemoveProduct={handleRemoveProduct}
            onOpenAddProduct={() => setAddProductOpen(true)}
            onExportPlatformSnapshot={handleExportPlatformSnapshot}
          />
        )}
        </div>
      </main>

      {/* Production Status & Trust Footer (Desktop) */}
      <footer className="hidden lg:block border-t border-slate-200/75 bg-white/75 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 font-bold text-[#0c2d5c]">
              <BrandLogo size="sm" className="h-6 w-6" />
              SealMate
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
              {t.footerTagline}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSupportModalCategory("general_support")}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition cursor-pointer"
            >
              Help &amp; Support
            </button>
            <button
              type="button"
              onClick={() => handleOpenSupportChat()}
              className="rounded-full bg-[#0c2d5c] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#092246] transition cursor-pointer"
            >
              Support Chat
            </button>
            {role === "admin" && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                  firebaseStatus === "connected" || supabaseLive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : firebaseConfigured
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                )}
              >
                <Database className="h-3 w-3" />
                {firebaseStatus === "connected"
                  ? "Firebase Firestore Live"
                  : supabaseLive
                    ? "Supabase Connected"
                    : firebaseConfigured
                      ? "Firebase Ready (Local Fallback)"
                      : "Local Demo Mode"}
              </span>
            )}
          </div>
        </div>
      </footer>

      {/* Clean 4-Tab Mobile & Tablet Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden glass-card border-t border-slate-200/80 pb-safe shadow-lg"
      >
        <div
          className={cn(
            "grid gap-1 px-2 pt-1.5",
            navTabs.length >= 6
              ? "grid-cols-6"
              : navTabs.length === 5
                ? "grid-cols-5"
                : "grid-cols-4"
          )}
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  if (
                    !currentAccount &&
                    (tab.id === "messages" || tab.id === "profile")
                  ) {
                    setGuestTimedPrompt(false);
                    setAuthModalMode("signin");
                    return;
                  }
                  setActiveTab(tab.id);
                }}
                className={cn(
                  "relative flex flex-col items-center justify-center rounded-2xl py-1.5 px-0.5 min-h-[50px] text-[10px] font-bold transition cursor-pointer min-w-0",
                  active
                    ? "text-teal-700 bg-teal-50/70"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0", active && "stroke-[2.5]")} />
                <span className="mt-0.5 truncate max-w-full leading-tight">
                  {tab.label}
                </span>
                {tab.badge ? (
                  <span className="num-tabular absolute right-1.5 sm:right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[9px] font-extrabold text-white">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notifications */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Confirm Demo Reset */}
      {confirmResetOpen && (
        <ConfirmDialog
          title="Restore demo workspace?"
          description="This clears your local changes, custom posts, and new quotes, restoring the curated Sri Lanka waterproofing dataset."
          confirmLabel="Restore Defaults"
          onConfirm={handleResetDemo}
          onCancel={() => setConfirmResetOpen(false)}
        />
      )}

      {/* Auth Modal (Sign In / Create Account / Switch Account) */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          accounts={accounts}
          activeAccountId={activeAccountId}
          bannerTitle={
            guestTimedPrompt ? "See more on SealMate" : undefined
          }
          bannerSubtitle={
            guestTimedPrompt
              ? "Sign in or create a free account to continue exploring, post photos, and chat with verified specialists."
              : undefined
          }
          onClose={() => {
            setAuthModalMode(null);
            setGuestTimedPrompt(false);
          }}
          onSignIn={(acc) => {
            setGuestTimedPrompt(false);
            handleSignInAccount(acc);
          }}
          onRegister={(acc, meta) => {
            setGuestTimedPrompt(false);
            handleRegisterAccount(acc, meta);
          }}
        />
      )}

      {/* Account Settings Modal */}
      {settingsOpen && currentAccount && (
        <AccountSettingsModal
          account={currentAccount}
          existingEmails={accounts.map((a) => a.email)}
          linkedCompany={companies.find((c) => c.id === currentAccount.companyId)}
          companyProducts={
            currentAccount.role === "company"
              ? products.filter(
                  (p) =>
                    p.supplierName.toLowerCase() ===
                    currentAccount.name.toLowerCase()
                )
              : []
          }
          onClose={() => setSettingsOpen(false)}
          onUpdateAccount={handleUpdateAccount}
          onOpenAddProduct={() => setAddProductOpen(true)}
          onOpenAddPortfolio={() => setAddPortfolioOpen(true)}
          onRemovePortfolioItem={(portfolioId) => {
            if (!currentAccount.companyId) return;
            setCompanies((prev) =>
              prev.map((cmp) =>
                cmp.id === currentAccount.companyId
                  ? {
                      ...cmp,
                      portfolio: cmp.portfolio.filter(
                        (item) => item.id !== portfolioId
                      ),
                    }
                  : cmp
              )
            );
            notify("Portfolio project removed", "info");
          }}
          onRemoveProduct={handleRemoveProduct}
          onToggleProductStock={handleToggleProductStock}
          onRequestPromotion={
            currentAccount.role === "company" && currentAccount.companyId
              ? (payload) =>
                  handleCreateSubscription({
                    planType: payload.planType,
                    companyId: currentAccount.companyId!,
                    productId: payload.productId,
                    paymentRef: payload.paymentRef,
                    activateNow: false,
                  })
              : undefined
          }
          onExportData={handleExportAccountData}
          onRequestResetDemo={() => setConfirmResetOpen(true)}
          onOpenSwitchAccount={() => setAuthModalMode("signin")}
          onSignOut={handleSignOut}
          onDeactivateAccount={handleDeactivateAccount}
          onDeleteAccount={handleDeleteAccount}
          onNotify={notify}
        />
      )}

      {/* Modals */}
      {briefTarget && (
        <BriefModal
          company={briefTarget.company}
          services={SERVICES}
          initialServiceId={briefTarget.serviceId}
          prefillProduct={briefTarget.prefillProduct}
          onClose={() => setBriefTarget(null)}
          onSubmit={handleSubmitBrief}
        />
      )}

      {detailCompany && (
        <CompanyDetailModal
          company={
            companies.find((c) => c.id === detailCompany.id) ?? detailCompany
          }
          services={SERVICES}
          products={products}
          reviews={reviews}
          defaultAuthorName={currentAccount?.name ?? "Verified Homeowner"}
          onClose={() => setDetailCompany(null)}
          onStartBrief={(cmp, serviceId, prefillProduct) =>
            requireSignedIn(() =>
              handleOpenDirectChat(cmp, serviceId, prefillProduct)
            )
          }
          onOpenProduct={(prod) => setDetailProduct(prod)}
          onCalculate={(serviceId, tier) => {
            setCalculatorPreset({ serviceId, tier });
            setToolsSubTab("calculator");
            setActiveTab("tools");
          }}
          onAddReview={(rev) => {
            requireSignedIn(() => {
              const newRev: VerifiedReview = {
                ...rev,
                id: `rev-${Date.now()}`,
                date: "Just now",
              };
              setReviews((prev) => [newRev, ...prev]);
              const reviewAvg =
                (rev.quality +
                  rev.timeliness +
                  rev.communication +
                  rev.pricing) /
                4;
              setCompanies((prev) =>
                prev.map((cmp) => {
                  if (cmp.id !== rev.companyId) return cmp;
                  const nextCount = cmp.reviewCount + 1;
                  const nextRating = Number(
                    (
                      (cmp.rating * cmp.reviewCount + reviewAvg) /
                      nextCount
                    ).toFixed(1)
                  );
                  return {
                    ...cmp,
                    reviewCount: nextCount,
                    rating: nextRating,
                  };
                })
              );
              notify("Verified review published");
            });
          }}
        />
      )}

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          service={SERVICES.find((s) => s.id === detailProduct.serviceId)}
          matchingCompanies={companies.filter((c) =>
            c.serviceIds.includes(detailProduct.serviceId)
          )}
          onClose={() => setDetailProduct(null)}
          onCalculate={(serviceId, tier) => {
            setCalculatorPreset({ serviceId, tier });
            setToolsSubTab("calculator");
            setActiveTab("tools");
          }}
          onAskCompany={(company, serviceId, product) =>
            handleOpenDirectChat(company, serviceId, product)
          }
        />
      )}

      {/* Production Form Modals */}
      {multiQuoteOpen && (
        <MultiQuoteRequestModal
          services={SERVICES}
          defaultPhone={currentAccount?.phone}
          defaultCity={currentAccount?.city}
          onClose={() => setMultiQuoteOpen(false)}
          onSubmit={(payload) => {
            const matching = companies.filter(
              (c) =>
                c.serviceIds.includes(payload.serviceId) &&
                (!payload.districtId ||
                  c.district === payload.districtId ||
                  c.serviceDistricts?.includes(payload.districtId))
            );
            const targetCompany =
              matching[0] ??
              companies.find((c) => c.serviceIds.includes(payload.serviceId)) ??
              companies[0];

            if (targetCompany) {
              handleSubmitBrief({
                companyId: targetCompany.id,
                serviceId: payload.serviceId,
                title: payload.title,
                areaSqFt: payload.areaSqFt,
                budgetTier: payload.budgetTier,
                timeline: payload.timeline,
                location: payload.city,
                notes: `${payload.notes} (Contact: ${payload.phone})`,
              });
            }

            if (payload.publishToFeed) {
              const serviceProducts = products
                .filter((p) => p.serviceId === payload.serviceId)
                .slice(0, 2)
                .map((p) => p.id);
              const newPost: SocialPost = {
                id: `post-${Date.now()}`,
                kind: "homeowner_request",
                authorName: currentAccount?.name ?? "Verified Homeowner",
                authorSubtitle: `Homeowner • ${payload.city}`,
                authorAvatarInitials: currentAccount?.initials ?? "SM",
                authorGradient:
                  currentAccount?.avatarGradient ?? "from-sky-600 to-indigo-600",
                verified: currentAccount?.verified ?? false,
                serviceId: payload.serviceId,
                location: payload.city,
                timeAgo: "Just now",
                headline: payload.title,
                caption: payload.notes,
                visualGradient: "from-sky-600 via-teal-700 to-slate-800",
                budgetLabel: `${payload.budgetTier.toUpperCase()} tier • ${payload.areaSqFt} sq.ft`,
                durationLabel: payload.timeline,
                taggedProductIds: serviceProducts,
                likes: 1,
                likedByMe: true,
                savedByMe: false,
                comments: [],
              };
              setPosts((prev) => [newPost, ...prev]);
            }

            setMultiQuoteOpen(false);
            notify(
              `Quote request sent${matching.length > 0 ? ` to ${Math.min(3, matching.length)} matching specialist(s)` : ""}!`
            );
          }}
        />
      )}

      {addProductOpen && (
        <AddProductModal
          services={SERVICES}
          defaultSupplierName={
            role === "company" ? currentAccount?.name : undefined
          }
          defaultSupplierPhone={currentAccount?.phone}
          defaultSupplierLocation={currentAccount?.city}
          defaultCompanyId={currentAccount?.companyId}
          addedByAccountId={currentAccount?.id}
          canSponsor={role === "admin"}
          onClose={() => setAddProductOpen(false)}
          onSubmit={(draft) => {
            const newProd: ConstructionProduct = {
              ...draft,
              id: `prod-${Date.now()}`,
            };
            setProducts((prev) => [newProd, ...prev]);
            setAddProductOpen(false);
            notify(`Added "${newProd.name}" to the SealMate product catalog`);
          }}
        />
      )}

      {addPortfolioOpen && currentAccount?.companyId && (
        <AddPortfolioModal
          companyName={currentAccount.name}
          services={SERVICES}
          onClose={() => setAddPortfolioOpen(false)}
          onSubmit={(item) => {
            setCompanies((prev) =>
              prev.map((cmp) =>
                cmp.id === currentAccount.companyId
                  ? {
                      ...cmp,
                      completedProjects: cmp.completedProjects + 1,
                      portfolio: [
                        { ...item, id: `pf-${Date.now()}` },
                        ...cmp.portfolio,
                      ],
                    }
                  : cmp
              )
            );
            setAddPortfolioOpen(false);
            notify(`Published "${item.title}" to your company portfolio`);
          }}
        />
      )}

      {addReminderOpen && (
        <AddReminderModal
          services={SERVICES}
          onClose={() => setAddReminderOpen(false)}
          onSubmit={(rem) => {
            const createdRem: MaintenanceReminder = {
              ...rem,
              id: `rem-${Date.now()}`,
              completed: false,
            };
            setReminders((prev) => [createdRem, ...prev]);
            void saveReminderToFirestore(createdRem);
            setAddReminderOpen(false);
            notify(`Maintenance reminder "${rem.title}" saved`);
          }}
        />
      )}

      {supportModalCategory && (
        <SupportRequestModal
          defaultName={currentAccount?.name}
          defaultEmail={currentAccount?.email}
          defaultPhone={currentAccount?.phone}
          defaultCategory={supportModalCategory}
          onClose={() => setSupportModalCategory(null)}
          onSubmitted={(payload) => {
            handleOpenSupportChat({
              subject: `${payload.ticketId}: ${payload.subject}`,
              body: payload.message,
            });
            notify(
              `Support ticket ${payload.ticketId} submitted & added to Support Chat`,
              "success"
            );
          }}
          onOpenSupportChat={() => handleOpenSupportChat()}
        />
      )}

      {storyViewerIndex !== null && (
        <StoryViewerModal
          companies={companies}
          initialCompanyIndex={storyViewerIndex}
          onClose={() => setStoryViewerIndex(null)}
          onStartChat={(cmp) => handleOpenDirectChat(cmp)}
          onOpenCompany={(cmp) => setDetailCompany(cmp)}
        />
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Download,
  FileWarning,
  MessageSquare,
  Package,
  PackagePlus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import type {
  AdminAuditEntry,
  ConstructionCompany,
  ConstructionProduct,
  ContentReport,
  Conversation,
  ProjectQuote,
  SocialPost,
  UserAccount,
  UserRole,
  VerifiedReview,
} from "@/types/buildlink";
import { roleBadgeClasses, roleLabel } from "@/data/accounts";
import { cn, formatCurrency } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isFirebaseConfigured } from "@/lib/firebase";

type AdminSection =
  | "accounts"
  | "posts"
  | "reports"
  | "companies"
  | "reviews"
  | "products"
  | "audit";

interface AdminConsoleViewProps {
  currentAdminId: string;
  accounts: UserAccount[];
  posts: SocialPost[];
  companies: ConstructionCompany[];
  products: ConstructionProduct[];
  reviews: VerifiedReview[];
  conversations: Conversation[];
  quotes: ProjectQuote[];
  auditLogs: AdminAuditEntry[];
  reports?: ContentReport[];
  onResolveReport?: (reportId: string, status: "resolved" | "dismissed") => void;
  onApproveAccount: (accountId: string) => void;
  onToggleSuspendAccount: (accountId: string) => void;
  onChangeAccountRole: (accountId: string, role: UserRole) => void;
  onRemoveAccount: (accountId: string) => void;
  onRemovePost: (postId: string) => void;
  onRemoveComment: (postId: string, commentId: string) => void;
  onToggleCompanyVerified: (companyId: string) => void;
  onToggleCompanyFeatured: (companyId: string) => void;
  onRemoveCompany: (companyId: string) => void;
  onRemoveReview: (reviewId: string) => void;
  onToggleProductSponsored: (productId: string) => void;
  onToggleProductStock: (productId: string) => void;
  onRemoveProduct: (productId: string) => void;
  onOpenAddProduct: () => void;
  onExportPlatformSnapshot: () => void;
}

export function AdminConsoleView({
  currentAdminId,
  accounts,
  posts,
  companies,
  products,
  reviews,
  conversations,
  quotes,
  auditLogs,
  reports = [],
  onResolveReport,
  onApproveAccount,
  onToggleSuspendAccount,
  onChangeAccountRole,
  onRemoveAccount,
  onRemovePost,
  onRemoveComment,
  onToggleCompanyVerified,
  onToggleCompanyFeatured,
  onRemoveCompany,
  onRemoveReview,
  onToggleProductSponsored,
  onToggleProductStock,
  onRemoveProduct,
  onOpenAddProduct,
  onExportPlatformSnapshot,
}: AdminConsoleViewProps) {
  const [section, setSection] = useState<AdminSection>("accounts");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "active" | "suspended" | "deactivated"
  >("all");
  const [postKindFilter, setPostKindFilter] = useState<
    "all" | "company_showcase" | "homeowner_request"
  >("all");
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    type: "account" | "post" | "company" | "review" | "product";
    id: string;
    label: string;
  } | null>(null);

  const q = search.trim().toLowerCase();

  const pendingAccountsCount = useMemo(
    () =>
      accounts.filter(
        (a) =>
          a.status === "pending" ||
          (a.status !== "suspended" && !a.verified)
      ).length,
    [accounts]
  );

  const suspendedCount = useMemo(
    () => accounts.filter((a) => a.status === "suspended").length,
    [accounts]
  );

  const verifiedCompaniesCount = useMemo(
    () => companies.filter((c) => c.verified).length,
    [companies]
  );

  const pipelineValue = useMemo(
    () => conversations.reduce((sum, c) => sum + c.budgetEstimate, 0),
    [conversations]
  );

  const acceptedQuoteValue = useMemo(
    () =>
      quotes
        .filter((qt) => qt.status === "accepted")
        .reduce((sum, qt) => sum + qt.totalCost, 0),
    [quotes]
  );

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (roleFilter !== "all" && acc.role !== roleFilter) return false;
      const effectiveStatus =
        acc.status ?? (acc.verified ? "active" : "pending");
      if (statusFilter !== "all" && effectiveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.city.toLowerCase().includes(q) ||
        (acc.licenseNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [accounts, roleFilter, statusFilter, q]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (postKindFilter !== "all" && post.kind !== postKindFilter) return false;
      if (!q) return true;
      return (
        post.headline.toLowerCase().includes(q) ||
        post.caption.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q)
      );
    });
  }, [posts, postKindFilter, q]);

  const filteredCompanies = useMemo(() => {
    return companies.filter((cmp) => {
      if (!q) return true;
      return (
        cmp.name.toLowerCase().includes(q) ||
        cmp.city.toLowerCase().includes(q) ||
        cmp.licenseNumber.toLowerCase().includes(q)
      );
    });
  }, [companies, q]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      if (!q) return true;
      const cmpName =
        companies.find((c) => c.id === rev.companyId)?.name ?? "";
      return (
        rev.authorName.toLowerCase().includes(q) ||
        rev.comment.toLowerCase().includes(q) ||
        cmpName.toLowerCase().includes(q)
      );
    });
  }, [reviews, companies, q]);

  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      if (!q) return true;
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.brand.toLowerCase().includes(q) ||
        prod.supplierName.toLowerCase().includes(q)
      );
    });
  }, [products, q]);

  const executeConfirmedDelete = () => {
    if (!confirmTarget) return;
    switch (confirmTarget.type) {
      case "account":
        onRemoveAccount(confirmTarget.id);
        break;
      case "post":
        onRemovePost(confirmTarget.id);
        break;
      case "company":
        onRemoveCompany(confirmTarget.id);
        break;
      case "review":
        onRemoveReview(confirmTarget.id);
        break;
      case "product":
        onRemoveProduct(confirmTarget.id);
        break;
    }
    setConfirmTarget(null);
  };

  const tabs: {
    id: AdminSection;
    label: string;
    icon: typeof Users;
    badge?: number;
  }[] = [
    {
      id: "accounts",
      label: "Accounts & Approvals",
      icon: Users,
      badge: pendingAccountsCount > 0 ? pendingAccountsCount : undefined,
    },
    { id: "posts", label: "Posts & Comments", icon: MessageSquare, badge: posts.length },
    {
      id: "reports",
      label: "Reports",
      icon: ShieldAlert,
      badge: reports.filter((r) => r.status === "open").length || undefined,
    },
    { id: "companies", label: "Companies & CIDA", icon: Building2, badge: companies.length },
    { id: "reviews", label: "Reviews", icon: Star, badge: reviews.length },
    { id: "products", label: "Catalog", icon: Package, badge: products.length },
    { id: "audit", label: "Audit Log", icon: Activity, badge: auditLogs.length },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0c2d5c] via-slate-900 to-slate-950 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold text-amber-300 mb-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              Platform Admin Command Center
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              SealMate Governance, Moderation &amp; Approvals
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Approve or suspend accounts, moderate community posts &amp; reviews, audit CIDA licenses, and manage sponsored catalog placements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-[#0c2d5c] hover:bg-amber-300 transition cursor-pointer"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Add Product
            </button>
            <button
              type="button"
              onClick={onExportPlatformSnapshot}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export Snapshot
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-200">
              <Database className="h-3.5 w-3.5 text-teal-400" />
              {isFirebaseConfigured()
                ? "Firebase Firestore"
                : isSupabaseConfigured()
                  ? "Supabase Live"
                  : "Local Demo DB"}
            </span>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-slate-300">
              Total Accounts
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold num-tabular">
                {accounts.length}
              </span>
              {pendingAccountsCount > 0 ? (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {pendingAccountsCount} pending
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-emerald-300">
                  All reviewed
                </span>
              )}
            </div>
            {suspendedCount > 0 && (
              <p className="text-[10px] text-rose-300 mt-1">
                {suspendedCount} suspended
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-slate-300">
              Verified Companies
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold num-tabular">
                {verifiedCompaniesCount}/{companies.length}
              </span>
              <span className="text-[10px] font-semibold text-teal-300">
                CIDA Audited
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-slate-300">
              Community Content
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold num-tabular">
                {posts.length}
              </span>
              <span className="text-[10px] font-semibold text-slate-300">
                {reviews.length} reviews
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-slate-300">
              Marketplace Volume
            </p>
            <p className="mt-1 text-lg font-extrabold num-tabular text-amber-300 truncate">
              {formatCurrency(pipelineValue)}
            </p>
            <p className="text-[10px] text-emerald-300">
              Won: {formatCurrency(acceptedQuoteValue)}
            </p>
          </div>
        </div>
      </div>

      {/* Inline Destructive Confirmation Banner */}
      {confirmTarget && (
        <div
          role="alertdialog"
          aria-label="Confirm permanent removal"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 shadow-sm animate-page-in"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold text-rose-900">
                Confirm permanent removal of {confirmTarget.type}: &ldquo;{confirmTarget.label}&rdquo;
              </p>
              <p className="text-[11px] text-rose-700 mt-0.5">
                This action immediately removes the item from the live platform and logs it to the Admin Audit Trail.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={executeConfirmedDelete}
              className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Permanently
            </button>
          </div>
        </div>
      )}

      {/* Section Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((tb) => {
            const Icon = tb.icon;
            const active = section === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  setSection(tb.id);
                  setSearch("");
                }}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition cursor-pointer",
                  active
                    ? "bg-[#0c2d5c] text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-teal-300 hover:text-slate-900"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tb.label}
                {tb.badge !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] font-extrabold num-tabular",
                      active
                        ? "bg-amber-400 text-[#0c2d5c]"
                        : tb.id === "accounts" && pendingAccountsCount > 0
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {tb.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {section !== "audit" && (
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${section}…`}
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* SECTION 1: ACCOUNTS & APPROVALS */}
      {section === "accounts" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as UserRole | "all")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                <option value="all">All Roles</option>
                <option value="homeowner">Homeowners</option>
                <option value="company">Pro Companies</option>
                <option value="admin">Admins</option>
              </select>

              <select
                aria-label="Filter by approval status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as
                      | "all"
                      | "pending"
                      | "active"
                      | "suspended"
                      | "deactivated"
                  )
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Approval</option>
                <option value="active">Approved / Active</option>
                <option value="deactivated">Deactivated</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Showing {filteredAccounts.length} of {accounts.length} accounts
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredAccounts.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No accounts match the current filter.
              </p>
            ) : (
              filteredAccounts.map((acc) => {
                const isSelf = acc.id === currentAdminId;
                const effectiveStatus =
                  acc.status ?? (acc.verified ? "active" : "pending");
                const isPending = effectiveStatus === "pending";
                const isSuspended = effectiveStatus === "suspended";
                const isDeactivated = effectiveStatus === "deactivated";

                return (
                  <div
                    key={acc.id}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-extrabold text-white",
                          acc.avatarGradient
                        )}
                      >
                        {acc.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {acc.name}
                          </p>
                          {acc.verified && (
                            <BadgeCheck className="h-4 w-4 text-teal-600 shrink-0" />
                          )}
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                              roleBadgeClasses(acc.role)
                            )}
                          >
                            {roleLabel(acc.role)}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              isSuspended
                                ? "bg-rose-100 text-rose-700"
                                : isDeactivated
                                  ? "bg-slate-200 text-slate-700"
                                  : isPending
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-700"
                            )}
                          >
                            {isSuspended
                              ? "Suspended"
                              : isDeactivated
                                ? "Deactivated"
                                : isPending
                                  ? "Pending Approval"
                                  : "Approved"}
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {acc.email} • {acc.city} • Joined {acc.createdAt}
                          {acc.licenseNumber ? ` • ${acc.licenseNumber}` : ""}
                        </p>
                        {acc.cidaDocUrl && (
                          <a
                            href={acc.cidaDocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-teal-700 hover:underline"
                          >
                            ✓ Inspect CIDA Proof ({acc.cidaDocName ?? "Document"})
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(isPending || !acc.verified) && !isSuspended && (
                        <button
                          type="button"
                          onClick={() => onApproveAccount(acc.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Accept / Approve
                        </button>
                      )}

                      {!isSelf && (
                        <>
                          <select
                            aria-label={`Change role for ${acc.name}`}
                            value={acc.role}
                            onChange={(e) =>
                              onChangeAccountRole(
                                acc.id,
                                e.target.value as UserRole
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            <option value="homeowner">Homeowner</option>
                            <option value="company">Pro Company</option>
                            <option value="admin">Admin</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => onToggleSuspendAccount(acc.id)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                              isSuspended
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                            )}
                          >
                            {isSuspended ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Reactivate
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                Suspend
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                type: "account",
                                id: acc.id,
                                label: `${acc.name} (${acc.email})`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* SECTION 2: POSTS & COMMENTS MODERATION */}
      {section === "posts" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Filter posts by type"
              value={postKindFilter}
              onChange={(e) =>
                setPostKindFilter(
                  e.target.value as
                    | "all"
                    | "company_showcase"
                    | "homeowner_request"
                )
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              <option value="all">All Posts ({posts.length})</option>
              <option value="company_showcase">Company Showcases</option>
              <option value="homeowner_request">Homeowner Requests</option>
            </select>
            <span className="text-xs text-slate-500">
              Remove spam posts or delete individual comments
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredPosts.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No community posts found.
              </p>
            ) : (
              filteredPosts.map((post) => {
                const isExpanded = expandedPostId === post.id;
                return (
                  <div key={post.id} className="py-3.5 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              post.kind === "company_showcase"
                                ? "bg-teal-50 text-teal-700"
                                : "bg-sky-50 text-sky-700"
                            )}
                          >
                            {post.kind === "company_showcase"
                              ? "Pro Showcase"
                              : "Job Request"}
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            {post.authorName}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            • {post.location} • {post.timeAgo}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {post.headline}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {post.caption}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {post.likes} likes • {post.comments.length} comments
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {post.comments.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPostId(isExpanded ? null : post.id)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Comments ({post.comments.length})
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              type: "post",
                              id: post.id,
                              label: post.headline,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove Post
                        </button>
                      </div>
                    </div>

                    {isExpanded && post.comments.length > 0 && (
                      <div className="ml-2 sm:ml-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2">
                        {post.comments.map((cm) => (
                          <div
                            key={cm.id}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-900">
                                {cm.authorName}
                              </span>{" "}
                              <span className="text-[10px] text-slate-400">
                                ({cm.timeAgo})
                              </span>
                              <p className="text-slate-700 mt-0.5">{cm.text}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveComment(post.id, cm.id)}
                              className="shrink-0 rounded-md px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: COMPANIES & CIDA VERIFICATION */}
      {section === "companies" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm divide-y divide-slate-100">
          {filteredCompanies.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No companies match your search.
            </p>
          ) : (
            filteredCompanies.map((cmp) => (
              <div
                key={cmp.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900">{cmp.name}</p>
                    {cmp.verified && (
                      <BadgeCheck className="h-4 w-4 text-emerald-600" />
                    )}
                    {cmp.featured && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    License: <span className="font-mono">{cmp.licenseNumber}</span> •{" "}
                    {cmp.city} • ★ {cmp.rating} ({cmp.reviewCount} reviews)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleCompanyVerified(cmp.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer",
                      cmp.verified
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-[#0c2d5c] text-white hover:bg-[#092246]"
                    )}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {cmp.verified ? "CIDA Verified" : "Approve CIDA"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCompanyFeatured(cmp.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer",
                      cmp.featured
                        ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    )}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    {cmp.featured ? "Featured" : "Promote"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        type: "company",
                        id: cmp.id,
                        label: cmp.name,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* SECTION 4: REVIEWS MODERATION */}
      {section === "reviews" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm divide-y divide-slate-100">
          {filteredReviews.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No reviews found.
            </p>
          ) : (
            filteredReviews.map((rev) => {
              const cmpName =
                companies.find((c) => c.id === rev.companyId)?.name ??
                "Company";
              const avg = (
                (rev.quality +
                  rev.timeliness +
                  rev.communication +
                  rev.pricing) /
                4
              ).toFixed(1);
              return (
                <div
                  key={rev.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 py-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        {rev.authorName}
                      </span>
                      <span className="text-slate-400">reviewed</span>
                      <span className="font-bold text-teal-700">{cmpName}</span>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {avg}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {rev.date}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{rev.comment}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        type: "review",
                        id: rev.id,
                        label: `Review by ${rev.authorName} on ${cmpName}`,
                      })
                    }
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Review
                  </button>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* SECTION 5: PRODUCTS & SPONSORED CATALOG */}
      {section === "products" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm divide-y divide-slate-100">
          {filteredProducts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No products match your search.
            </p>
          ) : (
            filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {prod.name}
                    </p>
                    {!prod.inStock && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        Out of Stock
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {prod.brand} • {prod.supplierName} •{" "}
                    <strong className="text-slate-700">
                      {formatCurrency(prod.unitPrice)}
                    </strong>{" "}
                    / {prod.unit}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleProductSponsored(prod.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                      prod.sponsored
                        ? "bg-amber-500 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {prod.sponsored ? "Sponsored ★" : "Sponsor"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleProductStock(prod.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                      prod.inStock
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    )}
                  >
                    {prod.inStock ? "In Stock" : "Restock"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        type: "product",
                        id: prod.id,
                        label: prod.name,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* SECTION: USER CONTENT REPORTS */}
      {section === "reports" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Community Content Reports
            </h2>
            <span className="text-xs text-slate-500">
              {reports.filter((r) => r.status === "open").length} open
            </span>
          </div>
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No community reports submitted yet. Reports from feed posts will appear here for moderation.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          rep.status === "open"
                            ? "bg-amber-100 text-amber-800"
                            : rep.status === "resolved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {rep.status}
                      </span>
                      <span className="font-bold text-slate-900">
                        {rep.reason}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      Target: <strong>{rep.targetLabel || rep.targetId}</strong> • Reported by{" "}
                      {rep.reporterName}
                    </p>
                  </div>
                  {rep.status === "open" && (
                    <div className="flex items-center gap-2 shrink-0">
                      {rep.targetType === "post" && (
                        <button
                          type="button"
                          onClick={() => {
                            onRemovePost(rep.targetId);
                            onResolveReport?.(rep.id, "resolved");
                          }}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Remove Post &amp; Resolve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveReport?.(rep.id, "dismissed")}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 6: AUDIT LOG */}
      {section === "audit" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-[#0c2d5c]" />
              Admin Activity Audit Log
            </h2>
            <span className="text-xs text-slate-500">
              {auditLogs.length} recorded actions
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No administrative actions recorded yet in this session. Approving accounts, removing posts, or updating company status will appear here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {entry.category}
                    </span>
                    <span className="font-bold text-slate-900">
                      {entry.action}
                    </span>
                    <span className="text-slate-600">— {entry.target}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>by {entry.actorName}</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="h-3 w-3" />
                      {entry.timestamp}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

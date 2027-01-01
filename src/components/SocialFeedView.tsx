"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Calculator,
  Clock,
  Heart,
  ImagePlus,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  Pin,
  Play,
  Plus,
  Send,
  Share2,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ProductTier,
  ServiceCategory,
  SocialPost,
  UserAccount,
  UserRole,
} from "@/types/buildlink";
import { cn, formatCurrency, tierBadgeStyles } from "@/lib/utils";
import { compressImageFile } from "@/lib/image-upload";
import { getServiceLabel, UI_COPY, type Language } from "@/lib/i18n";
import { ServiceIcon } from "./ServiceIcon";
import { PhotoLightbox } from "./ui/PhotoLightbox";

interface SocialFeedViewProps {
  language?: Language;
  role: UserRole;
  currentAccount?: UserAccount | null;
  searchQuery: string;
  posts: SocialPost[];
  services: ServiceCategory[];
  companies: ConstructionCompany[];
  products: ConstructionProduct[];
  followedCompanyIds: string[];
  onToggleFollow: (companyId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReplyComment?: (postId: string, commentId: string, text: string) => void;
  onDeleteComment?: (postId: string, commentId: string) => void;
  onDeletePost?: (postId: string) => void;
  onEditPost?: (postId: string, caption: string) => void;
  onReportPost?: (post: SocialPost, reason: string) => void;
  onCreatePost: (post: {
    headline?: string;
    caption: string;
    serviceId?: string;
    location?: string;
    budgetLabel?: string;
    imageUrls?: string[];
  }) => void;
  onStartChat: (
    company: ConstructionCompany,
    serviceId?: string,
    product?: ConstructionProduct
  ) => void;
  onOpenCompany: (company: ConstructionCompany) => void;
  onOpenProduct: (product: ConstructionProduct) => void;
  onOpenCalculator: (serviceId: string, tier?: ProductTier) => void;
  onOpenAssistant: () => void;
  onOpenStory?: (companyIndex: number) => void;
  onNotify?: (message: string, tone?: "success" | "info" | "warning") => void;
  highlightedPostId?: string | null;
  onClearHighlight?: () => void;
}

export function SocialFeedView({
  language = "en",
  role,
  currentAccount,
  searchQuery,
  posts,
  services,
  companies,
  products,
  followedCompanyIds,
  onToggleFollow,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onReplyComment,
  onDeleteComment,
  onDeletePost,
  onEditPost,
  onReportPost,
  onCreatePost,
  onStartChat,
  onOpenCompany,
  onOpenProduct,
  onOpenCalculator,
  onOpenAssistant,
  onOpenStory,
  onNotify,
  highlightedPostId,
  onClearHighlight,
}: SocialFeedViewProps) {
  const t = UI_COPY[language];
  const [selectedServiceId, setSelectedServiceId] = useState<string>("all");
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    index: number;
    title?: string;
    caption?: string;
  } | null>(null);
  const [feedFilter, setFeedFilter] = useState<
    "all" | "following" | "company_showcase" | "homeowner_request"
  >("all");
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState("");
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("Spam or misleading listing");

  // Facebook-style Post Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [postLocation, setPostLocation] = useState(currentAccount?.city || "");
  const [showLocationInput, setShowLocationInput] = useState(false);
  const [postImages, setPostImages] = useState<string[]>([]);

  const handleAttachImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6);
    if (files.length === 0) return;
    setComposerOpen(true);
    const compressed: string[] = [];
    for (const file of files) {
      try {
        const url = await compressImageFile(file, 960, 0.82);
        compressed.push(url);
      } catch {
        // Ignore non-image files
      }
    }
    if (compressed.length > 0) {
      setPostImages((prev) => [...prev, ...compressed].slice(0, 6));
    }
    e.target.value = "";
  };

  const filteredPosts = useMemo(() => {
    const followedNames = new Set(
      companies
        .filter((c) => followedCompanyIds.includes(c.id))
        .map((c) => c.name.trim().toLowerCase())
    );
    const isFromFollowed = (post: SocialPost) =>
      (Boolean(post.companyId) && followedCompanyIds.includes(post.companyId!)) ||
      followedNames.has(post.authorName.trim().toLowerCase());

    return posts
      .filter((post) => {
        if (selectedServiceId !== "all" && post.serviceId !== selectedServiceId) {
          return false;
        }
        if (feedFilter === "following") {
          if (!isFromFollowed(post)) return false;
        } else if (feedFilter !== "all" && post.kind !== feedFilter) {
          return false;
        }
        if (activeHashtag) {
          const tag = activeHashtag.toLowerCase();
          if (
            !post.caption.toLowerCase().includes(tag) &&
            !post.headline.toLowerCase().includes(tag)
          ) {
            return false;
          }
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            post.headline.toLowerCase().includes(q) ||
            post.caption.toLowerCase().includes(q) ||
            post.authorName.toLowerCase().includes(q) ||
            post.location.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (highlightedPostId) {
          if (a.id === highlightedPostId && b.id !== highlightedPostId) return -1;
          if (b.id === highlightedPostId && a.id !== highlightedPostId) return 1;
        }
        const pinnedDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        if (pinnedDiff !== 0) return pinnedDiff;
        // Prioritize posts from followed accounts in the timeline (Facebook-style)
        return Number(isFromFollowed(b)) - Number(isFromFollowed(a));
      });
  }, [
    posts,
    companies,
    followedCompanyIds,
    selectedServiceId,
    feedFilter,
    activeHashtag,
    searchQuery,
    highlightedPostId,
  ]);

  const renderCaptionWithHashtags = (text: string) => {
    const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) =>
      part.startsWith("#") ? (
        <button
          key={`${part}-${idx}`}
          type="button"
          onClick={() => setActiveHashtag(part)}
          className="font-bold text-teal-700 hover:underline cursor-pointer"
        >
          {part}
        </button>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  const handleSharePost = async (post: SocialPost) => {
    const postUrl = `${window.location.origin}/post/${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard.writeText(postUrl);
      onNotify?.("Direct post link copied to clipboard");
    } catch {
      onNotify?.(postUrl, "info");
    }
  };

  const serviceById = useMemo(
    () => Object.fromEntries(services.map((s) => [s.id, s])),
    [services]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
      {/* Main Social Feed Column */}
      <div className="lg:col-span-8 space-y-3 sm:space-y-5">
        {/* Service Stories Strip (Centered) */}
        <section className="-mx-3.5 sm:mx-0 glass-card rounded-none sm:rounded-3xl border-y sm:border border-slate-200/75 sm:border-white/70 px-3.5 py-3 sm:p-4 shadow-2xs sm:shadow-sm">
          <div className="flex items-center justify-start sm:justify-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setSelectedServiceId("all")}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
            >
              <div
                className={cn(
                  "p-[2.5px] rounded-full transition-transform group-hover:scale-105",
                  selectedServiceId === "all"
                    ? "story-ring shadow-md"
                    : "bg-slate-200"
                )}
              >
                <div className="flex h-13 w-13 items-center justify-center rounded-full bg-white text-teal-700 font-extrabold text-xs">
                  ALL
                </div>
              </div>
              <span
                className={cn(
                  "text-[11px] font-semibold",
                  selectedServiceId === "all" ? "text-teal-700" : "text-slate-600"
                )}
              >
                For You
              </span>
            </button>

            {services.map((srv) => {
              const active = selectedServiceId === srv.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setSelectedServiceId(srv.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                >
                  <div
                    className={cn(
                      "p-[2.5px] rounded-full transition-transform group-hover:scale-105",
                      active ? "story-ring shadow-md scale-105" : "story-ring opacity-75"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-13 w-13 items-center justify-center rounded-full border-2 border-white transition",
                        active
                          ? "bg-teal-700 text-white"
                          : "bg-white text-slate-700"
                      )}
                    >
                      <ServiceIcon name={srv.icon} className="h-5 w-5" />
                    </div>
                  </div>
                  <span
                    className={cn(
                      "text-[11px] font-semibold max-w-[68px] truncate",
                      active ? "text-teal-700" : "text-slate-600"
                    )}
                  >
                    {getServiceLabel(srv.id, srv.name, language).split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Architectural Waterproofing Command Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 sm:p-6 text-white shadow-lg shadow-slate-950/10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 bottom-0 h-32 w-32 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/25 bg-teal-500/15 px-3 py-0.5 text-[11px] font-semibold text-teal-200">
                <BadgeCheck className="h-3.5 w-3.5 text-teal-300" />
                {t.heroBadge}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                {t.heroTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                {t.heroSubtitle}
              </p>
            </div>
            <div className="flex sm:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenCalculator(services[0].id)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-teal-500 hover:bg-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition cursor-pointer"
              >
                <Calculator className="h-3.5 w-3.5" />
                {t.calculateCost}
              </button>
              <button
                type="button"
                onClick={onOpenAssistant}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                {t.aiLeakAdvisor}
              </button>
            </div>
          </div>
        </section>

        {/* Verified Pro Stories Strip */}
        {onOpenStory && companies.length > 0 && (
          <section className="-mx-3.5 sm:mx-0 bg-white sm:glass-card rounded-none sm:rounded-3xl border-y sm:border border-slate-200/75 sm:border-white/70 px-3.5 py-3 sm:p-3.5 shadow-2xs sm:shadow-xs space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <Play className="h-3 w-3 text-amber-500 fill-amber-500" />
                Pro Stories
              </span>
              <span className="text-[11px] text-slate-400">
                Tap a ring to watch showcases
              </span>
            </div>
            <div className="flex items-center justify-start sm:justify-center gap-3.5 overflow-x-auto no-scrollbar py-0.5">
              {companies.slice(0, 6).map((cmp, idx) => (
                <button
                  key={cmp.id}
                  type="button"
                  onClick={() => onOpenStory(idx)}
                  className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer w-16"
                >
                  <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#0c2d5c] via-amber-400 to-teal-500 transition-transform group-hover:scale-105 shadow-xs">
                    <div className="relative h-12 w-12 rounded-full bg-white p-0.5 overflow-hidden">
                      <img
                        src={cmp.logoUrl}
                        alt={cmp.name}
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-700 truncate w-full text-center">
                    {cmp.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Active Hashtag Filter Banner */}
        {activeHashtag && (
          <div className="flex items-center justify-between rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2 text-xs">
            <span className="font-bold text-teal-900">
              Filtering posts by <span className="font-mono">{activeHashtag}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveHashtag(null)}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-bold text-teal-800 hover:bg-teal-100 cursor-pointer"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          </div>
        )}

        {/* Facebook-Style "What's on your mind?" Post Composer */}
        <section className="-mx-3.5 sm:mx-0 bg-white sm:premium-surface rounded-none sm:rounded-3xl border-y sm:border border-slate-200/80 px-3.5 py-3.5 sm:p-4 space-y-3 shadow-2xs">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!caption.trim() && postImages.length === 0) return;
              onCreatePost({
                caption: caption.trim(),
                location: postLocation.trim() || currentAccount?.city || "Sri Lanka",
                imageUrls: postImages,
              });
              setCaption("");
              setPostImages([]);
              setShowLocationInput(false);
              setComposerOpen(false);
            }}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden shadow-xs">
                {currentAccount?.avatarUrl ? (
                  <img
                    src={currentAccount.avatarUrl}
                    alt={currentAccount.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={cn(
                      "flex h-full w-full items-center justify-center bg-gradient-to-br text-xs font-extrabold text-white",
                      currentAccount?.avatarGradient ?? "from-teal-700 to-emerald-600"
                    )}
                  >
                    {currentAccount?.initials ?? (role === "company" ? "PRO" : "YOU")}
                  </div>
                )}
              </div>

              <textarea
                rows={composerOpen || caption.length > 0 || postImages.length > 0 ? 3 : 1}
                onFocus={() => setComposerOpen(true)}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={`What's on your mind${currentAccount?.name ? `, ${currentAccount.name.split(" ")[0]}` : ""}?`}
                className="flex-1 resize-none rounded-2xl bg-slate-100/85 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-teal-600 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition focus:outline-none"
              />
            </div>

            {/* Attached Image Previews + Add More Photos Tile */}
            {postImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {postImages.map((img, idx) => (
                  <div
                    key={`${idx}-${img.slice(0, 24)}`}
                    className="relative h-36 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={img}
                      alt={`Upload preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() =>
                        setPostImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-900 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {postImages.length < 6 && (
                  <label className="flex h-36 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 text-xs font-bold text-slate-600 hover:border-teal-500 hover:bg-teal-50/50 hover:text-teal-700 transition cursor-pointer">
                    <Plus className="h-5 w-5" />
                    <span>Add more photos</span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {postImages.length}/6
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleAttachImages}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            )}

            {/* Optional Location Input */}
            {showLocationInput && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-rose-500 shrink-0" />
                <input
                  type="text"
                  value={postLocation}
                  onChange={(e) => setPostLocation(e.target.value)}
                  placeholder="Add city or area (optional)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {/* Facebook-style Composer Action Bar */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer">
                  <ImagePlus className="h-4 w-4 text-emerald-600" />
                  <span>Photo / Images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleAttachImages}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(true);
                    setShowLocationInput((v) => !v);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer",
                    showLocationInput
                      ? "bg-rose-50 text-rose-700"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <MapPin className="h-4 w-4 text-rose-500" />
                  <span className="hidden sm:inline">Location</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={!caption.trim() && postImages.length === 0}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] hover:bg-[#092246] disabled:opacity-45 px-5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 text-amber-400" />
                Post
              </button>
            </div>
          </form>

          {/* Clean Feed Filter Pills */}
          <div className="flex items-center justify-start sm:justify-center gap-2 pt-1 overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: "All Posts" },
              {
                id: "following",
                label:
                  followedCompanyIds.length > 0
                    ? `Following (${followedCompanyIds.length})`
                    : "Following",
              },
              { id: "company_showcase", label: "Pro Showcases" },
              { id: "homeowner_request", label: "Community Posts" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() =>
                  setFeedFilter(
                    pill.id as
                      | "all"
                      | "following"
                      | "company_showcase"
                      | "homeowner_request"
                  )
                }
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
                  feedFilter === pill.id
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-white/80 text-slate-600 hover:bg-white border border-slate-200/80"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </section>

        {/* Social Feed Cards */}
        <div className="space-y-3 sm:space-y-5">
          {filteredPosts.map((post) => {
            const linkedCompany = post.companyId
              ? companies.find((c) => c.id === post.companyId)
              : companies.find((c) => c.serviceIds.includes(post.serviceId)) ??
                companies[0];
            const isFollowing = post.companyId
              ? followedCompanyIds.includes(post.companyId)
              : false;
            const service = serviceById[post.serviceId];
            const taggedProducts = post.taggedProductIds
              .map((pid) => products.find((p) => p.id === pid))
              .filter((p): p is ConstructionProduct => Boolean(p));
            const showComments = expandedCommentsPostId === post.id;
            const isHighlighted = highlightedPostId === post.id;

            return (
              <article
                id={`post-${post.id}`}
                key={post.id}
                className={cn(
                  "-mx-3.5 sm:mx-0 bg-white sm:glass-card overflow-hidden rounded-none sm:rounded-3xl border-y sm:border shadow-2xs sm:shadow-sm hover:shadow-md transition",
                  isHighlighted
                    ? "border-teal-500 ring-2 ring-teal-500/40 shadow-md"
                    : "border-slate-200/80 sm:border-white/80"
                )}
              >
                {isHighlighted && (
                  <div className="flex items-center justify-between gap-2 bg-teal-50 px-4 sm:px-5 py-2 border-b border-teal-100 text-xs">
                    <span className="font-bold text-teal-800">
                      Shared Post
                    </span>
                    {onClearHighlight && (
                      <button
                        type="button"
                        onClick={onClearHighlight}
                        className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                )}
                {/* Post Author Header */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="story-ring p-[2px] rounded-full shrink-0">
                      {post.authorLogoUrl ? (
                        <img
                          src={post.authorLogoUrl}
                          alt={post.authorName}
                          className="h-10 w-10 rounded-full border-2 border-white object-cover bg-white"
                        />
                      ) : (
                        <div
                          className={cn(
                            "flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br text-xs font-extrabold text-white",
                            post.authorGradient
                          )}
                        >
                          {post.authorAvatarInitials}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            post.companyId && linkedCompany && onOpenCompany(linkedCompany)
                          }
                          className="text-sm font-bold text-slate-900 truncate hover:text-orange-600 cursor-pointer"
                        >
                          {post.authorName}
                        </button>
                        {post.verified && (
                          <BadgeCheck className="h-4 w-4 shrink-0 text-sky-500" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                        <span>{post.authorSubtitle}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" /> {post.location}
                        </span>
                        <span>• {post.timeAgo}</span>
                      </p>
                    </div>
                  </div>

                  {post.companyId && (
                    <button
                      type="button"
                      onClick={() => onToggleFollow(post.companyId!)}
                      className={cn(
                        "shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                        isFollowing
                          ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          : "bg-teal-50 text-teal-700 hover:bg-teal-100"
                      )}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" /> Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" /> Follow
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Facebook-Style Caption + Photo Gallery */}
                <div className="px-4 sm:px-5 pb-3 space-y-2">
                  {post.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                      <Pin className="h-3 w-3" /> Pinned Post
                    </span>
                  )}
                  {post.headline && post.headline !== post.caption && (
                    <h2 className="text-base font-extrabold text-slate-900 leading-snug">
                      {post.headline}
                    </h2>
                  )}
                  {post.caption && (
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                      {renderCaptionWithHashtags(post.caption)}
                    </p>
                  )}
                </div>

                {(() => {
                  const gallery =
                    post.imageUrls && post.imageUrls.length > 0
                      ? post.imageUrls
                      : post.imageUrl
                        ? [post.imageUrl]
                        : [];
                  if (gallery.length === 0) return null;
                  if (gallery.length === 1) {
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            images: gallery,
                            index: 0,
                            title: post.authorName,
                            caption: post.caption || post.headline,
                          })
                        }
                        className="block w-full bg-slate-100 overflow-hidden max-h-[460px] cursor-zoom-in"
                      >
                        <img
                          src={gallery[0]}
                          alt={post.headline || "Post photo"}
                          className="w-full max-h-[460px] object-cover transition-transform duration-300 hover:scale-[1.01]"
                        />
                      </button>
                    );
                  }
                  return (
                    <div className="grid grid-cols-2 gap-1 bg-slate-100">
                      {gallery.slice(0, 4).map((src, idx) => (
                        <button
                          key={`${post.id}-img-${idx}`}
                          type="button"
                          onClick={() =>
                            setLightbox({
                              images: gallery,
                              index: idx,
                              title: post.authorName,
                              caption: post.caption || post.headline,
                            })
                          }
                          className="relative h-56 sm:h-64 overflow-hidden bg-slate-200 cursor-zoom-in text-left"
                        >
                          <img
                            src={src}
                            alt={`${post.headline || "Post"} photo ${idx + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                          {idx === 3 && gallery.length > 4 && (
                            <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-xl font-extrabold text-white">
                              +{gallery.length - 4}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  );
                })()}

                {/* Social Action Bar (Facebook-style touch targets) */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 sm:px-5 py-2 sm:py-2.5">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition hover:bg-slate-100 cursor-pointer",
                        post.likedByMe
                          ? "text-rose-500"
                          : "text-slate-600 hover:text-rose-500"
                      )}
                    >
                      <Heart
                        className={cn(
                          "h-5 w-5",
                          post.likedByMe && "fill-rose-500"
                        )}
                      />
                      <span>{post.likes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCommentsPostId(showComments ? null : post.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-sky-600 transition cursor-pointer"
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span>{post.comments.length}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(post.id)}
                      aria-label="Save post"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold transition hover:bg-slate-100 cursor-pointer",
                        post.savedByMe
                          ? "text-violet-600"
                          : "text-slate-600 hover:text-violet-600"
                      )}
                    >
                      <Bookmark
                        className={cn(
                          "h-5 w-5",
                          post.savedByMe && "fill-violet-600"
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSharePost(post)}
                      aria-label="Share post"
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                      <span className="hidden sm:inline">Share</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {onEditPost &&
                      currentAccount &&
                      post.authorId === currentAccount.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditingCaption(post.caption);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    {onDeletePost &&
                      (role === "admin" ||
                        (currentAccount && post.authorId === currentAccount.id)) && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(post.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {role === "admin" ? "Remove Post" : "Delete"}
                        </button>
                      )}
                    {onReportPost &&
                      currentAccount &&
                      post.authorId !== currentAccount.id &&
                      role !== "admin" && (
                        <button
                          type="button"
                          onClick={() =>
                            setReportingPostId(
                              reportingPostId === post.id ? null : post.id
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 hover:border-amber-300 hover:text-amber-700 transition cursor-pointer"
                        >
                          Report
                        </button>
                      )}
                    {linkedCompany && (
                      <button
                        type="button"
                        onClick={() => onStartChat(linkedCompany, post.serviceId)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 hover:bg-teal-800 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat Now
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Owner Edit Post Drawer */}
                {editingPostId === post.id && onEditPost && (
                  <div className="border-t border-slate-100 bg-teal-50/40 px-4 sm:px-5 py-3.5 space-y-2.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Edit your post caption
                    </label>
                    <textarea
                      rows={3}
                      value={editingCaption}
                      onChange={(e) => setEditingCaption(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPostId(null)}
                        className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingCaption.trim()) return;
                          onEditPost(post.id, editingCaption.trim());
                          setEditingPostId(null);
                        }}
                        className="rounded-full bg-teal-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        Save Edit
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Report Post Drawer */}
                {reportingPostId === post.id && onReportPost && (
                  <div className="border-t border-amber-100 bg-amber-50/60 px-4 sm:px-5 py-3.5 space-y-2.5">
                    <p className="text-xs font-extrabold text-amber-900">
                      Report this post to SealMate Admins
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "Spam or misleading listing",
                        "Fake CIDA / license claim",
                        "Inappropriate content",
                        "Scam or abusive pricing",
                      ].map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setReportReason(reason)}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer",
                            reportReason === reason
                              ? "border-amber-600 bg-amber-600 text-white"
                              : "border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
                          )}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportingPostId(null)}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onReportPost(post, reportReason);
                          setReportingPostId(null);
                        }}
                        className="rounded-full bg-amber-600 px-3.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Submit Report
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Social Comments Drawer */}
                {showComments && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 sm:px-5 py-3.5 space-y-3">
                    {post.comments.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Be the first to ask a question or recommend a product!
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {post.comments.map((cm) => (
                          <div
                            key={cm.id}
                            className="rounded-2xl bg-white px-3.5 py-2.5 text-xs border border-slate-100"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                {cm.authorName}
                                {cm.authorRole === "company" && (
                                  <span className="ml-1.5 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                                    Pro
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-400">
                                  {cm.timeAgo}
                                </span>
                                {role === "admin" && onDeleteComment && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteComment(post.id, cm.id)}
                                    aria-label={`Delete comment by ${cm.authorName}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1 text-slate-700">{cm.text}</p>

                            {/* Reply Trigger */}
                            <div className="mt-1.5 flex items-center gap-3">
                              {onReplyComment && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReplyingToCommentId(
                                      replyingToCommentId === cm.id ? null : cm.id
                                    )
                                  }
                                  className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                                >
                                  {replyingToCommentId === cm.id ? "Cancel" : "Reply"}
                                </button>
                              )}
                              {cm.replies && cm.replies.length > 0 && (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  {cm.replies.length}{" "}
                                  {cm.replies.length === 1 ? "reply" : "replies"}
                                </span>
                              )}
                            </div>

                            {/* Threaded Replies */}
                            {cm.replies && cm.replies.length > 0 && (
                              <div className="mt-2.5 ml-2.5 pl-3 border-l-2 border-teal-200/80 space-y-2">
                                {cm.replies.map((rep) => (
                                  <div
                                    key={rep.id}
                                    className="rounded-xl bg-slate-50/90 px-3 py-2 text-xs border border-slate-100"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-slate-900">
                                        {rep.authorName}
                                        {rep.authorRole === "company" && (
                                          <span className="ml-1.5 rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold text-sky-700">
                                            Pro
                                          </span>
                                        )}
                                      </span>
                                      <span className="text-[10px] text-slate-400">
                                        {rep.timeAgo}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-slate-700">{rep.text}</p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Inline Reply Composer */}
                            {replyingToCommentId === cm.id && onReplyComment && (
                              <form
                                className="mt-2.5 flex gap-1.5"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const val = (replyDrafts[cm.id] ?? "").trim();
                                  if (!val) return;
                                  onReplyComment(post.id, cm.id, val);
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [cm.id]: "",
                                  }));
                                  setReplyingToCommentId(null);
                                }}
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={replyDrafts[cm.id] ?? ""}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [cm.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={`Reply to ${cm.authorName}…`}
                                  className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                                />
                                <button
                                  type="submit"
                                  className="rounded-full bg-teal-700 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800 transition cursor-pointer"
                                >
                                  Reply
                                </button>
                              </form>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (commentDrafts[post.id] ?? "").trim();
                        if (!val) return;
                        onAddComment(post.id, val);
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: "" }));
                      }}
                    >
                      <input
                        type="text"
                        value={commentDrafts[post.id] ?? ""}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a comment or ask about pricing..."
                        className="flex-1 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 transition cursor-pointer"
                      >
                        Post
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Right Social Sidebar (Desktop): Quick AI/Calc + Companies to Follow */}
      <aside className="hidden lg:block lg:col-span-4 space-y-5">
        {/* Calm Quick Tools Card */}
        <div className="rounded-3xl bg-slate-900 p-5 text-white shadow-sm space-y-3.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-teal-300">
            <Sparkles className="h-3.5 w-3.5" /> Free Smart Tools
          </span>
          <h3 className="text-base font-bold leading-snug">
            Not sure what materials or budget you need?
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Try our instant Material Calculator or ask the AI Estimator to match products &amp; verified pros in seconds.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-teal-600 hover:bg-teal-500 py-2.5 text-xs font-bold text-white transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Helper
            </button>
            <button
              type="button"
              onClick={() => onOpenCalculator(services[0].id)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
            >
              <Calculator className="h-3.5 w-3.5" />
              Calculator
            </button>
          </div>
        </div>

        {/* Suggested Companies to Follow */}
        <div className="glass-card rounded-3xl border border-white/80 p-5 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              Top Construction Pros
            </h3>
            <span className="text-[11px] font-semibold text-orange-600">
              Verified
            </span>
          </div>

          <div className="space-y-3">
            {companies.slice(0, 4).map((cmp) => {
              const following = followedCompanyIds.includes(cmp.id);
              return (
                <div
                  key={cmp.id}
                  className="flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCompany(cmp)}
                    className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                  >
                    <img
                      src={cmp.logoUrl}
                      alt={cmp.name}
                      className="h-10 w-10 shrink-0 rounded-2xl object-cover shadow-xs bg-white"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-orange-600 flex items-center gap-1">
                        {cmp.name}
                        {cmp.verified && (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {cmp.rating} • ~{cmp.responseTimeMins}m reply
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFollow(cmp.id)}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer",
                      following
                        ? "bg-slate-100 text-slate-600"
                        : "bg-slate-900 text-white hover:bg-orange-600"
                    )}
                  >
                    {following ? "Following" : "Follow"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {lightbox && (
        <PhotoLightbox
          images={lightbox.images}
          initialIndex={lightbox.index}
          title={lightbox.title}
          caption={lightbox.caption}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}

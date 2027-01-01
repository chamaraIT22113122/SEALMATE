"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Calendar,
  Camera,
  FolderPlus,
  Heart,
  ImagePlus,
  MapPin,
  MessageCircle,
  Package,
  PackagePlus,
  Pencil,
  Phone,
  Pin,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ServiceCategory,
  SocialPost,
  UserAccount,
} from "@/types/buildlink";
import { roleBadgeClasses, roleLabel } from "@/data/accounts";
import { cn, formatCurrency } from "@/lib/utils";
import { compressImageFile } from "@/lib/image-upload";

type ProfileTab = "timeline" | "about" | "following" | "portfolio" | "products" | "saved";

interface ProfileViewProps {
  account: UserAccount;
  linkedCompany?: ConstructionCompany;
  services: ServiceCategory[];
  posts: SocialPost[];
  companies: ConstructionCompany[];
  products: ConstructionProduct[];
  followedCompanyIds: string[];
  onUpdateAvatar: (dataUrl: string) => void;
  onUpdateCover: (dataUrl: string) => void;
  onOpenEditProfile: () => void;
  onCreatePost: (draft: {
    headline?: string;
    caption: string;
    serviceId?: string;
    location?: string;
    budgetLabel?: string;
    imageUrls?: string[];
  }) => void;
  onDeletePost: (postId: string) => void;
  onTogglePinPost?: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onToggleFollow: (companyId: string) => void;
  onOpenCompany: (company: ConstructionCompany) => void;
  onStartChat: (company: ConstructionCompany, serviceId?: string) => void;
  onOpenAddPortfolio: () => void;
  onRemovePortfolioItem: (portfolioId: string) => void;
  onOpenAddProduct: () => void;
  onRemoveProduct: (productId: string) => void;
  onToggleProductStock?: (productId: string) => void;
  onOpenDiscover: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "warning") => void;
}

export function ProfileView({
  account,
  linkedCompany,
  services,
  posts,
  companies,
  products,
  followedCompanyIds,
  onUpdateAvatar,
  onUpdateCover,
  onOpenEditProfile,
  onCreatePost,
  onDeletePost,
  onTogglePinPost,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onToggleFollow,
  onOpenCompany,
  onStartChat,
  onOpenAddPortfolio,
  onRemovePortfolioItem,
  onOpenAddProduct,
  onRemoveProduct,
  onToggleProductStock,
  onOpenDiscover,
  onNotify,
}: ProfileViewProps) {
  const [tab, setTab] = useState<ProfileTab>("timeline");
  const [caption, setCaption] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const effectiveCover = account.coverImageUrl || linkedCompany?.coverImageUrl;
  const effectiveAvatar =
    account.avatarUrl ||
    (account.role === "company" ? linkedCompany?.logoUrl : undefined);

  const myPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.authorId === account.id ||
          (account.companyId && p.companyId === account.companyId) ||
          (!p.authorId && p.authorName === account.name)
      ),
    [posts, account.id, account.companyId, account.name]
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => p.savedByMe),
    [posts]
  );

  const followedCompanies = useMemo(
    () => companies.filter((c) => followedCompanyIds.includes(c.id)),
    [companies, followedCompanyIds]
  );

  // Facebook-style personal timeline: user's own posts + posts from followed accounts
  const timelinePosts = useMemo(() => {
    const followedNames = new Set(
      followedCompanies.map((c) => c.name.trim().toLowerCase())
    );
    return posts.filter((p) => {
      const isMine =
        p.authorId === account.id ||
        (account.companyId && p.companyId === account.companyId) ||
        p.authorName.toLowerCase() === account.name.toLowerCase();
      if (isMine) return true;
      if (p.companyId && followedCompanyIds.includes(p.companyId)) return true;
      if (followedNames.has(p.authorName.trim().toLowerCase())) return true;
      return false;
    });
  }, [
    posts,
    account.id,
    account.companyId,
    account.name,
    followedCompanyIds,
    followedCompanies,
  ]);

  const myProducts = useMemo(
    () =>
      account.role === "company"
        ? products.filter(
            (p) => p.supplierName.toLowerCase() === account.name.toLowerCase()
          )
        : [],
    [products, account.role, account.name]
  );

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 360, 0.85);
      onUpdateAvatar(url);
    } catch {
      onNotify("Please choose a valid image file.", "warning");
    }
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 1200, 0.82);
      onUpdateCover(url);
    } catch {
      onNotify("Please choose a valid image file.", "warning");
    }
  };

  const handlePostPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6);
    if (files.length === 0) return;
    const compressed: string[] = [];
    for (const file of files) {
      try {
        const url = await compressImageFile(file, 960, 0.82);
        compressed.push(url);
      } catch {
        // Ignore invalid files
      }
    }
    if (compressed.length > 0) {
      setPostImages((prev) => [...prev, ...compressed].slice(0, 6));
    } else {
      onNotify("Please choose valid image files.", "warning");
    }
    e.target.value = "";
  };

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim() && postImages.length === 0) return;
    onCreatePost({
      caption: caption.trim(),
      location: account.city || "Sri Lanka",
      imageUrls: postImages,
    });
    setCaption("");
    setPostImages([]);
  };

  const companyOffering =
    linkedCompany?.offeringType ?? account.offeringType ?? "both";
  const showCompanyPortfolio =
    account.role === "company" && companyOffering !== "products";
  const showCompanyProducts =
    account.role === "company" && companyOffering !== "services";

  const profileTabs: { id: ProfileTab; label: string; count?: number }[] = [
    { id: "timeline", label: "Timeline", count: timelinePosts.length },
    { id: "about", label: "About" },
    { id: "following", label: "Following", count: followedCompanies.length },
    ...(showCompanyPortfolio
      ? [
          {
            id: "portfolio" as ProfileTab,
            label: "Portfolio",
            count: linkedCompany?.portfolio.length ?? 0,
          },
        ]
      : []),
    ...(showCompanyProducts
      ? [
          {
            id: "products" as ProfileTab,
            label: "Products",
            count: myProducts.length,
          },
        ]
      : []),
    { id: "saved", label: "Saved", count: savedPosts.length },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 pb-10">
      {/* Facebook-Style Profile Header Card */}
      <section className="-mx-3.5 sm:mx-0 overflow-hidden rounded-none sm:rounded-3xl border-y sm:border border-slate-200/90 bg-white shadow-sm">
        {/* Cover Banner */}
        <div
          className={cn(
            "relative h-36 sm:h-56 w-full bg-gradient-to-br overflow-hidden",
            linkedCompany?.coverColor ?? "from-[#0c2d5c] via-teal-800 to-slate-900"
          )}
        >
          {effectiveCover && (
            <img
              src={effectiveCover}
              alt={`${account.name} cover`}
              className="h-full w-full object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
          <label className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-xs font-bold text-slate-900 shadow-md hover:bg-white transition cursor-pointer">
            <Camera className="h-4 w-4 text-[#0c2d5c]" />
            <span>{effectiveCover ? "Edit Cover Photo" : "Add Cover Photo"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverFile}
              className="sr-only"
            />
          </label>
        </div>

        {/* Profile Avatar + Name + Action Buttons */}
        <div className="px-5 sm:px-7 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              {/* Avatar with Camera Overlay */}
              <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden">
                {effectiveAvatar ? (
                  <img
                    src={effectiveAvatar}
                    alt={account.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={cn(
                      "flex h-full w-full items-center justify-center bg-gradient-to-br text-3xl font-black text-white",
                      account.avatarGradient
                    )}
                  >
                    {account.initials}
                  </div>
                )}
                <label
                  aria-label="Upload profile picture"
                  className="absolute right-1 bottom-1 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/90 text-white shadow hover:bg-[#0c2d5c] transition cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="pb-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                    {account.name}
                  </h1>
                  {account.verified && (
                    <BadgeCheck className="h-5 w-5 text-teal-600" />
                  )}
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
                      roleBadgeClasses(account.role)
                    )}
                  >
                    {roleLabel(account.role)}
                  </span>
                  {account.role === "company" && (
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                      {companyOffering === "products"
                        ? "Products Only"
                        : companyOffering === "services"
                          ? "Services Only"
                          : "Products & Services"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 max-w-xl">
                  {linkedCompany?.tagline || account.bio || "Welcome to my SealMate profile."}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-teal-700" />
                    {account.city || "Sri Lanka"}
                  </span>
                  <span>•</span>
                  <span>{myPosts.length} posts</span>
                  <span>•</span>
                  <span>{followedCompanies.length} following</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {showCompanyPortfolio && (
                <button
                  type="button"
                  onClick={onOpenAddPortfolio}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c2d5c] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#092246] transition cursor-pointer"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
                  Add Portfolio
                </button>
              )}
              {showCompanyProducts && (
                <button
                  type="button"
                  onClick={onOpenAddProduct}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 transition cursor-pointer"
                >
                  <PackagePlus className="h-3.5 w-3.5" />
                  Add Product
                </button>
              )}
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200 transition cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            </div>
          </div>

          {/* Facebook-Style Profile Navigation Tabs */}
          <div className="mt-5 flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-slate-100 pt-2">
            {profileTabs.map((pt) => {
              const active = tab === pt.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setTab(pt.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
                    active
                      ? "bg-[#0c2d5c]/10 text-[#0c2d5c] border-b-2 border-[#0c2d5c]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  {pt.label}
                  {pt.count !== undefined && (
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-extrabold text-slate-600">
                      {pt.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TIMELINE TAB */}
      {tab === "timeline" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Intro Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3.5">
              <h2 className="text-sm font-extrabold text-slate-900">Intro</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {account.bio || "Add a short bio so people on SealMate know more about you."}
              </p>

              <div className="space-y-2.5 text-xs text-slate-600 pt-1">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>
                    Lives in <strong className="text-slate-900">{account.city || "Sri Lanka"}</strong>
                  </span>
                </div>
                {account.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>{account.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Joined {account.createdAt}</span>
                </div>
                {account.role === "company" && linkedCompany && (
                  <>
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
                      <span>
                        License:{" "}
                        <strong className="font-mono text-slate-900">
                          {linkedCompany.licenseNumber}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>
                        {linkedCompany.yearsExperience} yrs experience •{" "}
                        {linkedCompany.completedProjects} completed projects
                      </span>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenEditProfile}
                className="w-full rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200 transition cursor-pointer"
              >
                Edit Details
              </button>
            </div>
          </aside>

          {/* Right Personal Timeline Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Inline Facebook-Style Timeline Post Composer */}
            <form
              onSubmit={handlePostSubmit}
              className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden bg-slate-100">
                  {effectiveAvatar ? (
                    <img
                      src={effectiveAvatar}
                      alt={account.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={cn(
                        "flex h-full w-full items-center justify-center bg-gradient-to-br text-xs font-extrabold text-white",
                        account.avatarGradient
                      )}
                    >
                      {account.initials}
                    </div>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={`What's on your mind, ${account.name.split(" ")[0]}?`}
                  className="flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              {postImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {postImages.map((img, idx) => (
                    <div
                      key={`${idx}-${img.slice(0, 24)}`}
                      className="relative h-32 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={img}
                        alt={`Post attachment ${idx + 1}`}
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
                    <label className="flex h-32 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 text-xs font-bold text-slate-600 hover:border-teal-500 hover:text-teal-700 cursor-pointer">
                      <Plus className="h-4 w-4" />
                      <span>Add more</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePostPhoto}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
                  <ImagePlus className="h-4 w-4 text-emerald-600" />
                  <span>Photo / Images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePostPhoto}
                    className="sr-only"
                  />
                </label>

                <button
                  type="submit"
                  disabled={!caption.trim() && postImages.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-5 py-2 text-xs font-bold text-white hover:bg-[#092246] disabled:opacity-45 transition cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5 text-amber-400" />
                  Post
                </button>
              </div>
            </form>

            {/* Timeline Posts (Own Posts + Followed Accounts, Facebook-style) */}
            {timelinePosts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-800">
                  No posts on your timeline yet
                </p>
                <p className="text-xs text-slate-500">
                  Share an update above or follow waterproofing companies to see their latest posts here!
                </p>
              </div>
            ) : (
              timelinePosts.map((post) => {
                const isOwnPost =
                  post.authorId === account.id ||
                  (Boolean(account.companyId) &&
                    post.companyId === account.companyId) ||
                  post.authorName.toLowerCase() === account.name.toLowerCase();
                const postCompany = post.companyId
                  ? companies.find((c) => c.id === post.companyId)
                  : companies.find(
                      (c) =>
                        c.name.trim().toLowerCase() ===
                        post.authorName.trim().toLowerCase()
                    );
                const postAvatarUrl = isOwnPost
                  ? effectiveAvatar
                  : post.authorLogoUrl || postCompany?.logoUrl;

                return (
                <article
                  key={post.id}
                  className="rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden"
                >
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden">
                          {postAvatarUrl ? (
                            <img
                              src={postAvatarUrl}
                              alt={post.authorName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className={cn(
                                "flex h-full w-full items-center justify-center bg-gradient-to-br text-xs font-extrabold text-white",
                                post.authorGradient
                              )}
                            >
                              {post.authorAvatarInitials}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-slate-900">
                              {post.authorName}
                            </p>
                            {!isOwnPost && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-700">
                                <UserCheck className="h-2.5 w-2.5" />
                                Following
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {post.location} • {post.timeAgo}
                          </p>
                        </div>
                      </div>
                      {isOwnPost && (
                        <div className="flex items-center gap-1.5">
                          {onTogglePinPost && (
                            <button
                              type="button"
                              onClick={() => onTogglePinPost(post.id)}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                                post.pinned
                                  ? "border-amber-300 bg-amber-50 text-amber-800"
                                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                              )}
                            >
                              <Pin className="h-3 w-3" />
                              {post.pinned ? "Pinned" : "Pin"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeletePost(post.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {post.headline}
                      </h3>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                        {post.caption}
                      </p>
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
                          <div className="rounded-2xl overflow-hidden border border-slate-100 max-h-80">
                            <img
                              src={gallery[0]}
                              alt={post.headline || "Post photo"}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        );
                      }
                      return (
                        <div className="grid grid-cols-2 gap-1.5 rounded-2xl overflow-hidden">
                          {gallery.slice(0, 4).map((src, idx) => (
                            <div
                              key={`${post.id}-pfimg-${idx}`}
                              className="relative h-44 bg-slate-100 overflow-hidden"
                            >
                              <img
                                src={src}
                                alt={`Photo ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              {idx === 3 && gallery.length > 4 && (
                                <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-lg font-extrabold text-white">
                                  +{gallery.length - 4}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    <div className="flex items-center gap-4 border-t border-slate-100 pt-3 text-xs font-bold text-slate-600">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 cursor-pointer",
                          post.likedByMe && "text-rose-600"
                        )}
                      >
                        <Heart
                          className={cn(
                            "h-4 w-4",
                            post.likedByMe && "fill-rose-600"
                          )}
                        />
                        {post.likes}
                      </button>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle className="h-4 w-4" />
                        {post.comments.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleSave(post.id)}
                        className={cn(
                          "ml-auto inline-flex items-center gap-1 cursor-pointer",
                          post.savedByMe && "text-violet-600"
                        )}
                      >
                        <Bookmark
                          className={cn(
                            "h-4 w-4",
                            post.savedByMe && "fill-violet-600"
                          )}
                        />
                        {post.savedByMe ? "Saved" : "Save"}
                      </button>
                    </div>

                    {/* Comments */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      {post.comments.map((cm) => (
                        <div
                          key={cm.id}
                          className="rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-slate-900">
                            {cm.authorName}
                          </span>{" "}
                          <span className="text-[10px] text-slate-400">
                            • {cm.timeAgo}
                          </span>
                          <p className="text-slate-700 mt-0.5">{cm.text}</p>
                        </div>
                      ))}
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = (commentDrafts[post.id] ?? "").trim();
                          if (!val) return;
                          onAddComment(post.id, val);
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: "",
                          }));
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
                          placeholder="Write a comment…"
                          className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                        >
                          Post
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ABOUT TAB */}
      {tab === "about" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              About {account.name}
            </h2>
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#092246] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-400" />
              Edit Profile
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl bg-slate-50 p-4 space-y-1">
              <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                Contact &amp; Login
              </p>
              <p className="font-bold text-slate-900">{account.email}</p>
              <p className="text-slate-600">{account.phone || "No phone added yet"}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 space-y-1">
              <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                Location &amp; Role
              </p>
              <p className="font-bold text-slate-900">{account.city || "Sri Lanka"}</p>
              <p className="text-slate-600">{roleLabel(account.role)} • Joined {account.createdAt}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 space-y-1 text-xs">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
              Bio
            </p>
            <p className="text-slate-700 leading-relaxed">
              {account.bio || "No bio added yet."}
            </p>
          </div>
        </section>
      )}

      {/* FOLLOWING TAB */}
      {tab === "following" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-700" />
              Following ({followedCompanies.length})
            </h2>
            <button
              type="button"
              onClick={onOpenDiscover}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Find Specialists
            </button>
          </div>
          {followedCompanies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                You aren&apos;t following any specialists yet
              </p>
              <p className="text-xs text-slate-500">
                Explore verified waterproofing companies in Discover and follow your favorites.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {followedCompanies.map((cmp) => (
                <div
                  key={cmp.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCompany(cmp)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <img
                      src={cmp.logoUrl}
                      alt={cmp.name}
                      className="h-11 w-11 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {cmp.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {cmp.city} • ★ {cmp.rating}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartChat(cmp)}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800 cursor-pointer"
                    >
                      Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(cmp.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <UserCheck className="h-3 w-3" />
                      Following
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PORTFOLIO TAB (Company) */}
      {tab === "portfolio" && showCompanyPortfolio && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Completed Portfolio Projects ({linkedCompany?.portfolio.length ?? 0})
            </h2>
            <button
              type="button"
              onClick={onOpenAddPortfolio}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#092246] cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
              Add Portfolio Project
            </button>
          </div>
          {!linkedCompany || linkedCompany.portfolio.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No completed projects published yet. Add your first project showcase!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {linkedCompany.portfolio.map((item) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {item.location} • {item.durationDays} days
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePortfolioItem(item.id)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong>After:</strong> {item.afterSummary}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PRODUCTS TAB (Company) */}
      {tab === "products" && showCompanyProducts && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-teal-700" />
              Company Products ({myProducts.length})
            </h2>
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Add Product
            </button>
          </div>
          {myProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No products listed under your company yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myProducts.map((prod) => (
                <article
                  key={prod.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {prod.imageUrl && (
                      <img
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="h-14 w-14 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {prod.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {prod.brand} • {formatCurrency(prod.unitPrice)}/{prod.unit}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onToggleProductStock && (
                      <button
                        type="button"
                        onClick={() => onToggleProductStock(prod.id)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                          prod.inStock
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        )}
                      >
                        {prod.inStock ? "In Stock" : "Out of Stock"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(prod.id)}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SAVED TAB */}
      {tab === "saved" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-violet-600" />
            Saved Posts ({savedPosts.length})
          </h2>
          {savedPosts.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved posts yet. Bookmark posts in the Feed to keep them here.
            </p>
          ) : (
            <div className="space-y-3">
              {savedPosts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-1"
                >
                  <p className="text-sm font-bold text-slate-900">
                    {post.headline}
                  </p>
                  <p className="text-xs text-slate-600">{post.caption}</p>
                  <p className="text-[11px] text-slate-400">
                    By {post.authorName} • {post.location}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

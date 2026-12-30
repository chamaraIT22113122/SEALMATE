import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, MessageSquare } from "lucide-react";
import { INITIAL_SOCIAL_POSTS } from "@/data/dummy-db";

const BASE_URL = "https://sealmate.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const post = INITIAL_SOCIAL_POSTS.find((p) => p.id === decodedId);

  const title = post
    ? `${post.authorName} — ${post.headline || post.caption.slice(0, 60)} | SealMate`
    : "Shared Waterproofing Post | SealMate";
  const description = post
    ? post.caption.slice(0, 160)
    : "View this waterproofing project update on SealMate — Sri Lanka's waterproofing social marketplace.";
  const image = post?.imageUrl || post?.imageUrls?.[0] || "/images/logos/sealmate-logo.png";
  const absoluteImage = image.startsWith("http") ? image : `${BASE_URL}${image}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/post/${encodeURIComponent(decodedId)}`,
      siteName: "SealMate",
      type: "article",
      images: [{ url: absoluteImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };
}

export default async function SharedPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const post = INITIAL_SOCIAL_POSTS.find((p) => p.id === decodedId);

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white shadow-lg overflow-hidden">
        <div className="flex items-center justify-between gap-3 bg-[#0c2d5c] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logos/sealmate-logo.png"
              alt="SealMate"
              className="h-8 w-8 rounded-full bg-white p-0.5 object-contain"
            />
            <div>
              <span className="text-sm font-extrabold tracking-tight block leading-none">
                SEAL<span className="text-amber-400">MATE</span>
              </span>
              <span className="text-[10px] text-slate-300">
                Shared Waterproofing Post
              </span>
            </div>
          </div>
          <Link
            href={`/?post=${encodeURIComponent(decodedId)}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 hover:bg-teal-500 px-3.5 py-1.5 text-xs font-bold text-white transition"
          >
            Open in Feed
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {post ? (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-slate-800 text-xs font-extrabold text-white">
                {post.authorAvatarInitials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {post.authorName}
                  </p>
                  {post.verified && (
                    <BadgeCheck className="h-4 w-4 text-sky-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {post.location} • {post.timeAgo}
                </p>
              </div>
            </div>

            {post.headline && (
              <h1 className="text-base font-extrabold text-slate-900">
                {post.headline}
              </h1>
            )}
            <p className="text-sm text-slate-700 leading-relaxed">
              {post.caption}
            </p>

            {(post.imageUrl || post.imageUrls?.[0]) && (
              <img
                src={post.imageUrl || post.imageUrls?.[0]}
                alt={post.headline || post.authorName}
                className="w-full max-h-80 rounded-2xl object-cover border border-slate-100"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <Link
                href={`/?post=${encodeURIComponent(decodedId)}`}
                className="inline-flex items-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                View Comments &amp; Chat on SealMate
              </Link>
              <Link
                href="/register"
                className="text-xs font-bold text-[#0c2d5c] hover:underline"
              >
                Create free account →
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center space-y-4">
            <h1 className="text-base font-extrabold text-slate-900">
              View this post on SealMate
            </h1>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              Open the live SealMate feed to view this post, inspect photos, and
              chat directly with verified Sri Lankan waterproofing specialists.
            </p>
            <Link
              href={`/?post=${encodeURIComponent(decodedId)}`}
              className="inline-flex items-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition"
            >
              Open Post in SealMate
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

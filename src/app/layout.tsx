import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Noto_Sans_Sinhala,
} from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const notoSansSinhala = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  variable: "--font-sinhala",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://buildlink.lk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SealMate",
    template: "%s | SealMate",
  },
  description:
    "Connect with CIDA-verified waterproofing specialists in Sri Lanka, calculate exact membrane quantities, chat directly with pros, and explore top waterproofing systems.",
  keywords: [
    "waterproofing Sri Lanka",
    "roof slab waterproofing Colombo",
    "bathroom waterproofing tanking",
    "PU liquid membrane LKR",
    "damp proofing contractors",
    "SealMate Waterproofing",
  ],
  authors: [{ name: "SealMate" }],
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/images/logos/sealmate-logo.png", sizes: "192x192", type: "image/png" },
      { url: "/images/logos/sealmate-logo.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/images/logos/sealmate-logo.png",
    apple: "/images/logos/sealmate-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_LK",
    url: siteUrl,
    siteName: "SealMate",
    title:
      "SealMate — Verified Waterproofing Specialists, LKR Quotes & Smart Materials",
    description:
      "Compare verified waterproofing contractors, calculate exact membrane quantities, and export itemized LKR PDF quotes.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SealMate — Waterproofing Specialists & Smart Materials",
    description:
      "Verified waterproofing pros, smart membrane calculator, live project chat, and instant PDF quotes.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c2d5c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${notoSansSinhala.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans bg-[#f5f7f9] text-slate-900 antialiased selection:bg-teal-600/15 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}

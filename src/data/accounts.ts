import type { UserAccount, UserRole } from "@/types/buildlink";
import { IMPORTED_COMPANY_ACCOUNTS } from "./imported-companies";

export const AVATAR_GRADIENTS = [
  "from-teal-600 to-emerald-600",
  "from-sky-600 to-indigo-600",
  "from-slate-700 to-slate-900",
  "from-amber-600 to-orange-600",
  "from-cyan-600 to-teal-700",
  "from-emerald-600 to-teal-800",
] as const;

export const INITIAL_ACCOUNTS: UserAccount[] = [
  {
    id: "acc-homeowner-kasun",
    role: "homeowner",
    name: "Kasun Perera",
    email: "kasun@buildlink.lk",
    password: "password123",
    phone: "+94 77 412 8890",
    city: "Colombo 05",
    bio: "Homeowner renovating a 2-story residence in Nawala. Comparing verified contractors and standard-to-premium materials.",
    initials: "KP",
    avatarGradient: "from-sky-600 to-indigo-600",
    followedCompanyIds: ["cmp-apex", "cmp-horizon"],
    verified: true,
    twoFactorEnabled: false,
    defaultMaterialTier: "standard",
    createdAt: "2026-08-14",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: true,
      whatsappHandoff: true,
      materialPriceDrops: true,
    },
    sessions: [
      {
        id: "sess-1",
        device: "Chrome on Windows",
        location: "Colombo, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
      {
        id: "sess-2",
        device: "Safari on iPhone 15",
        location: "Colombo, Sri Lanka",
        lastActive: "2 hours ago",
      },
    ],
    isSystemDemo: true,
  },
  {
    id: "acc-company-megakem",
    role: "company",
    status: "active",
    name: "Megakem",
    email: "info@megakemglobal.com",
    password: "megakem2026",
    phone: "+94 777 535 755",
    city: "Colombo 05 - Nawala / Havelock",
    bio: "Sri Lanka's leading ISO 9001:2015 & ECO Label certified manufacturer and professional applicator of waterproofing systems and construction chemicals (Member of Wardena Venture Holdings). Head Office: No. 600, Welikada-Nawala Road, Sri Jayawardenepura Kotte.",
    initials: "MK",
    avatarGradient: "from-[#194da0] to-[#0d4269]",
    avatarUrl: "/images/megakem/logo.png",
    coverImageUrl: "/images/megakem/cover.jpg",
    verified: true,
    twoFactorEnabled: false,
    defaultMaterialTier: "premium",
    companyId: "cmp-megakem",
    licenseNumber: "ISO 9001:2015 • CIDA-SP-WP",
    createdAt: "2025-06-01",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: true,
      whatsappHandoff: true,
      materialPriceDrops: true,
    },
    sessions: [
      {
        id: "sess-mk1",
        device: "Megakem Official Desk",
        location: "Nawala, Sri Jayawardenepura Kotte",
        lastActive: "Active now",
        current: true,
      },
    ],
  },
  {
    id: "acc-company-apex",
    role: "company",
    name: "Apex Shield Constructions",
    email: "ops@apexshield.lk",
    password: "password123",
    phone: "+94 11 258 9940",
    city: "Colombo 03",
    bio: "CIDA C4 licensed waterproofing, structural renovation, and turnkey finishing specialists serving Western Province.",
    initials: "AS",
    avatarGradient: "from-teal-600 to-emerald-600",
    verified: true,
    twoFactorEnabled: true,
    defaultMaterialTier: "premium",
    companyId: "cmp-apex",
    licenseNumber: "CIDA-C4-8821",
    createdAt: "2025-11-02",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: true,
      whatsappHandoff: true,
      materialPriceDrops: false,
    },
    sessions: [
      {
        id: "sess-c1",
        device: "Edge on Windows Workstation",
        location: "Colombo 03, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
    ],
    isSystemDemo: true,
  },
  {
    id: "acc-admin-buildlink",
    role: "admin",
    name: "Nadeesha Silva",
    email: "admin@buildlink.lk",
    password: "password123",
    phone: "+94 11 700 1000",
    city: "Colombo 02",
    bio: "BuildLink Trust & Verification Lead managing contractor CIDA license audits, featured listings, and marketplace integrity.",
    initials: "NS",
    avatarGradient: "from-slate-700 to-slate-900",
    verified: true,
    twoFactorEnabled: true,
    defaultMaterialTier: "standard",
    createdAt: "2025-01-10",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: false,
      whatsappHandoff: false,
      materialPriceDrops: false,
    },
    sessions: [
      {
        id: "sess-a1",
        device: "Chrome on Windows (Admin Console)",
        location: "Colombo 02, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
    ],
    isSystemDemo: true,
  },
  ...IMPORTED_COMPANY_ACCOUNTS,
];

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "BL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "homeowner":
      return "Homeowner";
    case "company":
      return "Pro Company";
    case "admin":
      return "Platform Admin";
  }
}

export function roleBadgeClasses(role: UserRole): string {
  switch (role) {
    case "homeowner":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "company":
      return "bg-teal-50 text-teal-700 border-teal-200";
    case "admin":
      return "bg-slate-900 text-white border-slate-900";
  }
}

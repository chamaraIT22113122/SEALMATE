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
    id: "acc-admin-buildlink",
    role: "admin",
    name: "SealMate Admin",
    email: "admin@buildlink.lk",
    password: "password123",
    phone: "+94 11 700 1000",
    city: "Colombo 02",
    bio: "SealMate Trust & Verification Lead managing contractor CIDA license audits, featured listings, and marketplace integrity.",
    initials: "SA",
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
        device: "Admin Console",
        location: "Colombo 02, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
    ],
    isSystemDemo: true,
  },
  {
    id: "acc-homeowner-kasun",
    role: "homeowner",
    status: "active",
    name: "Kasun Perera",
    email: "kasun.perera@gmail.com",
    password: "kasun2026",
    phone: "+94 77 482 1905",
    city: "Colombo 07 - Cinnamon Gardens",
    bio: "Homeowner in Nawala / Colombo looking for reliable roof slab and bathroom waterproofing advice and CIDA-verified applicators.",
    initials: "KP",
    avatarGradient: "from-sky-600 to-indigo-600",
    followedCompanyIds: ["cmp-megakem", "cmp-ceylonseal"],
    verified: true,
    twoFactorEnabled: false,
    defaultMaterialTier: "standard",
    createdAt: "2026-11-12",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: true,
      whatsappHandoff: true,
      materialPriceDrops: true,
    },
    sessions: [
      {
        id: "sess-kp1",
        device: "Kasun Homeowner Session",
        location: "Colombo, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
    ],
  },
  {
    id: "acc-company-ceylonseal",
    role: "company",
    status: "active",
    name: "CeylonSeal Pro",
    email: "sales@ceylonseal.lk",
    password: "ceylonseal2026",
    phone: "+94 77 910 4422",
    city: "Kandy",
    bio: "CIDA-verified waterproofing contractor and direct supplier of polyurethane roof membranes and potable-water tanking systems serving Colombo, Kandy, and Gampaha.",
    initials: "CS",
    avatarGradient: "from-emerald-600 to-teal-800",
    verified: true,
    twoFactorEnabled: false,
    defaultMaterialTier: "premium",
    companyId: "cmp-ceylonseal",
    offeringType: "both",
    licenseNumber: "CIDA-SP-WP-4812",
    createdAt: "2026-03-18",
    notifications: {
      quoteAlerts: true,
      directMessages: true,
      siteVisitReminders: true,
      whatsappHandoff: true,
      materialPriceDrops: true,
    },
    sessions: [
      {
        id: "sess-cs1",
        device: "CeylonSeal Sales Desk",
        location: "Kandy, Sri Lanka",
        lastActive: "Active now",
        current: true,
      },
    ],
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

export type UserRole = "homeowner" | "company" | "admin";

export type CompanyOfferingType = "products" | "services" | "both";

export type ProductTier = "economy" | "standard" | "premium";

export type LeadStage = "new" | "site_visit" | "quoted" | "won" | "completed";

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  icon: string;
  unitLabel: string;
  avgLaborRate: number; // USD per unit
  popular?: boolean;
}

export interface PortfolioItem {
  id: string;
  title: string;
  location: string;
  beforeSummary: string;
  afterSummary: string;
  durationDays: number;
  budgetUsd: number;
  areaSqFt?: number;
  surfaceType?: string;
  warrantyLabel?: string;
  testResult?: string;
  serviceId: string;
  productsUsed: string[]; // product IDs
  accentGradient: string;
  imageUrl?: string;
}

export interface ConstructionCompany {
  id: string;
  name: string;
  tagline: string;
  description: string;
  city: string;
  district?: string; // district id e.g. "colombo", "kandy", "galle"
  serviceDistricts?: string[]; // additional district ids covered
  serviceCities?: string[]; // specific cities covered
  serviceIds: string[];
  /** What this company/contractor offers & displays: products only, services only, or both (defaults to "both") */
  offeringType?: CompanyOfferingType;
  verified: boolean;
  featured: boolean;
  licenseNumber: string;
  insured: boolean;
  yearsExperience: number;
  responseTimeMins: number;
  rating: number;
  reviewCount: number;
  completedProjects: number;
  whatsappPhone: string;
  coverColor: string;
  coverImageUrl?: string;
  logoUrl: string;
  whatsappClicks?: number;
  profileViews?: number;
  portfolio: PortfolioItem[];
}

export interface ProductPackVariant {
  packSize: string;
  priceLkr: number;
  coveragePerUnit: number;
  sku?: string;
}

export interface ProductTds {
  tdsUrl?: string;
  tdsFileName?: string;
  skuCodes?: string;
  chemistry: string;
  recommendedCoats: number;
  dryFilmThickness?: string;
  curingTime?: string;
  elongation?: string;
  applicationMethod?: string;
  surfacePrep?: string;
  potableWaterSafe?: boolean;
  uvResistant?: boolean;
  negativePressureRated?: boolean;
  crackBridgingMm?: number;
  suitableSystemIds: string[];
  /** Optional priority boost (1-100) for primary system match from TDS */
  systemFitNotes?: string;
}

export interface AuthorizedDealer {
  id: string;
  name: string;
  address: string;
  location: string;
  zone?: string;
  phone?: string;
  contactPerson?: string;
  contactMobile?: string;
  isOfficialOutlet?: boolean;
}

export interface ConstructionProduct {
  id: string;
  serviceId: string;
  name: string;
  brand: string;
  tier: ProductTier;
  unit: string;
  unitPrice: number;
  coveragePerUnit: number; // e.g., 1 bucket covers 120 sq. ft.
  coverageUnit: string;
  warrantyYears: number;
  supplierName: string;
  supplierPhone?: string;
  supplierLocation?: string;
  companyId?: string;
  addedByAccountId?: string;
  inStock: boolean;
  sponsored?: boolean;
  specs: string[];
  recommendedFor: string;
  imageUrl?: string;
  tds?: ProductTds;
  packVariants?: ProductPackVariant[];
}

export interface QuoteMaterialItem {
  productId: string;
  productName: string;
  brand: string;
  tier: ProductTier;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface ProjectQuote {
  id: string;
  conversationId: string;
  companyId: string;
  companyName: string;
  serviceId: string;
  serviceName: string;
  title: string;
  laborCost: number;
  materials: QuoteMaterialItem[];
  totalCost: number;
  estimatedDays: number;
  validUntil: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
}

export interface SiteVisit {
  id: string;
  conversationId: string;
  companyId: string;
  companyName: string;
  date: string;
  timeSlot: string;
  address: string;
  status: "requested" | "confirmed" | "declined" | "completed";
}

export type MessageType =
  | "text"
  | "brief"
  | "product_kit"
  | "quote"
  | "site_visit"
  | "attachment"
  | "voice_note"
  | "location";

export interface ChatMessage {
  id: string;
  senderRole: "homeowner" | "company" | "system";
  senderName: string;
  type: MessageType;
  body: string;
  timestamp: string;
  read?: boolean;
  productIds?: string[];
  quoteId?: string;
  siteVisit?: {
    date: string;
    timeSlot: string;
    address: string;
  };
  attachmentName?: string;
  attachmentUrl?: string;
  audioUrl?: string;
  voiceDurationSec?: number;
  locationCoords?: {
    label: string;
    lat: number;
    lng: number;
  };
  briefSummary?: {
    serviceName: string;
    areaSqFt: number;
    budgetTier: ProductTier;
    timeline: string;
    location: string;
  };
}

export interface Conversation {
  id: string;
  ownerAccountId?: string;
  homeownerName: string;
  companyId: string;
  serviceId: string;
  projectTitle: string;
  stage: LeadStage;
  budgetEstimate: number;
  areaSqFt: number;
  location: string;
  unreadCount: number;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface VerifiedReview {
  id: string;
  companyId: string;
  authorName: string;
  serviceName: string;
  quality: number;
  timeliness: number;
  communication: number;
  pricing: number;
  comment: string;
  date: string;
  verifiedProject: boolean;
}

export interface MaintenanceReminder {
  id: string;
  title: string;
  season: string;
  serviceId: string;
  urgency: "high" | "medium" | "low";
  tip: string;
  completed: boolean;
}

export interface SocialComment {
  id: string;
  authorId?: string;
  authorName: string;
  authorRole: "homeowner" | "company";
  text: string;
  timeAgo: string;
  replies?: SocialComment[];
}

export interface SocialPost {
  id: string;
  authorId?: string;
  kind: "company_showcase" | "homeowner_request";
  authorName: string;
  authorSubtitle: string;
  authorAvatarInitials: string;
  authorGradient: string;
  authorLogoUrl?: string;
  verified?: boolean;
  companyId?: string;
  serviceId: string;
  location: string;
  timeAgo: string;
  headline: string;
  caption: string;
  visualGradient: string;
  imageUrl?: string;
  imageUrls?: string[];
  beforeLabel?: string;
  afterLabel?: string;
  budgetLabel?: string;
  durationLabel?: string;
  taggedProductIds: string[];
  likes: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
  pinned?: boolean;
  comments: SocialComment[];
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
  type: "message" | "social" | "system";
}

export interface AccountNotificationPrefs {
  quoteAlerts: boolean;
  directMessages: boolean;
  siteVisitReminders: boolean;
  whatsappHandoff: boolean;
  materialPriceDrops: boolean;
}

export interface AccountSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current?: boolean;
}

export type AccountStatus = "active" | "pending" | "suspended" | "deactivated";

export interface AdminAuditEntry {
  id: string;
  actorName: string;
  action: string;
  target: string;
  category: "account" | "post" | "company" | "review" | "product" | "system";
  timestamp: string;
}

export type PromotionPlanType = "verified_pro" | "sponsored_product";

export type SubscriptionStatus =
  | "pending_payment"
  | "active"
  | "expired"
  | "cancelled";

export interface PromotionSubscription {
  id: string;
  planType: PromotionPlanType;
  companyId: string;
  companyName: string;
  productId?: string;
  productName?: string;
  monthlyFeeLkr: number;
  status: SubscriptionStatus;
  paymentRef?: string;
  startedAt: string;
  nextBillingDate: string;
  renewalsCount: number;
  notes?: string;
}

export interface ContentReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: "post" | "comment" | "user" | "company";
  targetId: string;
  targetLabel: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
}

export interface UserAccount {
  id: string;
  role: UserRole;
  status?: AccountStatus;
  deactivatedAt?: string;
  deactivationReason?: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  bio: string;
  initials: string;
  avatarGradient: string;
  avatarUrl?: string;
  coverImageUrl?: string;
  followedCompanyIds?: string[];
  verified: boolean;
  twoFactorEnabled: boolean;
  defaultMaterialTier: ProductTier;
  companyId?: string;
  /** For company accounts: "products" | "services" | "both" (defaults to "both") */
  offeringType?: CompanyOfferingType;
  licenseNumber?: string;
  cidaDocUrl?: string;
  cidaDocName?: string;
  createdAt: string;
  notifications: AccountNotificationPrefs;
  sessions: AccountSession[];
  isSystemDemo?: boolean;
}

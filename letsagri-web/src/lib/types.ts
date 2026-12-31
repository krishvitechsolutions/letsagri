export type Locale = "en" | "hi";

export interface SiteConfig {
  brandName: string;
  taglineEn: string;
  taglineHi: string;
  supportEmail: string;
  supportPhone: string;
  headquarters: string;
  ratingText: string;
  userCountText: string;
  supportedLocales: string[];
  marketplaceMode: "LISTINGS_AND_ENQUIRIES";
  updatedAt: string;
}

export interface ProductCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  requiresApproval: boolean;
  displayOrder: number;
  active: boolean;
}

export interface Article {
  id: string;
  slug: string;
  locale: Locale;
  category: string;
  title: string;
  summary: string;
  body: string;
  sourceReference?: string;
  reviewedBy?: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  locale: Locale;
  category: string;
  question: string;
  answer: string;
  displayOrder: number;
}

export type EnquiryType = "FARMER" | "BUSINESS" | "BUYER" | "EXPERT" | "PARTNER" | "GENERAL";
export type EnquiryStatus = "NEW" | "IN_REVIEW" | "RESOLVED" | "SPAM";

export interface EnquiryRecord {
  id: string;
  fullName: string;
  phoneOrEmail: string;
  state?: string;
  enquiryType: EnquiryType;
  message: string;
  status: EnquiryStatus;
  triageNote?: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt: string;
}

export interface MarketplacePreviewItem {
  id: string;
  categorySlug: string;
  nameEn: string;
  nameHi: string;
  variety: string;
  sellerName: string;
  sellerType: "FARMER" | "VERIFIED_BUSINESS";
  location: string;
  priceInr: number;
  unit: string;
  season: "Rabi" | "Kharif" | "Seasonal";
  tags: string[];
  rating: number;
  ratingsCount: number;
  description: string;
  accentHex: string;
}

export type AccountType = "FARMER" | "BUSINESS" | "EXPERT";
export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

export interface VerificationItem {
  id: string;
  userId: string;
  fullName: string;
  phoneOrEmail: string;
  entityType: AccountType;
  region: string;
  status: VerificationStatus;
  decisionReason?: string;
  reviewer?: string;
  createdAt: string;
}

export interface FarmPlotRecord {
  id: string;
  plotName: string;
  areaAcres: number;
  cropName: string;
  cropVariety: string;
  growthStage: string;
}

export interface FarmRecord {
  id: string;
  farmName: string;
  totalAreaAcres: number;
  soilType: string;
  irrigationType: string;
  state: string;
  district: string;
  plots: FarmPlotRecord[];
}

export interface Phase2AccountRecord {
  id: string;
  fullName: string;
  phoneOrEmail: string;
  locale: Locale;
  accountType: AccountType;
  state: string;
  district: string;
  businessName?: string;
  requestedCategories?: string[];
  verifiedBadge: boolean;
  consents: {
    termsAccepted: boolean;
    location: boolean;
    notifications: boolean;
    aiTrainingOptIn: boolean;
  };
  createdAt: string;
}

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

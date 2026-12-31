import type {
  Article,
  AuditEvent,
  EnquiryRecord,
  FaqItem,
  Locale,
  MarketplacePreviewItem,
  ProductCategory,
  SiteConfig,
} from "./types";

interface CmsState {
  siteConfig: SiteConfig;
  categories: ProductCategory[];
  articles: Article[];
  faqs: FaqItem[];
  enquiries: EnquiryRecord[];
  auditEvents: AuditEvent[];
}

const initialState: CmsState = {
  siteConfig: {
    brandName: "LetsAgri",
    taglineEn: "Grow Green, Grow Better — Empowering Indian Agriculture",
    taglineHi: "हरा उगाएं, बेहतर उगाएं — भारतीय कृषि को सशक्त बनाएं",
    supportEmail: "namaste@letsagri.com",
    supportPhone: "+91 1800-000-0000",
    headquarters: "India-wide Digital Platform",
    ratingText: "4.6 Pilot Rating",
    userCountText: "12k+ Farmers & Partners",
    supportedLocales: ["en", "hi"],
    marketplaceMode: "LISTINGS_AND_ENQUIRIES",
    updatedAt: "2026-12-31T12:00:00Z",
  },
  categories: [
    { id: "c-1", slug: "grains", nameEn: "Grains & Cereals", nameHi: "अनाज", requiresApproval: false, displayOrder: 1, active: true },
    { id: "c-2", slug: "vegetables", nameEn: "Fresh Vegetables", nameHi: "ताज़ी सब्ज़ियाँ", requiresApproval: false, displayOrder: 2, active: true },
    { id: "c-3", slug: "fruits", nameEn: "Seasonal Fruits", nameHi: "मौसमी फल", requiresApproval: false, displayOrder: 3, active: true },
    { id: "c-4", slug: "pulses", nameEn: "Pulses & Oilseeds", nameHi: "दालें व तिलहन", requiresApproval: false, displayOrder: 4, active: true },
    { id: "c-5", slug: "seeds", nameEn: "Approved Seeds", nameHi: "प्रमाणित बीज", requiresApproval: true, displayOrder: 5, active: true },
    { id: "c-6", slug: "organic-inputs", nameEn: "Organic Bio-Inputs", nameHi: "जैविक कृषि इनपुट", requiresApproval: true, displayOrder: 6, active: true },
  ],
  articles: [
    {
      id: "a-1",
      slug: "soil-moisture-conservation-kharif",
      locale: "en",
      category: "Soil Health",
      title: "Practical Soil Moisture Conservation Before Kharif Sowing",
      summary: "Simple mulching, contour bunding, and organic matter practices that improve water retention without synthetic inputs.",
      body: "Conserving soil moisture before sowing reduces early-season crop stress and supports healthier root development. Adapt field preparation to local soil texture and rainfall patterns; consult your local extension officer or verified expert for plot-specific planning.",
      sourceReference: "ICAR Sustainable Soil Guidelines (Educational Summary)",
      reviewedBy: "Agronomy Editorial Review",
      status: "PUBLISHED",
      updatedAt: "2026-12-28T09:00:00Z",
    },
    {
      id: "a-2",
      slug: "safe-crop-photo-capture-guide",
      locale: "en",
      category: "Crop Health",
      title: "How to Capture Clear Photos for Preliminary AI Crop Scanning",
      summary: "Three quick steps—close leaf photo, whole-plant view, and wider field frame—to help experts and AI evaluate crop stress accurately.",
      body: "Natural morning or late-afternoon light works best. Avoid heavy shadows, keep the affected leaf steady inside the frame, and always include crop variety and sowing date. AI crop scan outputs are preliminary observations and not guaranteed diagnoses.",
      sourceReference: "LetsAgri Field Capture Protocol v1.0",
      reviewedBy: "Agronomy Editorial Review",
      status: "PUBLISHED",
      updatedAt: "2026-12-29T10:30:00Z",
    },
    {
      id: "a-3",
      slug: "soil-moisture-conservation-kharif-hi",
      locale: "hi",
      category: "मृदा स्वास्थ्य",
      title: "खरीफ बुवाई से पहले मिट्टी की नमी बचाने के व्यावहारिक तरीके",
      summary: "पलवार (मल्चिंग), मेड़बंदी और जैविक पदार्थों के उपयोग से पानी की बचत और मिट्टी की उर्वरता बढ़ाएं।",
      body: "बुवाई से पहले मिट्टी की नमी बचाकर फसल को शुरुआती तनाव से सुरक्षित रखा जा सकता है। अपने खेत की मिट्टी और स्थानीय वर्षा के अनुसार तैयारी करें तथा आवश्यकता होने पर प्रमाणित कृषि विशेषज्ञ से सलाह लें।",
      sourceReference: "ICAR टिकाऊ मृदा दिशानिर्देश (शैक्षिक सारांश)",
      reviewedBy: "कृषि संपादकीय समीक्षा",
      status: "PUBLISHED",
      updatedAt: "2026-12-28T09:00:00Z",
    },
  ],
  faqs: [
    {
      id: "f-1",
      locale: "en",
      category: "Marketplace",
      question: "Does LetsAgri collect payments or handle delivery at launch?",
      answer: "No. At initial launch, the marketplace operates on a listings-and-direct-enquiries model. Buyers and sellers connect directly and finalize terms independently.",
      displayOrder: 1,
    },
    {
      id: "f-2",
      locale: "en",
      category: "AI Crop Scan",
      question: "Is the AI Crop Scan a guaranteed diagnosis?",
      answer: "No. Pilot coverage includes wheat, rice, cotton, and selected vegetables. Results are preliminary observations showing confidence and uncertainty, with escalation to verified experts when needed. We do not issue blanket chemical dosages.",
      displayOrder: 2,
    },
    {
      id: "f-3",
      locale: "hi",
      category: "बाज़ार",
      question: "क्या लेट्सएग्री शुरुआत में भुगतान या डिलीवरी संभालता है?",
      answer: "नहीं। शुरुआती लॉन्च में बाज़ार केवल लिस्टिंग और सीधी पूछताछ (Enquiry) पर आधारित है। खरीदार और विक्रेता आपस में सीधे संपर्क करके लेन-देन तय करते हैं।",
      displayOrder: 1,
    },
  ],
  enquiries: [
    {
      id: "e-1",
      fullName: "Ramesh Deshmukh",
      phoneOrEmail: "ramesh.farmer@example.com",
      state: "Maharashtra",
      enquiryType: "FARMER",
      message: "Interested in cotton crop calendar reminders in Marathi and Hindi for our FPO group.",
      status: "IN_REVIEW",
      triageNote: "Logged for Phase 8 regional language demand tracking.",
      createdAt: "2026-12-30T14:20:00Z",
    },
  ],
  auditEvents: [
    {
      id: "aud-1",
      actor: "system-seed",
      action: "INIT_PHASE1_CMS",
      entityType: "PLATFORM_SETTINGS",
      entityId: "default",
      summary: "Seeded default EN/HI site config, 6 configurable categories, articles, and FAQs.",
      createdAt: "2026-12-31T12:00:00Z",
    },
  ],
};

// Persist in Node globalThis across dev HMR reloads for smooth local Admin CMS testing
const globalForCms = globalThis as unknown as { __letsagriCms?: CmsState };
if (!globalForCms.__letsagriCms) {
  globalForCms.__letsagriCms = initialState;
}

export function getLocalCms(): CmsState {
  return globalForCms.__letsagriCms!;
}

/**
 * API-first fetch helper: calls Spring Boot backend when LETSAGRI_API_URL is set and reachable,
 * otherwise serves the local Phase 1 CMS fallback store matching Flyway V1 seed schema.
 */
export async function fetchPublicCmsSnapshot(locale: Locale = "en") {
  const apiUrl = process.env.LETSAGRI_API_URL;
  if (apiUrl) {
    try {
      const [configRes, catsRes, articlesRes, faqsRes] = await Promise.all([
        fetch(`${apiUrl}/public/site-config`, { next: { revalidate: 30 } }),
        fetch(`${apiUrl}/public/categories`, { next: { revalidate: 30 } }),
        fetch(`${apiUrl}/public/articles?locale=${locale}`, { next: { revalidate: 30 } }),
        fetch(`${apiUrl}/public/faqs?locale=${locale}`, { next: { revalidate: 30 } }),
      ]);
      if (configRes.ok && catsRes.ok && articlesRes.ok && faqsRes.ok) {
        const articlesData = await articlesRes.json();
        return {
          source: "backend-api" as const,
          siteConfig: (await configRes.json()) as SiteConfig,
          categories: (await catsRes.json()) as ProductCategory[],
          articles: (articlesData.items ?? []) as Article[],
          faqs: (await faqsRes.json()) as FaqItem[],
        };
      }
    } catch {
      // Fallback transparently when backend is offline during frontend-only local dev
    }
  }

  const state = getLocalCms();
  return {
    source: "local-cms-preview" as const,
    siteConfig: state.siteConfig,
    categories: state.categories.filter((c) => c.active).sort((a, b) => a.displayOrder - b.displayOrder),
    articles: state.articles.filter((a) => a.status === "PUBLISHED" && a.locale === locale),
    faqs: state.faqs.filter((f) => f.locale === locale).sort((a, b) => a.displayOrder - b.displayOrder),
  };
}

export const MARKETPLACE_PREVIEW_ITEMS: MarketplacePreviewItem[] = [
  {
    id: "m-1",
    categorySlug: "grains",
    nameEn: "Sharbati Wheat",
    nameHi: "शरबती गेहूं",
    variety: "Grade A • Sun-dried",
    sellerName: "Kisan Unnati FPO",
    sellerType: "FARMER",
    location: "Sehore, Madhya Pradesh",
    priceInr: 2850,
    unit: "quintal",
    season: "Rabi",
    tags: ["Direct Farm", "Bulk Available"],
    rating: 4.8,
    ratingsCount: 64,
    description: "Cleaned whole-grain Sharbati wheat harvested this season. Contact seller for moisture report and pickup.",
    accentHex: "#E8D5B0",
  },
  {
    id: "m-2",
    categorySlug: "vegetables",
    nameEn: "Fresh Baby Spinach",
    nameHi: "ताज़ा पालक",
    variety: "Local Field Harvest",
    sellerName: "GreenLeaf Growers",
    sellerType: "FARMER",
    location: "Nashik, Maharashtra",
    priceInr: 32,
    unit: "kg",
    season: "Seasonal",
    tags: ["Farm Fresh", "Ready Now"],
    rating: 4.9,
    ratingsCount: 112,
    description: "Morning-cut tender spinach bundled in breathable crates for local mandis and retail buyers.",
    accentHex: "#CDE6B8",
  },
  {
    id: "m-3",
    categorySlug: "fruits",
    nameEn: "Alphonso-Type Mangoes",
    nameHi: "आम (रत्नागिरी श्रेणी)",
    variety: "Tree-ripened",
    sellerName: "Konkan Orchard Collective",
    sellerType: "FARMER",
    location: "Ratnagiri, Maharashtra",
    priceInr: 680,
    unit: "dozen",
    season: "Seasonal",
    tags: ["Orchard Direct", "Seasonal"],
    rating: 4.7,
    ratingsCount: 89,
    description: "Sorted orchard crates available for wholesale buyer enquiries. No platform checkout—terms agreed directly.",
    accentHex: "#F9D89C",
  },
  {
    id: "m-4",
    categorySlug: "pulses",
    nameEn: "Tur / Arhar Dal (Whole)",
    nameHi: "तूर / अरहर दाल",
    variety: "Unpolished",
    sellerName: "Vidarbha Pulse Co-op",
    sellerType: "FARMER",
    location: "Amravati, Maharashtra",
    priceInr: 10800,
    unit: "quintal",
    season: "Kharif",
    tags: ["Unpolished", "Co-op"],
    rating: 4.6,
    ratingsCount: 41,
    description: "Naturally cleaned whole pigeon pea stock ready for inspection and direct transport arrangement.",
    accentHex: "#E8CAA9",
  },
  {
    id: "m-5",
    categorySlug: "seeds",
    nameEn: "Certified Soybean Seed",
    nameHi: "प्रमाणित सोयाबीन बीज",
    variety: "JS-2034 • Treated Pack",
    sellerName: "KrishiBeej Agro Pvt Ltd",
    sellerType: "VERIFIED_BUSINESS",
    location: "Indore, Madhya Pradesh",
    priceInr: 1950,
    unit: "20 kg bag",
    season: "Kharif",
    tags: ["Verified Seller", "Approved Category"],
    rating: 4.8,
    ratingsCount: 53,
    description: "Category-approved seed pack with germination lot certificate provided on seller enquiry.",
    accentHex: "#D6E3CA",
  },
  {
    id: "m-6",
    categorySlug: "organic-inputs",
    nameEn: "Vermicompost Soil Conditioner",
    nameHi: "वर्मीकम्पोस्ट खाद",
    variety: "Sieved 40 kg HDPE Bag",
    sellerName: "Dharti Bio-Inputs",
    sellerType: "VERIFIED_BUSINESS",
    location: "Ludhiana, Punjab",
    priceInr: 360,
    unit: "40 kg bag",
    season: "Seasonal",
    tags: ["Organic Input", "Verified Seller"],
    rating: 4.7,
    ratingsCount: 77,
    description: "Lab-tested compost for soil-organic-matter improvement. Check local crop guidelines before application.",
    accentHex: "#C9DEC6",
  },
];

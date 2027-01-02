"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Flag,
  MapPin,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import { UI_COPY } from "@/lib/i18n";
import type { MarketplacePreviewItem, ProductCategory } from "@/lib/types";

type SortOption = "featured" | "price_asc" | "price_desc" | "rating_desc";
type ReportReason = "SCAM" | "MISLEADING_CLAIM" | "PROHIBITED_ITEM" | "WRONG_PRICE" | "OTHER";

function extractState(location: string): string {
  const parts = location.split(",").map((p) => p.trim());
  return parts.length > 1 ? parts[parts.length - 1] : location.trim();
}

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const { locale, session } = useApp();
  const isHi = locale === "hi";
  const isLoggedIn = session.authenticated;
  const copy = UI_COPY[locale];

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [listings, setListings] = useState<MarketplacePreviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [season, setSeason] = useState<string>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [myEnquiries, setMyEnquiries] = useState<{ id: string; listingName: string; sellerName: string; qty: string; message: string; sentAt: string }[]>([]);
  const [showEnquiriesDrawer, setShowEnquiriesDrawer] = useState(false);

  const [enquiryItem, setEnquiryItem] = useState<MarketplacePreviewItem | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [buyerQty, setBuyerQty] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);

  const [reportItem, setReportItem] = useState<MarketplacePreviewItem | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("SCAM");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const [showPostModal, setShowPostModal] = useState(false);
  const [postNotice, setPostNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [newListing, setNewListing] = useState({
    categorySlug: "grains",
    nameEn: "",
    sellerName: "",
    location: "",
    priceInr: "2500",
    unit: "quintal",
    season: "Rabi" as "Rabi" | "Kharif" | "Seasonal",
    description: "",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/phase5", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          if (active) setErrorMsg(isHi ? "अभी लिस्टिंग लोड नहीं हो सकी।" : "Unable to load marketplace listings right now. Please try again.");
          return;
        }
        const data = (await r.json()) as MarketplacePreviewItem[];
        if (active) setListings(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setErrorMsg(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please reconnect and refresh.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isHi]);

  useEffect(() => {
    let active = true;
    fetch(`/api/cms?locale=${locale}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setCategories(data.categories ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    if (!enquiryItem && !showPostModal && !reportItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEnquiryItem(null);
        setShowPostModal(false);
        setReportItem(null);
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enquiryItem, showPostModal, reportItem]);

  const flashNotice = (msg: string) => {
    setPostNotice(msg);
    setTimeout(() => setPostNotice(null), 3500);
  };

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((item) => {
      const s = extractState(item.location);
      if (s) set.add(s);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [listings]);

  const filtered = useMemo(() => {
    const minP = minPrice.trim() ? Number(minPrice) : null;
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;
    const list = listings.filter((item) => {
      if (selectedCategory !== "all" && item.categorySlug !== selectedCategory) return false;
      if (season !== "all" && item.season !== season) return false;
      if (selectedState !== "all" && extractState(item.location) !== selectedState) return false;
      if (verifiedOnly && item.sellerType !== "VERIFIED_BUSINESS") return false;
      if (minP !== null && Number.isFinite(minP) && item.priceInr < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && item.priceInr > maxP) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.nameEn.toLowerCase().includes(q) ||
          item.nameHi.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.sellerName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === "price_asc") return [...list].sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.priceInr - a.priceInr);
    if (sortBy === "rating_desc") return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [listings, selectedCategory, selectedState, season, minPrice, maxPrice, verifiedOnly, search, sortBy]);

  const clearAllFilters = () => {
    setSelectedCategory("all");
    setSelectedState("all");
    setSeason("all");
    setMinPrice("");
    setMaxPrice("");
    setVerifiedOnly(false);
    setSortBy("featured");
    setSearch("");
  };

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedState !== "all" ||
    minPrice.trim() !== "" ||
    maxPrice.trim() !== "" ||
    season !== "all" ||
    verifiedOnly ||
    Boolean(search.trim());

  const handleShare = async (item: MarketplacePreviewItem) => {
    const title = isHi ? item.nameHi : item.nameEn;
    const text = `${title} — ₹${item.priceInr.toLocaleString("en-IN")}/${item.unit} (${item.location}) on LetsAgri`;
    const url = `${window.location.origin}/marketplace/${item.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      flashNotice(isHi ? "लिस्टिंग लिंक कॉपी हो गया!" : "Listing link copied to share on WhatsApp or SMS.");
    } catch {
      // User dismissed share sheet
    }
  };

  const submitNewListing = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    try {
      const res = await fetch("/api/phase5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_LISTING",
          payload: { ...newListing, priceInr: Number(newListing.priceInr) },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setModalError(
          res.status === 401
            ? isHi ? "लिस्टिंग डालने के लिए कृपया लॉगिन करें।" : "Please sign in before publishing a listing."
            : res.status === 403
              ? isHi ? "इस श्रेणी के लिए सत्यापित व्यवसाय अनुमोदन आवश्यक है।" : "Verified business approval is required for this category."
              : err?.message ?? (isHi ? "लिस्टिंग सबमिट नहीं हो सकी।" : "Unable to submit listing. Please check your details and try again.")
        );
        return;
      }
      setShowPostModal(false);
      flashNotice(
        isHi
          ? "आपकी लिस्टिंग समीक्षा के लिए भेज दी गई है।"
          : "Listing submitted for review and will appear publicly once approved."
      );
      setNewListing({ ...newListing, nameEn: "", description: "" });
    } catch {
      setModalError(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please retry.");
    }
  };

  const submitDirectEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!enquiryItem) return;
    setModalError(null);
    const qtyNum = Number(buyerQty);
    try {
      const res = await fetch("/api/phase5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SEND_ENQUIRY",
          payload: {
            listingId: enquiryItem.id,
            listingName: enquiryItem.nameEn,
            sellerName: enquiryItem.sellerName,
            location: enquiryItem.location,
            buyerName,
            buyerContact,
            ...(buyerQty.trim() && qtyNum > 0 ? { quantityRequested: qtyNum } : {}),
            message: buyerNote,
          },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setModalError(
          res.status === 401
            ? isHi ? "सीधी पूछताछ भेजने के लिए लॉगिन करें।" : "Please sign in to send a direct seller enquiry."
            : err?.message ?? (isHi ? "पूछताछ नहीं भेजी जा सकी।" : "Unable to send enquiry. Please check the fields and try again.")
        );
        return;
      }
      setMyEnquiries((prev) => [
        {
          id: `${enquiryItem.id}-${Date.now()}`,
          listingName: isHi ? enquiryItem.nameHi : enquiryItem.nameEn,
          sellerName: enquiryItem.sellerName,
          qty: buyerQty.trim() || "—",
          message: buyerNote.trim(),
          sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
        ...prev,
      ]);
      setEnquirySent(true);
    } catch {
      setModalError(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please retry.");
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportItem) return;
    setModalError(null);
    try {
      const res = await fetch("/api/phase5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REPORT_LISTING",
          payload: {
            listingId: reportItem.id,
            reason: reportReason,
            details: reportDetails.trim() || undefined,
          },
        }),
      });
      if (!res.ok) {
        setModalError(
          res.status === 401
            ? isHi ? "रिपोर्ट करने के लिए कृपया लॉगिन करें।" : "Please sign in to report a listing."
            : isHi ? "रिपोर्ट सबमिट नहीं हो सकी।" : "Unable to submit report right now."
        );
        return;
      }
      setReportSent(true);
    } catch {
      setModalError(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please retry.");
    }
  };

  const filterPanel = (
    <div className="space-y-5 text-sm">
      <div className="space-y-1.5">
        <label htmlFor="market-sort" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {isHi ? "क्रमबद्ध करें" : "Sort by"}
        </label>
        <select
          id="market-sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="min-h-[40px] w-full rounded-xl border border-border bg-canvas px-3 text-xs font-medium text-ink"
        >
          <option value="featured">{isHi ? "प्रमुख (डिफ़ॉल्ट)" : "Featured"}</option>
          <option value="price_asc">{isHi ? "भाव: कम से ज़्यादा" : "Price: Low to High"}</option>
          <option value="price_desc">{isHi ? "भाव: ज़्यादा से कम" : "Price: High to Low"}</option>
          <option value="rating_desc">{isHi ? "उच्चतम रेटिंग" : "Highest Rated"}</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="market-state" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {isHi ? "राज्य" : "State"}
        </label>
        <select
          id="market-state"
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="min-h-[40px] w-full rounded-xl border border-border bg-canvas px-3 text-xs font-medium text-ink"
        >
          <option value="all">{isHi ? "सभी राज्य" : "All States"}</option>
          {availableStates.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {isHi ? "मौसम / सीज़न" : "Season"}
        </p>
        {["all", "Kharif", "Rabi", "Seasonal"].map((s) => (
          <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="season"
              checked={season === s}
              onChange={() => setSeason(s)}
              className="accent-brand-forest"
            />
            <span>{s === "all" ? (isHi ? "सभी सीज़न" : "All Seasons") : s}</span>
          </label>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {isHi ? "मूल्य सीमा (₹)" : "Price Range (₹)"}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            inputMode="numeric"
            aria-label={isHi ? "न्यूनतम मूल्य" : "Minimum price"}
            placeholder={isHi ? "न्यूनतम" : "Min"}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="min-h-[38px] w-full rounded-xl border border-border bg-canvas px-2.5 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            inputMode="numeric"
            aria-label={isHi ? "अधिकतम मूल्य" : "Maximum price"}
            placeholder={isHi ? "अधिकतम" : "Max"}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="min-h-[38px] w-full rounded-xl border border-border bg-canvas px-2.5 text-xs tabular-nums"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-border bg-canvas px-3 py-2.5 text-xs font-medium">
        <span>{isHi ? "केवल सत्यापित विक्रेता" : "Verified Sellers Only"}</span>
        <input
          type="checkbox"
          checked={verifiedOnly}
          onChange={(e) => setVerifiedOnly(e.target.checked)}
          className="h-4 w-4 accent-brand-forest"
        />
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="min-h-[38px] w-full rounded-full border border-border text-xs font-semibold text-ink hover:bg-canvas"
        >
          {isHi ? "सभी फ़िल्टर हटाएं" : "Clear all filters"}
        </button>
      )}

      <p className="rounded-2xl bg-canvas p-3 text-[11px] text-ink-muted">
        {isHi
          ? "ये विक्रेता द्वारा सुझाए गए अनुमानित भाव हैं। गुणवत्ता, नमी और डिलीवरी की शर्तें सीधे तय करें।"
          : "Seller-quoted indicative prices — confirm grade, moisture, and pickup terms directly. Regulated categories require verified business approval."}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 rounded-3xl border border-brand-sage/40 bg-brand-sage-soft px-5 py-3 text-xs font-medium text-brand-deep sm:text-sm">
          {copy.marketplaceBanner}
        </div>

        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              aria-label={isHi ? "उत्पाद या स्थान खोजें" : "Search produce, seeds, or location"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isHi ? "फ़सल, उत्पाद या शहर खोजें..." : "Search produce, seeds, or location..."}
              className="min-h-[46px] w-full rounded-full border border-border bg-surface pl-11 pr-4 text-sm outline-none focus:border-brand-forest"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-brand-forest" aria-hidden="true" />
              {isHi ? "फ़िल्टर व क्रम" : "Filters & Sort"}
            </button>
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-sage-soft px-4 text-sm font-medium text-brand-deep">
              <MapPin className="h-4 w-4 text-brand-forest" aria-hidden="true" />
              <span>{isHi ? "अखिल भारत • INR (₹)" : "India-wide • INR (₹)"}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowEnquiriesDrawer((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink hover:border-brand-forest"
            >
              <span>{isHi ? "मेरी पूछताछ" : "My Enquiries"}</span>
              {myEnquiries.length > 0 && (
                <span className="rounded-full bg-brand-sage-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-brand-forest">
                  {myEnquiries.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setShowPostModal(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-forest px-5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> {isHi ? "लिस्टिंग डालें" : "Post Listing"}
            </button>
          </div>
        </div>

        {mobileFiltersOpen && (
          <div className="mb-5 rounded-3xl border border-border bg-surface p-5 lg:hidden">
            {filterPanel}
          </div>
        )}

        {showEnquiriesDrawer && (
          <div className="mb-5 rounded-3xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">
                {isHi ? "मेरी भेजी गई पूछताछ (इस सत्र में)" : "My Sent Enquiries (This Session)"}
              </h2>
              <button type="button" onClick={() => setShowEnquiriesDrawer(false)} className="rounded-full p-1 text-ink-muted hover:bg-canvas" aria-label="Close enquiries">
                <X className="h-4 w-4" />
              </button>
            </div>
            {myEnquiries.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {isHi
                  ? "अभी तक कोई पूछताछ नहीं भेजी गई है। किसी भी लिस्टिंग पर 'पूछताछ भेजें' दबाएं।"
                  : "No enquiries sent in this session yet. Click 'Send Enquiry' on any listing to contact the seller directly."}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {myEnquiries.map((eq) => (
                  <div key={eq.id} className="rounded-2xl border border-border bg-canvas/60 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-ink">{eq.listingName}</strong>
                      <span className="text-[11px] text-ink-muted">{eq.sentAt}</span>
                    </div>
                    <p className="mt-0.5 text-ink-muted">{eq.sellerName} • Qty: {eq.qty}</p>
                    <p className="mt-1 line-clamp-2 text-ink">{eq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}

        {postNotice && (
          <div className="mb-4 rounded-2xl border border-status-healthy/30 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
            {postNotice}
          </div>
        )}

        {/* Category Pills driven by Admin CMS */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "bg-brand-sage text-white"
                : "border border-border bg-surface text-ink-muted hover:border-brand-sage"
            }`}
          >
            {isHi ? "सभी उत्पाद" : "All Products"}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition ${
                selectedCategory === cat.slug
                  ? "bg-brand-sage text-white"
                  : "border border-border bg-surface text-ink-muted hover:border-brand-sage"
              }`}
            >
              {isHi ? cat.nameHi : cat.nameEn}
            </button>
          ))}
        </div>

        {/* Result count + removable active filter chips */}
        {!loading && (
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="font-semibold text-ink tabular-nums">
              {isHi ? `${filtered.length} लिस्टिंग उपलब्ध` : `${filtered.length} listing${filtered.length === 1 ? "" : "s"} found`}
            </span>
            {selectedState !== "all" && (
              <button type="button" onClick={() => setSelectedState("all")} className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-0.5 text-ink">
                {selectedState} <X className="h-3 w-3" />
              </button>
            )}
            {season !== "all" && (
              <button type="button" onClick={() => setSeason("all")} className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-0.5 text-ink">
                {season} <X className="h-3 w-3" />
              </button>
            )}
            {verifiedOnly && (
              <button type="button" onClick={() => setVerifiedOnly(false)} className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2.5 py-0.5 font-medium text-brand-forest">
                {isHi ? "सत्यापित" : "Verified"} <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="hidden h-fit rounded-3xl border border-border bg-surface p-5 lg:col-span-3 lg:block">
            <h2 className="mb-4 text-sm font-bold text-ink">{isHi ? "फ़िल्टर व क्रम" : "Filter & Sort"}</h2>
            {filterPanel}
          </aside>

          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 lg:col-span-9">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="h-72 animate-pulse rounded-[20px] bg-border/50" />
              ))
            ) : filtered.length === 0 ? (
              <div className="col-span-full space-y-3 rounded-3xl border border-border bg-surface p-10 text-center text-sm text-ink-muted">
                <p>
                  {isHi
                    ? "आपकी खोज या फ़िल्टर के अनुसार कोई लिस्टिंग नहीं मिली।"
                    : "No listings match your current search or filters."}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex min-h-[38px] items-center rounded-full border border-border px-4 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  {isHi ? "सभी फ़िल्टर हटाएं" : "Clear all filters"}
                </button>
              </div>
            ) : (
              filtered.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[20px] border border-border bg-surface p-4 transition hover:shadow-md"
                >
                  <Link
                    href={`/marketplace/${item.id}`}
                    className="mb-4 flex h-36 items-center justify-center rounded-2xl text-center transition hover:opacity-95"
                    style={{ backgroundColor: item.accentHex }}
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep/70">
                        {item.season}
                      </p>
                      <p className="mt-1 text-lg font-bold text-brand-deep">
                        {isHi ? item.nameHi : item.nameEn}
                      </p>
                      <p className="text-xs text-brand-deep/80">{item.variety}</p>
                    </div>
                  </Link>

                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/marketplace/${item.id}`} className="font-semibold text-ink hover:text-brand-forest hover:underline">
                      <h3>{isHi ? item.nameHi : item.nameEn}</h3>
                    </Link>
                    <span className="tabular-nums whitespace-nowrap text-base font-bold text-brand-forest">
                      ₹{item.priceInr.toLocaleString("en-IN")}
                      <span className="text-xs font-normal text-ink-muted">/{item.unit}</span>
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-ink-muted">{item.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                      {item.rating} ({item.ratingsCount})
                    </span>
                    {item.sellerType === "VERIFIED_BUSINESS" && (
                      <span
                        title={
                          isHi
                            ? "व्यवसाय पंजीकरण दस्तावेज़ लेट्सएग्री द्वारा जांचे गए हैं।"
                            : "Business registration and category documents reviewed by LetsAgri — does not guarantee yield or pricing."
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2 py-0.5 font-semibold text-brand-forest"
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" /> {isHi ? "सत्यापित" : "Verified"}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleShare(item)}
                      aria-label={isHi ? `${item.nameHi} साझा करें` : `Share ${item.nameEn}`}
                      className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-ink-muted hover:bg-canvas hover:text-ink"
                    >
                      <Share2 className="h-3 w-3" aria-hidden="true" /> {isHi ? "शेयर" : "Share"}
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <span className="truncate">{item.sellerName} • {item.location}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReportItem(item);
                        setReportSent(false);
                        setReportDetails("");
                        setModalError(null);
                      }}
                      aria-label={isHi ? `${item.nameHi} की रिपोर्ट करें` : `Report ${item.nameEn}`}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] text-status-alert hover:underline"
                    >
                      <Flag className="h-3 w-3" aria-hidden="true" /> {isHi ? "रिपोर्ट" : "Report"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEnquiryItem(item);
                      setEnquirySent(false);
                      setModalError(null);
                      setBuyerQty("");
                      setBuyerNote("");
                    }}
                    className="mt-auto w-full pt-3"
                  >
                    <span className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full bg-brand-forest px-4 text-xs font-semibold text-white transition hover:brightness-110">
                      {copy.sendEnquiry}
                    </span>
                  </button>
                </article>
              ))
            )}
          </section>
        </div>
      </main>

      {/* Direct Enquiry Modal */}
      {enquiryItem && (
        <div role="dialog" aria-modal="true" aria-label={isHi ? "विक्रेता से सीधी पूछताछ" : "Direct Seller Enquiry"} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{isHi ? "विक्रेता से सीधी पूछताछ" : "Direct Seller Enquiry"}</h2>
              <button type="button" onClick={() => setEnquiryItem(null)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>

            {!isLoggedIn ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm text-ink-muted">
                  {isHi
                    ? <>सीधी पूछताछ भेजने के लिए कृपया लॉगिन करें: <strong>{enquiryItem.sellerName}</strong></>
                    : <>Please sign in to send a direct enquiry to <strong>{enquiryItem.sellerName}</strong>.</>}
                </p>
                <Link
                  href="/login?next=/marketplace"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
                >
                  {isHi ? "आगे बढ़ने हेतु लॉगिन करें" : "Sign In to Continue"}
                </Link>
              </div>
            ) : enquirySent ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-status-healthy" />
                <p className="font-semibold">{isHi ? "पूछताछ भेज दी गई" : "Enquiry Sent"}</p>
                <p className="text-xs text-ink-muted">
                  {isHi
                    ? "आपकी पूछताछ दर्ज हो गई है। खरीदार व विक्रेता सीधे शर्तें तय करते हैं।"
                    : "Your enquiry has been recorded. At launch, buyers and sellers coordinate terms directly."}
                </p>
                <button
                  type="button"
                  onClick={() => setEnquiryItem(null)}
                  className="min-h-[42px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
                >
                  {isHi ? "ठीक है" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={submitDirectEnquiry} className="space-y-3 text-sm">
                <p className="rounded-xl bg-brand-sage-soft p-3 text-xs text-brand-deep">
                  <strong>{isHi ? enquiryItem.nameHi : enquiryItem.nameEn}</strong> — {enquiryItem.sellerName} (₹
                  {enquiryItem.priceInr.toLocaleString("en-IN")}/{enquiryItem.unit})
                </p>
                <p className="rounded-xl border border-status-warn/30 bg-amber-50 p-2.5 text-[11px] text-amber-950">
                  {isHi
                    ? "सुरक्षा सूचना: विक्रेता और उपज की जांच किए बिना अग्रिम भुगतान न करें।"
                    : "Safety tip: Never transfer advance money before verifying the seller and produce quality."}
                </p>
                {modalError && (
                  <p role="alert" className="rounded-xl border border-status-alert/30 bg-red-50 px-3 py-2 text-xs text-red-900">
                    {modalError}
                  </p>
                )}
                <input required aria-label={isHi ? "आपका नाम" : "Your Name"} placeholder={isHi ? "आपका नाम" : "Your Name"} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                <div className="grid grid-cols-2 gap-2">
                  <input required aria-label={isHi ? "फ़ोन या ईमेल" : "Phone or Email"} placeholder={isHi ? "फ़ोन या ईमेल" : "Phone or Email"} value={buyerContact} onChange={(e) => setBuyerContact(e.target.value)} className="min-h-[44px] rounded-xl border border-border px-3" />
                  <input type="number" min="0.1" step="0.1" aria-label={isHi ? "आवश्यक मात्रा" : "Quantity Needed"} placeholder={`${isHi ? "मात्रा" : "Qty"} (${enquiryItem.unit})`} value={buyerQty} onChange={(e) => setBuyerQty(e.target.value)} className="min-h-[44px] rounded-xl border border-border px-3" />
                </div>
                <textarea required aria-label={isHi ? "संदेश" : "Enquiry message"} minLength={5} rows={3} placeholder={isHi ? "पिकअप तारीख या प्रश्न लिखें..." : "Preferred pickup date, grade requirements, or question..."} value={buyerNote} onChange={(e) => setBuyerNote(e.target.value)} className="w-full rounded-xl border border-border p-3" />
                <button type="submit" className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white">
                  {isHi ? "सीधी पूछताछ भेजें" : "Submit Direct Enquiry"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportItem && (
        <div role="dialog" aria-modal="true" aria-label={isHi ? "लिस्टिंग रिपोर्ट करें" : "Report Listing"} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{isHi ? "लिस्टिंग रिपोर्ट करें" : "Report Listing"}</h2>
              <button type="button" onClick={() => setReportItem(null)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            {!isLoggedIn ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm text-ink-muted">
                  {isHi
                    ? "संदिग्ध लिस्टिंग की रिपोर्ट करने के लिए कृपया लॉगिन करें।"
                    : "Please sign in to report a suspicious or misleading listing."}
                </p>
                <Link href="/login?next=/marketplace" className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "लॉगिन करें" : "Sign In"}
                </Link>
              </div>
            ) : reportSent ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-status-healthy" />
                <p className="font-semibold">{isHi ? "रिपोर्ट प्राप्त हुई" : "Report Submitted"}</p>
                <p className="text-xs text-ink-muted">
                  {isHi ? "हमारी मॉडरेशन टीम इसकी समीक्षा करेगी।" : "Our moderation team will review this listing shortly."}
                </p>
                <button type="button" onClick={() => setReportItem(null)} className="min-h-[42px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "ठीक है" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={submitReport} className="space-y-3 text-sm">
                <p className="text-xs text-ink-muted">
                  <strong>{isHi ? reportItem.nameHi : reportItem.nameEn}</strong> — {reportItem.sellerName}
                </p>
                {modalError && (
                  <p role="alert" className="rounded-xl border border-status-alert/30 bg-red-50 px-3 py-2 text-xs text-red-900">
                    {modalError}
                  </p>
                )}
                <select aria-label={isHi ? "कारण" : "Report reason"} value={reportReason} onChange={(e) => setReportReason(e.target.value as ReportReason)} className="min-h-[42px] w-full rounded-xl border border-border px-3">
                  <option value="SCAM">{isHi ? "धोखाधड़ी / संदिग्ध" : "Scam / Fraud"}</option>
                  <option value="MISLEADING_CLAIM">{isHi ? "भ्रामक जानकारी" : "Misleading Claim"}</option>
                  <option value="PROHIBITED_ITEM">{isHi ? "प्रतिबंधित उत्पाद" : "Prohibited Item"}</option>
                  <option value="WRONG_PRICE">{isHi ? "गलत भाव" : "Incorrect Price"}</option>
                  <option value="OTHER">{isHi ? "अन्य" : "Other"}</option>
                </select>
                <textarea rows={3} aria-label={isHi ? "विवरण" : "Details"} placeholder={isHi ? "अतिरिक्त जानकारी (वैकल्पिक)" : "Additional details (optional)"} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} className="w-full rounded-xl border border-border p-3" />
                <button type="submit" className="min-h-[44px] w-full rounded-full bg-status-alert font-semibold text-white">
                  {isHi ? "रिपोर्ट भेजें" : "Submit Report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Post Listing Modal */}
      {showPostModal && (
        <div role="dialog" aria-modal="true" aria-label={isHi ? "नई लिस्टिंग प्रकाशित करें" : "Publish Marketplace Listing"} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{isHi ? "नई लिस्टिंग प्रकाशित करें" : "Publish Marketplace Listing"}</h2>
              <button type="button" onClick={() => setShowPostModal(false)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            {!isLoggedIn ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm text-ink-muted">
                  {isHi
                    ? "बाज़ार में लिस्टिंग डालने के लिए कृपया लॉगिन करें। बीज व इनपुट के लिए सत्यापित व्यवसाय अनुमोदन आवश्यक है।"
                    : "Please sign in to publish a marketplace listing. Verified business approval is required for regulated seed and input categories."}
                </p>
                <Link href="/login?next=/marketplace" className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "लॉगिन करें" : "Sign In to Post"}
                </Link>
              </div>
            ) : (
              <form onSubmit={submitNewListing} className="space-y-3 text-sm">
                <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  {isHi
                    ? "नई लिस्टिंग सार्वजनिक होने से पहले समीक्षा के लिए भेजी जाती है।"
                    : "New listings enter review before appearing publicly. Restricted categories (seeds/inputs) require verified business approval."}
                </p>
                {modalError && (
                  <p role="alert" className="rounded-xl border border-status-alert/30 bg-red-50 px-3 py-2 text-xs text-red-900">
                    {modalError}
                  </p>
                )}
                <select aria-label={isHi ? "श्रेणी" : "Category"} value={newListing.categorySlug} onChange={(e) => setNewListing({ ...newListing, categorySlug: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3">
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{isHi ? c.nameHi : c.nameEn}</option>)}
                </select>
                <input required minLength={3} aria-label={isHi ? "फ़सल / उत्पाद का नाम" : "Crop or Product Title"} placeholder={isHi ? "फ़सल / उत्पाद का नाम" : "Crop / Product Title"} value={newListing.nameEn} onChange={(e) => setNewListing({ ...newListing, nameEn: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                <div className="grid grid-cols-2 gap-2">
                  <input required aria-label={isHi ? "विक्रेता / फार्म का नाम" : "Seller or Farm Name"} placeholder={isHi ? "विक्रेता / फार्म का नाम" : "Seller / Farm Name"} value={newListing.sellerName} onChange={(e) => setNewListing({ ...newListing, sellerName: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <input required aria-label={isHi ? "ज़िला, राज्य" : "District and State"} placeholder={isHi ? "ज़िला, राज्य" : "District, State"} value={newListing.location} onChange={(e) => setNewListing({ ...newListing, location: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input required type="number" min="1" aria-label={isHi ? "भाव ₹" : "Price in INR"} placeholder={isHi ? "भाव ₹" : "Price ₹"} value={newListing.priceInr} onChange={(e) => setNewListing({ ...newListing, priceInr: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <input required aria-label={isHi ? "इकाई" : "Unit"} placeholder={isHi ? "इकाई" : "Unit"} value={newListing.unit} onChange={(e) => setNewListing({ ...newListing, unit: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <select aria-label={isHi ? "सीज़न" : "Season"} value={newListing.season} onChange={(e) => setNewListing({ ...newListing, season: e.target.value as "Rabi" | "Kharif" | "Seasonal" })} className="min-h-[42px] w-full rounded-xl border border-border px-2">
                    <option value="Rabi">Rabi</option>
                    <option value="Kharif">Kharif</option>
                    <option value="Seasonal">Seasonal</option>
                  </select>
                </div>
                <textarea required minLength={10} rows={3} aria-label={isHi ? "विवरण" : "Listing description"} placeholder={isHi ? "गुणवत्ता, ग्रेड और उपलब्धता का विवरण..." : "Quality, grade, availability details..."} value={newListing.description} onChange={(e) => setNewListing({ ...newListing, description: e.target.value })} className="w-full rounded-xl border border-border p-3" />
                <button type="submit" className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white">
                  {isHi ? "समीक्षा हेतु भेजें" : "Submit for Review"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-soft" />}>
      <MarketplaceContent />
    </Suspense>
  );
}

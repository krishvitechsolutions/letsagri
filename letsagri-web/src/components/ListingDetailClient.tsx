"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Flag,
  MapPin,
  Share2,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import { UI_COPY } from "@/lib/i18n";
import type { MarketplacePreviewItem } from "@/lib/types";

type ReportReason = "SCAM" | "MISLEADING_CLAIM" | "PROHIBITED_ITEM" | "WRONG_PRICE" | "OTHER";

export function ListingDetailClient({
  listing,
  related,
}: {
  listing: MarketplacePreviewItem;
  related: MarketplacePreviewItem[];
}) {
  const { locale, session } = useApp();
  const isHi = locale === "hi";
  const isLoggedIn = session.authenticated;
  const copy = UI_COPY[locale];

  const [notice, setNotice] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [buyerQty, setBuyerQty] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("SCAM");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    if (!showEnquiry && !showReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowEnquiry(false);
        setShowReport(false);
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showEnquiry, showReport]);

  const title = isHi ? listing.nameHi : listing.nameEn;

  const handleShare = async () => {
    const url = window.location.href;
    const text = `${title} — ₹${listing.priceInr.toLocaleString("en-IN")}/${listing.unit} (${listing.location}) on LetsAgri`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNotice(isHi ? "लिंक कॉपी हो गया! WhatsApp पर साझा करें।" : "Permalink copied — ready to share on WhatsApp or SMS.");
      setTimeout(() => setNotice(null), 3500);
    } catch {
      // User dismissed share sheet
    }
  };

  const submitEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const qtyNum = Number(buyerQty);
    try {
      const res = await fetch("/api/phase5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SEND_ENQUIRY",
          payload: {
            listingId: listing.id,
            listingName: listing.nameEn,
            sellerName: listing.sellerName,
            location: listing.location,
            buyerName,
            buyerContact,
            ...(buyerQty.trim() && qtyNum > 0 ? { quantityRequested: qtyNum } : {}),
            message: buyerNote,
          },
        }),
      });
      if (!res.ok) {
        setModalError(
          res.status === 401
            ? isHi ? "सीधी पूछताछ भेजने के लिए लॉगिन करें।" : "Please sign in to send a direct enquiry."
            : isHi ? "पूछताछ नहीं भेजी जा सकी।" : "Unable to send enquiry right now."
        );
        return;
      }
      setEnquirySent(true);
    } catch {
      setModalError(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please retry.");
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    try {
      const res = await fetch("/api/phase5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REPORT_LISTING",
          payload: {
            listingId: listing.id,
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

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link href="/marketplace" className="inline-flex items-center gap-1 font-medium text-brand-forest hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? "बाज़ार" : "Market"}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="capitalize">{listing.categorySlug.replace(/-/g, " ")}</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="truncate font-medium text-ink">{title}</span>
        </nav>

        <div className="mb-5 rounded-3xl border border-brand-sage/40 bg-brand-sage-soft px-5 py-3 text-xs font-medium text-brand-deep sm:text-sm">
          {copy.marketplaceBanner}
        </div>

        {notice && (
          <div className="mb-5 rounded-2xl border border-status-healthy/30 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
            {notice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Visual / Overview */}
          <div className="lg:col-span-5">
            <div
              className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-3xl border border-border p-8 text-center shadow-sm"
              style={{ backgroundColor: listing.accentHex }}
            >
              <span className="rounded-full bg-white/75 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-deep">
                {listing.season}
              </span>
              <p className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-brand-deep">
                {title}
              </p>
              <p className="mt-1 text-sm text-brand-deep/80">{listing.variety}</p>
            </div>
          </div>

          {/* Details & Actions */}
          <div className="space-y-5 rounded-3xl border border-border bg-surface p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-ink sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                  <MapPin className="h-4 w-4 text-brand-forest" aria-hidden="true" />
                  {listing.location}
                </p>
              </div>
              <div className="text-right">
                <p className="tabular-nums text-2xl font-bold text-brand-forest sm:text-3xl">
                  ₹{listing.priceInr.toLocaleString("en-IN")}
                  <span className="text-sm font-normal text-ink-muted">/{listing.unit}</span>
                </p>
                <p className="text-[11px] text-ink-muted">
                  {isHi ? "अनुमानित भाव — सीधे पुष्टि करें" : "Indicative seller quote"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {listing.rating} ({listing.ratingsCount})
              </span>
              {listing.sellerType === "VERIFIED_BUSINESS" ? (
                <span
                  title={
                    isHi
                      ? "व्यवसाय पंजीकरण दस्तावेज़ लेट्सएग्री द्वारा जांचे गए हैं।"
                      : "Business registration and category documents reviewed by LetsAgri — does not guarantee yield or pricing."
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2.5 py-1 font-semibold text-brand-forest"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {isHi ? "सत्यापित व्यवसाय" : "Verified Business"}
                </span>
              ) : (
                <span className="rounded-full bg-canvas px-2.5 py-1 font-medium text-ink-muted">
                  {isHi ? "सीधे किसान विक्रेता" : "Direct Farmer Seller"}
                </span>
              )}
              {listing.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-border px-2.5 py-1 text-ink-muted">
                  {tag}
                </span>
              ))}
            </div>

            <p className="text-sm leading-relaxed text-ink/90">{listing.description}</p>

            {/* Key Specifications Grid */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-canvas p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-ink-muted">{isHi ? "विक्रेता" : "Seller"}</p>
                <p className="mt-0.5 font-semibold text-ink">{listing.sellerName}</p>
              </div>
              <div>
                <p className="text-ink-muted">{isHi ? "श्रेणी" : "Category"}</p>
                <p className="mt-0.5 font-semibold capitalize text-ink">{listing.categorySlug.replace(/-/g, " ")}</p>
              </div>
              <div>
                <p className="text-ink-muted">{isHi ? "मौसम / सीज़न" : "Season"}</p>
                <p className="mt-0.5 font-semibold text-ink">{listing.season}</p>
              </div>
              <div>
                <p className="text-ink-muted">{isHi ? "किस्म / विवरण" : "Variety / Spec"}</p>
                <p className="mt-0.5 font-semibold text-ink">{listing.variety}</p>
              </div>
              <div>
                <p className="text-ink-muted">{isHi ? "इकाई" : "Unit"}</p>
                <p className="mt-0.5 font-semibold text-ink">{listing.unit}</p>
              </div>
              <div>
                <p className="text-ink-muted">{isHi ? "संपर्क गोपनीयता" : "Contact Privacy"}</p>
                <p className="mt-0.5 font-semibold text-ink">{isHi ? "पूछताछ पर साझा" : "Shared via enquiry"}</p>
              </div>
            </div>

            <p className="rounded-2xl border border-status-warn/30 bg-amber-50 p-3 text-xs text-amber-950">
              {isHi
                ? "सुरक्षा सूचना: विक्रेता और उपज की प्रत्यक्ष जांच किए बिना कभी अग्रिम भुगतान न करें।"
                : "Safety reminder: Never transfer advance money before verifying the seller and produce quality."}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setEnquirySent(false);
                  setBuyerQty("");
                  setShowEnquiry(true);
                }}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:brightness-110"
              >
                {copy.sendEnquiry}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-ink hover:bg-canvas"
              >
                <Share2 className="h-4 w-4 text-brand-forest" aria-hidden="true" />
                {isHi ? "शेयर करें" : "Share"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setReportSent(false);
                  setShowReport(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-status-alert/30 px-4 text-xs font-semibold text-status-alert hover:bg-red-50"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? "रिपोर्ट करें" : "Report"}
              </button>
            </div>
          </div>
        </div>

        {/* Related Listings */}
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-xl font-bold text-ink">
              {isHi ? "मिलती-जुलती लिस्टिंग" : "Related Listings"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/marketplace/${item.id}`}
                  className="rounded-3xl border border-border bg-surface p-4 transition hover:border-brand-forest/40 hover:shadow-md"
                >
                  <div
                    className="mb-3 flex h-28 items-center justify-center rounded-2xl text-center"
                    style={{ backgroundColor: item.accentHex }}
                  >
                    <p className="font-bold text-brand-deep">{isHi ? item.nameHi : item.nameEn}</p>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-ink">{isHi ? item.nameHi : item.nameEn}</h3>
                    <span className="tabular-nums whitespace-nowrap text-sm font-bold text-brand-forest">
                      ₹{item.priceInr.toLocaleString("en-IN")}/{item.unit}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{item.sellerName} • {item.location}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Direct Enquiry Modal */}
      {showEnquiry && (
        <div role="dialog" aria-modal="true" aria-label={isHi ? "विक्रेता से सीधी पूछताछ" : "Direct Seller Enquiry"} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{isHi ? "विक्रेता से सीधी पूछताछ" : "Direct Seller Enquiry"}</h2>
              <button type="button" onClick={() => setShowEnquiry(false)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            {!isLoggedIn ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm text-ink-muted">
                  {isHi
                    ? <>सीधी पूछताछ भेजने के लिए कृपया लॉगिन करें: <strong>{listing.sellerName}</strong></>
                    : <>Please sign in to send a direct enquiry to <strong>{listing.sellerName}</strong>.</>}
                </p>
                <Link
                  href={`/login?next=${encodeURIComponent(`/marketplace/${listing.id}`)}`}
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
                  {isHi ? "खरीदार व विक्रेता सीधे शर्तें तय करते हैं।" : "Buyers and sellers coordinate terms directly."}
                </p>
                <button type="button" onClick={() => setShowEnquiry(false)} className="min-h-[42px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "ठीक है" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={submitEnquiry} className="space-y-3 text-sm">
                {modalError && (
                  <p role="alert" className="rounded-xl border border-status-alert/30 bg-red-50 px-3 py-2 text-xs text-red-900">
                    {modalError}
                  </p>
                )}
                <input required aria-label={isHi ? "आपका नाम" : "Your Name"} placeholder={isHi ? "आपका नाम" : "Your Name"} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                <div className="grid grid-cols-2 gap-2">
                  <input required aria-label={isHi ? "फ़ोन या ईमेल" : "Phone or Email"} placeholder={isHi ? "फ़ोन या ईमेल" : "Phone or Email"} value={buyerContact} onChange={(e) => setBuyerContact(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                  <input type="number" min="0.1" step="0.1" aria-label={isHi ? "आवश्यक मात्रा" : "Quantity Needed"} placeholder={`${isHi ? "मात्रा" : "Qty"} (${listing.unit})`} value={buyerQty} onChange={(e) => setBuyerQty(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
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

      {/* Report Modal */}
      {showReport && (
        <div role="dialog" aria-modal="true" aria-label={isHi ? "लिस्टिंग रिपोर्ट करें" : "Report Listing"} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{isHi ? "लिस्टिंग रिपोर्ट करें" : "Report Listing"}</h2>
              <button type="button" onClick={() => setShowReport(false)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            {!isLoggedIn ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm text-ink-muted">
                  {isHi ? "रिपोर्ट करने के लिए कृपया लॉगिन करें।" : "Please sign in to report a suspicious listing."}
                </p>
                <Link href={`/login?next=${encodeURIComponent(`/marketplace/${listing.id}`)}`} className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "लॉगिन करें" : "Sign In"}
                </Link>
              </div>
            ) : reportSent ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-status-healthy" />
                <p className="font-semibold">{isHi ? "रिपोर्ट प्राप्त हुई" : "Report Submitted"}</p>
                <button type="button" onClick={() => setShowReport(false)} className="min-h-[42px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  {isHi ? "ठीक है" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={submitReport} className="space-y-3 text-sm">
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

      <Footer />
    </div>
  );
}

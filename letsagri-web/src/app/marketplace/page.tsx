"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, MapPin, Plus, Search, ShieldCheck, Star, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import { MARKETPLACE_PREVIEW_ITEMS } from "@/lib/cms-store";
import { UI_COPY } from "@/lib/i18n";
import type { MarketplacePreviewItem, ProductCategory } from "@/lib/types";

export default function MarketplacePage() {
  const { locale } = useApp();
  const copy = UI_COPY[locale];
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [season, setSeason] = useState<string>("all");
  const [enquiryItem, setEnquiryItem] = useState<MarketplacePreviewItem | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postNotice, setPostNotice] = useState<string | null>(null);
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

  const submitNewListing = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/phase5", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_LISTING",
        payload: { ...newListing, priceInr: Number(newListing.priceInr) },
      }),
    });
    if (res.ok) {
      setShowPostModal(false);
      setPostNotice("Listing submitted for admin review (hidden from public search until APPROVED).");
      setNewListing({ ...newListing, nameEn: "", description: "" });
    }
  };

  // Pull configurable categories from CMS API (no hardcoded categories!)
  useEffect(() => {
    fetch(`/api/cms?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => setCategories(data.categories ?? []))
      .catch(() => {});
  }, [locale]);

  const filtered = useMemo(() => {
    return MARKETPLACE_PREVIEW_ITEMS.filter((item) => {
      if (selectedCategory !== "all" && item.categorySlug !== selectedCategory) return false;
      if (season !== "all" && item.season !== season) return false;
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
  }, [selectedCategory, search, season]);

  const submitDirectEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!enquiryItem) return;
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: buyerName,
        phoneOrEmail: buyerContact,
        state: enquiryItem.location,
        enquiryType: "BUYER",
        message: `Marketplace listing enquiry for ${enquiryItem.nameEn} (${enquiryItem.sellerName}): ${buyerNote}`,
      }),
    });
    if (res.ok) {
      setEnquirySent(true);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Top marketplace bar inspired by docs/market.jpg */}
        <div className="mb-4 rounded-3xl border border-brand-sage/40 bg-brand-sage-soft px-5 py-3 text-xs font-medium text-brand-deep sm:text-sm">
          {copy.marketplaceBanner}
        </div>

        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={locale === "hi" ? "फ़सल, उत्पाद या शहर खोजें..." : "Search produce, seeds, or location..."}
              className="min-h-[46px] w-full rounded-full border border-border bg-surface pl-11 pr-4 text-sm outline-none focus:border-brand-forest"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-sage-soft px-4 text-sm font-medium text-brand-deep">
              <MapPin className="h-4 w-4 text-brand-forest" />
              <span>India-wide • INR (₹)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPostModal(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-forest px-5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-4 w-4" /> Post Listing
            </button>
          </div>
        </div>

        {postNotice && (
          <div className="mb-4 rounded-2xl border border-status-healthy/30 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
            {postNotice}
          </div>
        )}

        {/* Category Pills driven by Admin CMS */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "bg-brand-sage text-white"
                : "border border-border bg-surface text-ink-muted hover:border-brand-sage"
            }`}
          >
            {locale === "hi" ? "सभी उत्पाद" : "All Products"}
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
              {locale === "hi" ? cat.nameHi : cat.nameEn}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left filter rail */}
          <aside className="h-fit space-y-5 rounded-3xl border border-border bg-surface p-5 lg:col-span-3">
            <h2 className="text-sm font-bold text-ink">Filter & Sort</h2>
            <div className="space-y-2 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Season</p>
              {["all", "Kharif", "Rabi", "Seasonal"].map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="season"
                    checked={season === s}
                    onChange={() => setSeason(s)}
                    className="accent-brand-forest"
                  />
                  <span>{s === "all" ? "All Seasons" : s}</span>
                </label>
              ))}
            </div>
            <p className="rounded-2xl bg-canvas p-3 text-[11px] text-ink-muted">
              No online payment or delivery promises. Categories marked approved require seller verification in Phase 5.
            </p>
          </aside>

          {/* Product grid */}
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 lg:col-span-9">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[20px] border border-border bg-surface p-4 transition hover:shadow-md"
              >
                <div
                  className="mb-4 flex h-36 items-center justify-center rounded-2xl text-center"
                  style={{ backgroundColor: item.accentHex }}
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep/70">
                      {item.season}
                    </p>
                    <p className="mt-1 text-lg font-bold text-brand-deep">
                      {locale === "hi" ? item.nameHi : item.nameEn}
                    </p>
                    <p className="text-xs text-brand-deep/80">{item.variety}</p>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-ink">
                    {locale === "hi" ? item.nameHi : item.nameEn}
                  </h3>
                  <span className="tabular-nums whitespace-nowrap text-base font-bold text-brand-forest">
                    ₹{item.priceInr.toLocaleString("en-IN")}
                    <span className="text-xs font-normal text-ink-muted">/{item.unit}</span>
                  </span>
                </div>

                <p className="mt-1 text-xs text-ink-muted">{item.description}</p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {item.rating} ({item.ratingsCount})
                  </span>
                  {item.sellerType === "VERIFIED_BUSINESS" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2 py-0.5 font-semibold text-brand-forest">
                      <ShieldCheck className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-ink-muted">
                  {item.sellerName} • {item.location}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setEnquiryItem(item);
                    setEnquirySent(false);
                    setBuyerNote("");
                  }}
                  className="mt-auto pt-3 w-full"
                >
                  <span className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full bg-brand-forest px-4 text-xs font-semibold text-white transition hover:brightness-110">
                    {copy.sendEnquiry}
                  </span>
                </button>
              </article>
            ))}
          </section>
        </div>
      </main>

      {/* Direct Enquiry Modal */}
      {enquiryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Direct Seller Enquiry</h2>
              <button type="button" onClick={() => setEnquiryItem(null)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>

            {enquirySent ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-status-healthy" />
                <p className="font-semibold">Enquiry Logged</p>
                <p className="text-xs text-ink-muted">
                  Saved to the Admin CMS enquiry inbox. At launch, buyers and sellers coordinate terms directly.
                </p>
                <button
                  type="button"
                  onClick={() => setEnquiryItem(null)}
                  className="min-h-[42px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitDirectEnquiry} className="space-y-3 text-sm">
                <p className="rounded-xl bg-brand-sage-soft p-3 text-xs text-brand-deep">
                  <strong>{enquiryItem.nameEn}</strong> — {enquiryItem.sellerName} (₹
                  {enquiryItem.priceInr.toLocaleString("en-IN")}/{enquiryItem.unit})
                </p>
                <input
                  required
                  placeholder="Your Name"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border px-3"
                />
                <input
                  required
                  placeholder="Phone or Email"
                  value={buyerContact}
                  onChange={(e) => setBuyerContact(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border px-3"
                />
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder="Quantity needed, preferred pickup date, or question..."
                  value={buyerNote}
                  onChange={(e) => setBuyerNote(e.target.value)}
                  className="w-full rounded-xl border border-border p-3"
                />
                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white"
                >
                  Submit Direct Enquiry
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {showPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Publish Marketplace Listing</h2>
              <button type="button" onClick={() => setShowPostModal(false)} aria-label="Close modal">
                <X className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            <form onSubmit={submitNewListing} className="space-y-3 text-sm">
              <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900">
                New listings enter <strong>PENDING_REVIEW</strong>. Restricted categories (seeds/inputs) require verified business approval on the server.
              </p>
              <select value={newListing.categorySlug} onChange={(e) => setNewListing({ ...newListing, categorySlug: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3">
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.nameEn}</option>)}
              </select>
              <input required minLength={3} placeholder="Crop / Product Title" value={newListing.nameEn} onChange={(e) => setNewListing({ ...newListing, nameEn: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Seller / Farm Name" value={newListing.sellerName} onChange={(e) => setNewListing({ ...newListing, sellerName: e.target.value })} className="min-h-[42px] rounded-xl border border-border px-3" />
                <input required placeholder="District, State" value={newListing.location} onChange={(e) => setNewListing({ ...newListing, location: e.target.value })} className="min-h-[42px] rounded-xl border border-border px-3" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input required type="number" min="1" placeholder="Price ₹" value={newListing.priceInr} onChange={(e) => setNewListing({ ...newListing, priceInr: e.target.value })} className="min-h-[42px] rounded-xl border border-border px-3" />
                <input required placeholder="Unit" value={newListing.unit} onChange={(e) => setNewListing({ ...newListing, unit: e.target.value })} className="min-h-[42px] rounded-xl border border-border px-3" />
                <select value={newListing.season} onChange={(e) => setNewListing({ ...newListing, season: e.target.value as "Rabi" | "Kharif" | "Seasonal" })} className="min-h-[42px] rounded-xl border border-border px-2">
                  <option value="Rabi">Rabi</option>
                  <option value="Kharif">Kharif</option>
                  <option value="Seasonal">Seasonal</option>
                </select>
              </div>
              <textarea required minLength={10} rows={3} placeholder="Quality, grade, availability details..." value={newListing.description} onChange={(e) => setNewListing({ ...newListing, description: e.target.value })} className="w-full rounded-xl border border-border p-3" />
              <button type="submit" className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white">Submit for Review</button>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

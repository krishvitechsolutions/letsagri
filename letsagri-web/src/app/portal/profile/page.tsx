"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BadgeCheck, Building2, Clock, Plus, ShieldCheck, Sprout, Tractor } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { FarmRecord, MarketplacePreviewItem, Phase2AccountRecord, VerificationItem } from "@/lib/types";

interface Phase2Snapshot {
  accounts: Phase2AccountRecord[];
  verifications: VerificationItem[];
  farms: FarmRecord[];
}

export default function PortalProfilePage() {
  const { locale } = useApp();
  const isHi = locale === "hi";
  const [activeTab, setActiveTab] = useState<"FARMER" | "BUSINESS" | "PRIVACY">("FARMER");
  const [data, setData] = useState<Phase2Snapshot | null>(null);
  const [myListings, setMyListings] = useState<MarketplacePreviewItem[]>([]);
  const [farmName, setFarmName] = useState("");
  const [area, setArea] = useState("4.0");
  const [soilType, setSoilType] = useState("Loamy");
  const [irrigation, setIrrigation] = useState("Drip");
  const [state, setState] = useState("Madhya Pradesh");
  const [district, setDistrict] = useState("Sehore");

  const [plotFarmId, setPlotFarmId] = useState("");
  const [plotName, setPlotName] = useState("");
  const [plotArea, setPlotArea] = useState("1.5");
  const [cropName, setCropName] = useState("Wheat");
  const [growthStage, setGrowthStage] = useState("Sowing");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [bizLicence, setBizLicence] = useState("");
  const [bizCategories, setBizCategories] = useState("Seeds, Bio-fertilisers");
  const [bizNotice, setBizNotice] = useState<string | null>(null);

  const [privacyType, setPrivacyType] = useState<"ACCESS" | "CORRECTION" | "DELETION">("ACCESS");
  const [privacyContact, setPrivacyContact] = useState("");
  const [privacyDetails, setPrivacyDetails] = useState("");
  const [privacySent, setPrivacySent] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/phase2", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase5", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([p2, listings]: [Phase2Snapshot | null, MarketplacePreviewItem[]]) => {
        if (!active) return;
        if (p2) {
          setData(p2);
          if (p2.farms[0]) setPlotFarmId(p2.farms[0].id);
        }
        if (Array.isArray(listings)) setMyListings(listings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const submitPrivacyRequest = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Portal Member Privacy Request",
        phoneOrEmail: privacyContact.trim(),
        enquiryType: "SUPPORT",
        message: `DPDP Privacy Request (${privacyType}): ${privacyDetails.trim()}`,
      }),
    });
    if (res.ok) {
      setPrivacySent(true);
      setPrivacyDetails("");
    } else {
      setErrorMsg(isHi ? "अनुरोध भेजने में समस्या आई।" : "Unable to submit privacy request right now.");
    }
  };

  const submitBusinessCompliance = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBizNotice(null);
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Business Compliance Update",
        phoneOrEmail: "business-portal@letsagri.local",
        enquiryType: "BUSINESS",
        message: `Business category compliance submission — Categories: ${bizCategories}; Licence/Ref: ${bizLicence}`,
      }),
    });
    if (res.ok) {
      setBizNotice(isHi ? "अनुपालन विवरण समीक्षा हेतु भेज दिया गया।" : "Compliance details submitted for admin verification.");
      setBizLicence("");
    } else {
      setErrorMsg(isHi ? "विवरण भेजने में समस्या आई।" : "Unable to submit compliance details right now.");
    }
  };

  const addFarm = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADD_FARM",
        payload: {
          farmName,
          totalAreaAcres: Number(area),
          soilType,
          irrigationType: irrigation,
          state,
          district,
        },
      }),
    });
    if (res.ok) {
      const updated: Phase2Snapshot = await res.json();
      setData(updated);
      setFarmName("");
      if (updated.farms[0]) setPlotFarmId(updated.farms[0].id);
    } else {
      setErrorMsg(res.status === 401 ? "Please sign in to save a farm record." : "Unable to save farm right now.");
    }
  };

  const addPlot = async (e: FormEvent) => {
    e.preventDefault();
    if (!plotFarmId) return;
    setErrorMsg(null);
    const res = await fetch("/api/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADD_PLOT",
        payload: {
          farmId: plotFarmId,
          plotName,
          areaAcres: Number(plotArea),
          cropName,
          growthStage,
        },
      }),
    });
    if (res.ok) {
      setData(await res.json());
      setPlotName("");
    } else {
      setErrorMsg(res.status === 401 ? "Please sign in to add a crop plot." : "Unable to add plot right now.");
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {isHi ? "मेरे खेत व सत्यापन पोर्टल" : "My Farms & Verification Portal"}
            </h1>
            <p className="text-sm text-ink-muted">
              {isHi
                ? "अपने खेत, प्लॉट और फ़सल रिकॉर्ड प्रबंधित करें (केवल आपके खाते के लिए निजी)।"
                : "Manage farm, plot, and crop records and track verification status (private to your account)."}
            </p>
          </div>
          <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            {isHi ? "निजी फार्म पोर्टल" : "Private Farm Portal"}
          </span>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {([
            { id: "FARMER", label: isHi ? "किसान रिकॉर्ड" : "Farmer Records", icon: Tractor },
            { id: "BUSINESS", label: isHi ? "व्यापार विक्रेता" : "Business Seller", icon: Building2 },
            { id: "PRIVACY", label: isHi ? "गोपनीयता व डेटा" : "Privacy & Data", icon: ShieldCheck },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${
                activeTab === id
                  ? "bg-brand-forest text-white"
                  : "border border-border bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {!data ? (
          <div className="h-56 animate-pulse rounded-3xl bg-border/50" />
        ) : activeTab === "BUSINESS" ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink">{isHi ? "व्यापार विक्रेता डैशबोर्ड" : "Business Seller Dashboard"}</h2>
                  <p className="text-xs text-ink-muted">
                    {isHi
                      ? "स्वीकृत उत्पाद श्रेणियां, अनुपालन दस्तावेज़ और बाज़ार लिस्टिंग प्रबंधित करें।"
                      : "Manage approved product categories, compliance details, and marketplace listings (no checkout/payments at launch)."}
                  </p>
                </div>
                <Link href="/marketplace" className="inline-flex min-h-[40px] items-center rounded-full bg-brand-forest px-4 text-xs font-semibold text-white">
                  {isHi ? "मार्केटप्लेस खोलें" : "Manage Listings"}
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="text-xs text-ink-muted">{isHi ? "स्वीकृत लिस्टिंग" : "Active Approved Listings"}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{myListings.length}</p>
                </div>
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="text-xs text-ink-muted">{isHi ? "व्यवसाय खाते" : "Business Profiles"}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                    {data.accounts.filter((a) => a.accountType === "BUSINESS").length}
                  </p>
                </div>
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="text-xs text-ink-muted">{isHi ? "सत्यापन लंबित" : "Pending Verifications"}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                    {data.verifications.filter((v) => v.status === "PENDING").length}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 pt-2">
                <h3 className="text-sm font-bold text-ink">{isHi ? "आपकी सक्रिय मार्केटप्लेस लिस्टिंग" : "Marketplace Catalogue Snapshot"}</h3>
                {myListings.slice(0, 4).map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-ink">{isHi ? item.nameHi : item.nameEn}</p>
                      <p className="text-xs text-ink-muted">{item.sellerName} • {item.location}</p>
                    </div>
                    <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold tabular-nums text-brand-forest">
                      ₹{item.priceInr}/{item.unit}
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <form onSubmit={submitBusinessCompliance} className="space-y-3 rounded-3xl border border-border bg-surface p-6 text-sm">
              <h3 className="font-bold text-ink">{isHi ? "अनुपालन व लाइसेंस सबमिशन" : "Category Compliance Review"}</h3>
              <p className="text-xs text-ink-muted">
                {isHi
                  ? "बीज या स्वीकृत कृषि उत्पादों के लिए लाइसेंस/पंजीकरण संदर्भ जमा करें।"
                  : "Submit your seed/input licence or manufacturer reference before listing regulated categories."}
              </p>
              {bizNotice && (
                <p className="rounded-xl bg-brand-sage-soft px-3 py-2 text-xs font-medium text-brand-forest">{bizNotice}</p>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-medium">{isHi ? "अनुरोधित श्रेणियां" : "Requested Categories"}</span>
                <input value={bizCategories} onChange={(e) => setBizCategories(e.target.value)} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">{isHi ? "लाइसेंस / पंजीकरण संदर्भ" : "Licence / Registration Ref *"}</span>
                <input required value={bizLicence} onChange={(e) => setBizLicence(e.target.value)} placeholder="e.g. MP-SEED-2026-0412" className="min-h-[42px] w-full rounded-xl border border-border px-3" />
              </label>
              <button type="submit" className="min-h-[42px] w-full rounded-full bg-brand-forest font-semibold text-white">
                {isHi ? "समीक्षा हेतु भेजें" : "Submit for Verification"}
              </button>
            </form>
          </div>
        ) : activeTab === "PRIVACY" ? (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 text-sm">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <ShieldCheck className="h-5 w-5 text-brand-forest" /> {isHi ? "आपका डेटा नियंत्रण" : "Your Privacy & Consent Controls"}
              </h2>
              <p className="text-xs text-ink-muted">
                {isHi
                  ? "आपके निजी खेत रिकॉर्ड केवल आपके खाते और अधिकृत कर्मचारियों को ही दिखाई देते हैं। किसी भी समय डेटा एक्सेस, सुधार या हटाने का अनुरोध करें।"
                  : "Private farm records and crop images are restricted to your account and authorised staff. AI training opt-in is OFF by default."}
              </p>
              <ul className="space-y-2 rounded-2xl bg-canvas p-4 text-xs text-ink">
                <li>• <strong>Search engine indexing:</strong> Blocked (<code>noindex, nofollow</code>)</li>
                <li>• <strong>Caching:</strong> Private (<code>Cache-Control: no-store</code>)</li>
                <li>• <strong>AI training opt-in:</strong> Optional, separate from service usage</li>
              </ul>
            </section>
            <form onSubmit={submitPrivacyRequest} className="space-y-3 rounded-3xl border border-border bg-surface p-6 text-sm">
              <h3 className="font-bold text-ink">{isHi ? "डेटा एक्सेस / सुधार / हटाने का अनुरोध" : "Request Data Access, Correction or Deletion"}</h3>
              {privacySent && (
                <p className="rounded-xl bg-brand-sage-soft px-3 py-2 text-xs font-medium text-brand-forest">
                  {isHi ? "आपका गोपनीयता अनुरोध दर्ज कर लिया गया है।" : "Your privacy request has been logged. Support will respond via your contact method."}
                </p>
              )}
              <select value={privacyType} onChange={(e) => setPrivacyType(e.target.value as "ACCESS" | "CORRECTION" | "DELETION")} className="min-h-[42px] w-full rounded-xl border border-border px-3">
                <option value="ACCESS">{isHi ? "मेरे डेटा की प्रति प्राप्त करें" : "Access / Export my data"}</option>
                <option value="CORRECTION">{isHi ? "गलत रिकॉर्ड सुधारें" : "Correct my records"}</option>
                <option value="DELETION">{isHi ? "खाता / डेटा हटाएं" : "Delete my account / data"}</option>
              </select>
              <input required value={privacyContact} onChange={(e) => setPrivacyContact(e.target.value)} placeholder={isHi ? "आपका फ़ोन या ईमेल" : "Your phone or email"} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
              <textarea required minLength={8} rows={3} value={privacyDetails} onChange={(e) => setPrivacyDetails(e.target.value)} placeholder={isHi ? "अनुरोध का संक्षिप्त विवरण लिखें..." : "Briefly describe your request..."} className="w-full rounded-xl border border-border p-3" />
              <button type="submit" className="min-h-[42px] w-full rounded-full bg-brand-forest font-semibold text-white">
                {isHi ? "गोपनीयता अनुरोध भेजें" : "Submit Privacy Request"}
              </button>
            </form>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Accounts & Verification badges */}
            <section className="space-y-4 rounded-3xl border border-border bg-surface p-5">
              <h2 className="text-base font-bold text-ink">Accounts & Badges</h2>
              {data.accounts.map((acc) => (
                <div key={acc.id} className="rounded-2xl border border-border bg-canvas/50 p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink">{acc.businessName || acc.fullName}</p>
                    {acc.verifiedBadge ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2 py-0.5 text-[11px] font-semibold text-brand-forest">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        <Clock className="h-3.5 w-3.5" /> Pending
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{acc.accountType} • {acc.district}, {acc.state}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    AI Training Opt-in: <strong>{acc.consents.aiTrainingOptIn ? "Yes" : "No"}</strong>
                  </p>
                </div>
              ))}
            </section>

            {/* Farm & Plot Records */}
            <section className="space-y-6 lg:col-span-2">
              <div className="rounded-3xl border border-border bg-surface p-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-ink">
                  <Tractor className="h-5 w-5 text-brand-forest" /> Saved Farms & Plots
                </h2>

                <div className="space-y-4">
                  {data.farms.map((farm) => (
                    <div key={farm.id} className="rounded-2xl border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-ink">{farm.farmName}</h3>
                        <span className="tabular-nums rounded-full bg-brand-sage-soft px-3 py-0.5 text-xs font-semibold text-brand-forest">
                          {farm.totalAreaAcres} acres
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        {farm.soilType} • {farm.irrigationType} • {farm.district}, {farm.state}
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {farm.plots.map((plot) => (
                          <div key={plot.id} className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-xs">
                            <span className="flex items-center gap-1.5 font-medium">
                              <Sprout className="h-3.5 w-3.5 text-brand-forest" /> {plot.plotName}: {plot.cropName}
                            </span>
                            <span className="text-ink-muted">{plot.areaAcres} ac • {plot.growthStage}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <form onSubmit={addFarm} className="space-y-3 rounded-3xl border border-border bg-surface p-5 text-sm">
                  <h3 className="flex items-center gap-1.5 font-bold text-ink">
                    <Plus className="h-4 w-4 text-brand-forest" /> Add Farm
                  </h3>
                  <input required placeholder="Farm Name" value={farmName} onChange={(e) => setFarmName(e.target.value)} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" step="0.1" min="0.1" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Acres" className="min-h-[42px] rounded-xl border border-border px-3" />
                    <input value={soilType} onChange={(e) => setSoilType(e.target.value)} placeholder="Soil" className="min-h-[42px] rounded-xl border border-border px-3" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={irrigation} onChange={(e) => setIrrigation(e.target.value)} placeholder="Irrigation" className="min-h-[42px] rounded-xl border border-border px-3" />
                    <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="min-h-[42px] rounded-xl border border-border px-3" />
                  </div>
                  <input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <button type="submit" className="min-h-[42px] w-full rounded-full bg-brand-forest font-semibold text-white">Save Farm</button>
                </form>

                <form onSubmit={addPlot} className="space-y-3 rounded-3xl border border-border bg-surface p-5 text-sm">
                  <h3 className="flex items-center gap-1.5 font-bold text-ink">
                    <Plus className="h-4 w-4 text-brand-forest" /> Add Crop Plot
                  </h3>
                  <select value={plotFarmId} onChange={(e) => setPlotFarmId(e.target.value)} className="min-h-[42px] w-full rounded-xl border border-border px-3">
                    {data.farms.map((f) => <option key={f.id} value={f.id}>{f.farmName}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="Plot (e.g. Zone D)" value={plotName} onChange={(e) => setPlotName(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3" />
                    <input required type="number" step="0.1" min="0.1" value={plotArea} onChange={(e) => setPlotArea(e.target.value)} placeholder="Acres" className="min-h-[42px] rounded-xl border border-border px-3" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="Crop" className="min-h-[42px] rounded-xl border border-border px-3" />
                    <input value={growthStage} onChange={(e) => setGrowthStage(e.target.value)} placeholder="Stage" className="min-h-[42px] rounded-xl border border-border px-3" />
                  </div>
                  <button type="submit" className="min-h-[42px] w-full rounded-full bg-brand-forest font-semibold text-white">Add Plot</button>
                </form>
              </div>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

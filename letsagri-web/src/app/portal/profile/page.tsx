"use client";

import { FormEvent, useEffect, useState } from "react";
import { BadgeCheck, Clock, Plus, Sprout, Tractor } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { FarmRecord, Phase2AccountRecord, VerificationItem } from "@/lib/types";

interface Phase2Snapshot {
  accounts: Phase2AccountRecord[];
  verifications: VerificationItem[];
  farms: FarmRecord[];
}

export default function PortalProfilePage() {
  const { locale } = useApp();
  const isHi = locale === "hi";
  const [data, setData] = useState<Phase2Snapshot | null>(null);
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

  useEffect(() => {
    let active = true;
    fetch("/api/phase2", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: Phase2Snapshot) => {
        if (!active) return;
        setData(json);
        if (json.farms[0]) setPlotFarmId(json.farms[0].id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

        {!data ? (
          <div className="h-56 animate-pulse rounded-3xl bg-border/50" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Accounts & Verification badges */}
            <section className="space-y-4 rounded-3xl border border-border bg-surface p-5">
              <h2 className="text-base font-bold text-ink">Accounts & Badges</h2>
              <p className="text-xs text-ink-muted">
                {isHi
                  ? "मिट्टी का प्रकार, सिंचाई और बुवाई तारीख जोड़ने से रिमाइंडर व विशेषज्ञ सलाह अधिक सटीक होती है।"
                  : "Adding soil type, irrigation, and sowing date helps personalize crop reminders and expert replies."}
              </p>
              {data.accounts.map((acc) => (
                <div key={acc.id} className="rounded-2xl border border-border bg-canvas/50 p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink">{acc.businessName || acc.fullName}</p>
                    {acc.verifiedBadge ? (
                      <span title="Approved for restricted categories and trust badge." className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2 py-0.5 text-[11px] font-semibold text-brand-forest">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : (
                      <span title="Documents under review — usually takes 2–3 working days." className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        <Clock className="h-3.5 w-3.5" /> Under Review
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

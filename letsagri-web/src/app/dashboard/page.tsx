"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  CloudSun,
  Droplets,
  Plus,
  Sprout,
  ThermometerSun,
  Wind,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { CalendarTemplate, NotificationPrefs, ReminderItem, WeatherView } from "@/lib/phase3-store";

interface PlotZone {
  id: "A" | "B" | "C";
  label: string;
  crop: string;
  status: "Healthy" | "Needs Attention" | "Action Required";
  score: number;
  summary: string;
  action: string;
  pinClass: string;
  toneClass: string;
}

const ZONES: PlotZone[] = [
  { id: "A", label: "Zone A", crop: "Wheat (HD-2967)", status: "Healthy", score: 94, summary: "Tillering stage • Good canopy vigor", action: "Continue scheduled field scouting.", pinClass: "left-[28%] top-[24%]", toneClass: "bg-status-healthy" },
  { id: "B", label: "Zone B", crop: "Leafy Greens", status: "Needs Attention", score: 62, summary: "Mild afternoon heat stress", action: "Inspect leaf edges early morning.", pinClass: "left-[45%] top-[52%]", toneClass: "bg-status-warn" },
  { id: "C", label: "Zone C", crop: "Tomato (Pilot Crop)", status: "Action Required", score: 38, summary: "Moisture check advised", action: "Check topsoil dampness before irrigation.", pinClass: "left-[72%] top-[36%]", toneClass: "bg-status-alert" },
];

interface Phase3Snapshot {
  templates: CalendarTemplate[];
  reminders: ReminderItem[];
  prefs: NotificationPrefs;
  weather: WeatherView;
}

export default function FarmerDashboardPage() {
  const { locale } = useApp();
  const [selectedId, setSelectedId] = useState<"A" | "B" | "C">("C");
  const [activeTab, setActiveTab] = useState<"Overview" | "Calendar" | "Weather">("Overview");
  const [data, setData] = useState<Phase3Snapshot | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDue, setNewDue] = useState("2027-01-12");
  const [districtInput, setDistrictInput] = useState("Sehore");
  const [stateInput, setStateInput] = useState("Madhya Pradesh");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveSummary, setLiveSummary] = useState({
    farms: 0,
    plots: 0,
    communities: 0,
    listings: 0,
    questions: 0,
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/phase3", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase2", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase4", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase5", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase7", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([p3, p2, p4, p5, p7]) => {
        if (!active) return;
        if (p3) setData(p3 as Phase3Snapshot);
        const farmsList = Array.isArray(p2?.farms) ? p2.farms : [];
        const plotsCount = farmsList.reduce(
          (acc: number, f: { plots?: unknown[] }) => acc + (Array.isArray(f.plots) ? f.plots.length : 0),
          0
        );
        setLiveSummary({
          farms: farmsList.length,
          plots: plotsCount,
          communities: Array.isArray(p4?.communities) ? p4.communities.length : 0,
          listings: Array.isArray(p5) ? p5.length : 0,
          questions: Array.isArray(p7?.questions) ? p7.questions.length : 0,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const refreshWeather = async () => {
    setErrorMsg(null);
    const res = await fetch(
      `/api/phase3?state=${encodeURIComponent(stateInput)}&district=${encodeURIComponent(districtInput)}`,
      { cache: "no-store" }
    );
    if (res.ok) setData(await res.json());
    else setErrorMsg("Unable to refresh weather summary right now.");
  };

  const addReminder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/phase3", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_REMINDER", payload: { title: newTitle, dueDate: newDue } }),
    });
    if (res.ok) {
      setData(await res.json());
      setNewTitle("");
    } else {
      setErrorMsg(res.status === 401 ? "Please sign in to save reminders." : "Unable to save reminder right now.");
    }
  };

  const setReminderStatus = async (id: string, status: ReminderItem["status"]) => {
    setErrorMsg(null);
    const res = await fetch("/api/phase3", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_REMINDER_STATUS", payload: { id, status } }),
    });
    if (res.ok) setData(await res.json());
    else setErrorMsg(res.status === 401 ? "Please sign in to update reminders." : "Unable to update reminder right now.");
  };

  const togglePref = async (key: keyof NotificationPrefs) => {
    if (!data) return;
    setErrorMsg(null);
    const next = { ...data.prefs, [key]: !data.prefs[key] };
    const res = await fetch("/api/phase3", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_PREFS", payload: next }),
    });
    if (res.ok) setData(await res.json());
    else setErrorMsg(res.status === 401 ? "Please sign in to update notification preferences." : "Unable to update preferences right now.");
  };

  const selected = ZONES.find((z) => z.id === selectedId) ?? ZONES[0];
  const healthIndex = 82;
  const arcTotal = 251;
  const arcOffset = arcTotal - (arcTotal * healthIndex) / 100;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-surface px-5 py-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink">
                {locale === "hi" ? "किसान डैशबोर्ड" : "Farmer Dashboard"}
              </h1>
              <span className="rounded-full bg-brand-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-forest">
                Farm Intelligence
              </span>
            </div>
            <p className="text-xs text-ink-muted">
              {data?.weather.district ?? "Sehore"}, {data?.weather.state ?? "Madhya Pradesh"} • Indicative weather & reviewed crop calendar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["Overview", "Calendar", "Weather"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`min-h-[40px] rounded-full px-4 text-sm font-medium transition ${
                  activeTab === tab ? "bg-brand-forest text-white" : "bg-canvas text-ink-muted hover:bg-border/60"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        {activeTab === "Overview" && (
          <>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/portal/profile" className="rounded-3xl border border-border bg-surface p-4 transition hover:border-brand-forest">
              <p className="text-xs text-ink-muted">{locale === "hi" ? "खेत व प्लॉट" : "My Farms & Plots"}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{liveSummary.farms} / {liveSummary.plots}</p>
              <p className="mt-1 text-[11px] font-semibold text-brand-forest">{locale === "hi" ? "रिकॉर्ड देखें →" : "Manage records →"}</p>
            </Link>
            <Link href="/communities" className="rounded-3xl border border-border bg-surface p-4 transition hover:border-brand-forest">
              <p className="text-xs text-ink-muted">{locale === "hi" ? "किसान समुदाय" : "Farmer Groups"}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{liveSummary.communities}</p>
              <p className="mt-1 text-[11px] font-semibold text-brand-forest">{locale === "hi" ? "समूह खोलें →" : "View updates →"}</p>
            </Link>
            <Link href="/marketplace" className="rounded-3xl border border-border bg-surface p-4 transition hover:border-brand-forest">
              <p className="text-xs text-ink-muted">{locale === "hi" ? "स्वीकृत लिस्टिंग" : "Market Listings"}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{liveSummary.listings}</p>
              <p className="mt-1 text-[11px] font-semibold text-brand-forest">{locale === "hi" ? "मार्केटप्लेस →" : "Browse market →"}</p>
            </Link>
            <Link href="/advisory" className="rounded-3xl border border-border bg-surface p-4 transition hover:border-brand-forest">
              <p className="text-xs text-ink-muted">{locale === "hi" ? "विशेषज्ञ प्रश्न" : "Advisory Cases"}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{liveSummary.questions}</p>
              <p className="mt-1 text-[11px] font-semibold text-brand-forest">{locale === "hi" ? "सलाह देखें →" : "Open advisory →"}</p>
            </Link>
          </div>
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-3">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedId(z.id)}
                  className={`w-full rounded-3xl border p-4 text-left transition ${
                    z.id === selectedId ? "border-brand-forest bg-surface shadow-md" : "border-border bg-surface/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{z.label}</span>
                    <span className="tabular-nums rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold">{z.score}%</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                    {z.status === "Healthy" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-healthy" />
                    ) : (
                      <AlertTriangle className={`h-3.5 w-3.5 ${z.status === "Needs Attention" ? "text-status-warn" : "text-status-alert"}`} />
                    )}
                    {z.status}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{z.crop}</p>
                </button>
              ))}

              <div className="rounded-3xl border border-brand-forest/20 bg-brand-sage-soft p-5">
                <p className="text-sm font-bold text-brand-deep">AI Insight (Guidance Only)</p>
                <p className="mt-1.5 text-xs leading-relaxed text-brand-deep/85">
                  &ldquo;Check Zone C topsoil moisture before morning heat. No blanket chemical dosages are issued.&rdquo;
                </p>
                <Link href="/knowledge" className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center rounded-full bg-brand-forest px-4 text-xs font-semibold text-white">
                  Read Reviewed Guidance →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[380px] overflow-hidden rounded-[2rem] border border-border bg-brand-deep shadow-sm">
                <Image src="/images/farm-zones.jpg" alt="Sample farm plot zones" fill className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
                {ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedId(z.id)}
                    className={`absolute ${z.pinClass} -translate-x-1/2 -translate-y-1/2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/70 bg-black/65 px-3.5 text-xs font-semibold text-white backdrop-blur-md`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${z.toneClass}`} />
                    {z.label}
                  </button>
                ))}
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-black/75 p-4 text-white backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{selected.label} — {selected.crop}</p>
                    <span className="tabular-nums text-sm font-bold text-brand-lime">{selected.score}%</span>
                  </div>
                  <p className="mt-1 text-xs text-white/80">{selected.summary}</p>
                  <p className="mt-1 text-xs text-brand-lime">{selected.action}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-3">
              <div className="rounded-3xl border border-border bg-surface p-5 text-center">
                <p className="text-left text-sm font-semibold text-ink">Farm Summary</p>
                <svg viewBox="0 0 200 110" className="mx-auto mt-2 w-44" aria-label={`Health index ${healthIndex}%`}>
                  <path d="M20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#E4E9E1" strokeWidth="16" strokeLinecap="round" />
                  <path d="M20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#1E874B" strokeWidth="16" strokeLinecap="round" strokeDasharray={arcTotal} strokeDashoffset={arcOffset} />
                  <text x="100" y="84" textAnchor="middle" className="fill-ink text-3xl font-bold tabular-nums">{healthIndex}%</text>
                  <text x="100" y="102" textAnchor="middle" className="fill-ink-muted text-[11px]">Health Index (Demo)</text>
                </svg>
                <div className="mt-3 space-y-2 text-left text-xs">
                  <div className="flex justify-between"><span className="flex items-center gap-1 text-ink-muted"><Sprout className="h-3.5 w-3.5 text-brand-forest" /> Stage</span><strong>Tillering</strong></div>
                  <div className="flex justify-between"><span className="flex items-center gap-1 text-ink-muted"><Droplets className="h-3.5 w-3.5 text-brand-forest" /> Humidity</span><strong className="tabular-nums">{data?.weather.humidityPct ?? 62}%</strong></div>
                  <div className="flex justify-between"><span className="flex items-center gap-1 text-ink-muted"><ThermometerSun className="h-3.5 w-3.5 text-status-warn" /> Temp</span><strong className="tabular-nums">{data?.weather.tempCelsius ?? 26.5}°C</strong></div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-surface p-5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink"><CalendarClock className="h-4 w-4 text-brand-forest" /> Reminders</p>
                <ul className="mt-2 space-y-2 text-xs text-ink-muted">
                  {(data?.reminders ?? []).filter((r) => r.status === "PENDING").slice(0, 3).map((r) => (
                    <li key={r.id}>• {r.title} ({r.dueDate})</li>
                  ))}
                </ul>
                <button type="button" onClick={() => setActiveTab("Calendar")} className="mt-3 text-xs font-semibold text-brand-forest hover:underline">
                  Manage calendar & reminders →
                </button>
              </div>
            </div>
          </div>
          </>
        )}

        {activeTab === "Calendar" && data && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-4 lg:col-span-7">
              {data.templates.map((tpl) => (
                <div key={tpl.id} className="rounded-3xl border border-border bg-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-ink">{tpl.cropName} ({tpl.season})</h2>
                    <span className="rounded-full bg-brand-sage-soft px-3 py-0.5 text-[11px] font-semibold text-brand-forest">{tpl.reviewedBy}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{locale === "hi" ? tpl.summaryHi : tpl.summaryEn}</p>
                  <div className="mt-4 space-y-2.5">
                    {tpl.activities.map((act) => (
                      <div key={act.id} className="rounded-2xl bg-canvas p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{locale === "hi" ? act.titleHi : act.titleEn}</span>
                          <span className="tabular-nums rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium">Day {act.dayOffset}</span>
                        </div>
                        <p className="mt-1 text-ink-muted">{locale === "hi" ? act.guidanceHi : act.guidanceEn}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-4 lg:col-span-5">
              <form onSubmit={addReminder} className="space-y-3 rounded-3xl border border-border bg-surface p-5 text-sm">
                <h2 className="flex items-center gap-1.5 font-bold"><Plus className="h-4 w-4 text-brand-forest" /> Add Custom Reminder</h2>
                <input required minLength={3} placeholder="e.g. Inspect drip emitters" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                <input required type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                <button type="submit" className="min-h-[42px] w-full rounded-full bg-brand-forest font-semibold text-white">Save Reminder</button>
              </form>

              <div className="space-y-2.5 rounded-3xl border border-border bg-surface p-5">
                <h2 className="text-sm font-bold">My Reminders</h2>
                {data.reminders.map((rem) => (
                  <div key={rem.id} className="flex items-center justify-between gap-2 rounded-2xl bg-canvas p-3 text-xs">
                    <div>
                      <p className={`font-semibold ${rem.status !== "PENDING" ? "line-through text-ink-muted" : "text-ink"}`}>{rem.title}</p>
                      <p className="text-ink-muted">{rem.dueDate} • {rem.status}</p>
                    </div>
                    {rem.status === "PENDING" && (
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setReminderStatus(rem.id, "COMPLETED")} aria-label="Mark completed" className="flex h-8 w-8 items-center justify-center rounded-full bg-status-healthy text-white"><Check className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => setReminderStatus(rem.id, "DISMISSED")} aria-label="Dismiss reminder" className="flex h-8 w-8 items-center justify-center rounded-full bg-border text-ink"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === "Weather" && data && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-3xl border border-border bg-surface p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xl font-bold"><CloudSun className="h-5 w-5 text-brand-forest" /> {data.weather.district}, {data.weather.state}</h2>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">{data.weather.dataKind}</span>
              </div>

              <div className="flex flex-wrap gap-2 text-sm">
                <input value={districtInput} onChange={(e) => setDistrictInput(e.target.value)} placeholder="District" className="min-h-[40px] rounded-xl border border-border px-3" />
                <input value={stateInput} onChange={(e) => setStateInput(e.target.value)} placeholder="State" className="min-h-[40px] rounded-xl border border-border px-3" />
                <button type="button" onClick={refreshWeather} className="min-h-[40px] rounded-full bg-brand-forest px-5 text-xs font-semibold text-white">Refresh</button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-canvas p-4 text-center"><ThermometerSun className="mx-auto h-5 w-5 text-status-warn" /><p className="mt-1 text-xl font-bold tabular-nums">{data.weather.tempCelsius}°C</p><p className="text-[11px] text-ink-muted">Temp</p></div>
                <div className="rounded-2xl bg-canvas p-4 text-center"><Droplets className="mx-auto h-5 w-5 text-brand-forest" /><p className="mt-1 text-xl font-bold tabular-nums">{data.weather.humidityPct}%</p><p className="text-[11px] text-ink-muted">Humidity</p></div>
                <div className="rounded-2xl bg-canvas p-4 text-center"><Wind className="mx-auto h-5 w-5 text-brand-forest" /><p className="mt-1 text-xl font-bold tabular-nums">{data.weather.windKmph}</p><p className="text-[11px] text-ink-muted">Wind km/h</p></div>
                <div className="rounded-2xl bg-canvas p-4 text-center"><CloudSun className="mx-auto h-5 w-5 text-brand-forest" /><p className="mt-1 text-xl font-bold tabular-nums">{data.weather.rainProbPct}%</p><p className="text-[11px] text-ink-muted">Rain Prob</p></div>
              </div>

              <div className="space-y-2">
                {data.weather.alerts.map((al, i) => (
                  <div key={i} className="rounded-2xl border border-brand-sage/40 bg-brand-sage-soft p-4 text-xs">
                    <p className="font-bold text-brand-deep">{locale === "hi" ? al.titleHi : al.titleEn}</p>
                    <p className="mt-1 text-brand-deep/85">{al.cautionNote}</p>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-ink-muted">
                Provider: <strong>{data.weather.providerName}</strong> • Updated: {data.weather.fetchedAt.replace("T", " ").slice(0, 19)} UTC. {data.weather.disclaimer}
              </p>
            </div>

            <div className="space-y-4 rounded-3xl border border-border bg-surface p-6 lg:col-span-5">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Bell className="h-5 w-5 text-brand-forest" /> Notification Preferences</h2>
              {(
                [
                  ["cropReminders", "Crop Calendar Reminders"],
                  ["weatherAlerts", "Weather Caution Alerts"],
                  ["marketplaceUpdates", "Marketplace Enquiry Replies"],
                  ["communityUpdates", "Community Group Activity"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between rounded-2xl bg-canvas px-4 py-3 text-sm">
                  <span>{label}</span>
                  <input type="checkbox" checked={data.prefs[key]} onChange={() => togglePref(key)} className="h-4 w-4 accent-brand-forest" />
                </label>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

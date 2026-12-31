"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CloudSun,
  Droplets,
  Sprout,
  ThermometerSun,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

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
  {
    id: "A",
    label: "Zone A",
    crop: "Wheat (HD-2967)",
    status: "Healthy",
    score: 94,
    summary: "Crop stage: Tillering • Good canopy vigor",
    action: "Continue scheduled field scouting in 4 days.",
    pinClass: "left-[28%] top-[24%]",
    toneClass: "bg-status-healthy",
  },
  {
    id: "B",
    label: "Zone B",
    crop: "Leafy Greens",
    status: "Needs Attention",
    score: 62,
    summary: "Mild afternoon heat stress noticed",
    action: "Inspect leaf edges during early morning.",
    pinClass: "left-[45%] top-[52%]",
    toneClass: "bg-status-warn",
  },
  {
    id: "C",
    label: "Zone C",
    crop: "Tomato (Pilot Crop)",
    status: "Action Required",
    score: 38,
    summary: "Moisture low — follow-up check advised",
    action: "Consider irrigation check & optional photo scan.",
    pinClass: "left-[72%] top-[36%]",
    toneClass: "bg-status-alert",
  },
];

export default function FarmerDashboardPage() {
  const [selectedId, setSelectedId] = useState<"A" | "B" | "C">("C");
  const [activeTab, setActiveTab] = useState<"Overview" | "Calendar" | "Weather">("Overview");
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
              <h1 className="text-xl font-bold text-ink">Sample Farm Overview</h1>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                MVP Preview • Sample Data
              </span>
            </div>
            <p className="text-xs text-ink-muted">
              Sehore Demo Plot • Saved records & crop calendar replace IoT hardware until connected
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["Overview", "Calendar", "Weather"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`min-h-[40px] rounded-full px-4 text-sm font-medium transition ${
                  activeTab === tab
                    ? "bg-brand-forest text-white"
                    : "bg-canvas text-ink-muted hover:bg-border/60"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Bento Layout matching docs/farmer_dashboard.jpg */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left column: Zones + AI Insight */}
          <div className="space-y-4 lg:col-span-3">
            {ZONES.map((z) => {
              const active = z.id === selectedId;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedId(z.id)}
                  className={`w-full rounded-3xl border p-4 text-left transition ${
                    active
                      ? "border-brand-forest bg-surface shadow-md"
                      : "border-border bg-surface/80 hover:border-brand-forest/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{z.label}</span>
                    <span className="tabular-nums rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold text-ink">
                      {z.score}%
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    {z.status === "Healthy" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-healthy" />
                    ) : (
                      <AlertTriangle
                        className={`h-3.5 w-3.5 ${
                          z.status === "Needs Attention" ? "text-status-warn" : "text-status-alert"
                        }`}
                      />
                    )}
                    {z.status}
                  </p>
                  <p className="mt-1.5 text-xs text-ink-muted">{z.crop}</p>
                </button>
              );
            })}

            <div className="rounded-3xl border border-brand-forest/20 bg-brand-sage-soft p-5">
              <p className="text-sm font-bold text-brand-deep">AI Insight (Guidance Only)</p>
              <p className="mt-1.5 text-xs leading-relaxed text-brand-deep/85">
                &ldquo;Reviewing Zone C soil moisture before morning heat helps reduce plant stress. No automated chemical recommendations are issued.&rdquo;
              </p>
              <Link
                href="/knowledge"
                className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center rounded-full bg-brand-forest px-4 text-xs font-semibold text-white hover:brightness-110"
              >
                Read Reviewed Guidance →
              </Link>
            </div>
          </div>

          {/* Center visual farm zone panel */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[380px] overflow-hidden rounded-[2rem] border border-border bg-brand-deep shadow-sm">
              <Image
                src="/images/farm-zones.jpg"
                alt="Aerial view of sample farm divided into three crop zones"
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />

              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedId(z.id)}
                  className={`absolute ${z.pinClass} -translate-x-1/2 -translate-y-1/2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/70 bg-black/65 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:scale-105`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${z.toneClass}`} />
                  {z.label}
                </button>
              ))}

              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-black/75 p-4 text-white backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {selected.label} — {selected.crop}
                  </p>
                  <span className="tabular-nums text-sm font-bold text-brand-lime">
                    {selected.score}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-white/80">{selected.summary}</p>
                <p className="mt-1 text-xs text-brand-lime">{selected.action}</p>
              </div>
            </div>
          </div>

          {/* Right column: Summary radial gauge + Weather + Reminders */}
          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-3xl border border-border bg-surface p-5 text-center">
              <p className="text-left text-sm font-semibold text-ink">Farm Summary</p>
              <svg viewBox="0 0 200 110" className="mx-auto mt-2 w-44" aria-label={`Health index ${healthIndex}%`}>
                <path
                  d="M20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#E4E9E1"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#1E874B"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={arcTotal}
                  strokeDashoffset={arcOffset}
                />
                <text x="100" y="84" textAnchor="middle" className="fill-ink text-3xl font-bold tabular-nums">
                  {healthIndex}%
                </text>
                <text x="100" y="102" textAnchor="middle" className="fill-ink-muted text-[11px]">
                  Health Index (Demo)
                </text>
              </svg>

              <div className="mt-4 space-y-2.5 text-left text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-muted"><Sprout className="h-4 w-4 text-brand-forest" /> Crop Stage</span>
                  <span className="font-semibold">Tillering</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-muted"><Droplets className="h-4 w-4 text-brand-forest" /> Humidity</span>
                  <span className="tabular-nums font-semibold">62%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-muted"><ThermometerSun className="h-4 w-4 text-status-warn" /> Temp</span>
                  <span className="tabular-nums font-semibold">26°C</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-surface p-5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <CloudSun className="h-4 w-4 text-brand-forest" /> Weather Snapshot
              </p>
              <p className="mt-1.5 text-xs text-ink-muted">
                Partly cloudy • Low rain likelihood over next 24h. Adapt work to local conditions.
              </p>
              <p className="mt-2 text-[11px] text-ink-muted">
                Source: Forecast adapter placeholder • Updated sample
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-surface p-5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <CalendarClock className="h-4 w-4 text-brand-forest" /> Upcoming Reminders
              </p>
              <ul className="mt-2 space-y-2 text-xs text-ink-muted">
                <li>• Day 22: Field moisture inspection (Zone C)</li>
                <li>• Day 25: Scout leaf underside for stress</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

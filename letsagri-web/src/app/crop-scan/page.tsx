"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { AlertTriangle, Camera, CheckCircle2, ShieldAlert, UserCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { ScanCasePreview } from "@/app/api/phase6/route";

export default function CropScanPage() {
  const { locale } = useApp();
  const isHi = locale === "hi";
  const [cropName, setCropName] = useState("Tomato");
  const [symptomsNote, setSymptomsNote] = useState("");
  const imageQualityOk = true;
  const confidencePct = 72;
  const [trainingConsent, setTrainingConsent] = useState(false);
  const [scans, setScans] = useState<ScanCasePreview[]>([]);
  const [latest, setLatest] = useState<ScanCasePreview | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/phase6", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { scans?: ScanCasePreview[] }) => {
        if (active && json.scans) setScans(json.scans);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const runScan = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/phase6", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RUN_SCAN",
        payload: {
          cropName,
          symptomsNote,
          imageQualityOk,
          confidencePct,
          trainingConsentGranted: trainingConsent,
        },
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setLatest(json.created);
      setScans(json.scans);
    }
  };

  const escalate = async (id: string) => {
    const res = await fetch("/api/phase6", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ESCALATE", payload: { id } }),
    });
    if (res.ok) {
      const json = await res.json();
      setScans(json.scans);
      if (latest?.id === id) setLatest({ ...latest, escalated: true });
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {isHi ? "AI फसल स्कैन पायलट" : "AI Crop Scan Pilot"}
            </h1>
            <p className="text-sm text-ink-muted">
              {isHi
                ? "पायलट कवरेज: गेहूं, धान, कपास और टमाटर। केवल प्रारंभिक अवलोकन — कोई सामान्य रासायनिक खुराक नहीं।"
                : "Validated scope: Wheat, Rice, Cotton & Tomato. Preliminary observations only — zero blanket chemical dosages."}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            <ShieldAlert className="h-3.5 w-3.5" /> {isHi ? "सुरक्षित स्कैन जांच" : "Safety-Gated Screening"}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Guided Capture Form */}
          <form onSubmit={runScan} className="space-y-4 rounded-3xl border border-border bg-surface p-6 text-sm lg:col-span-6">
            <div className="relative h-48 overflow-hidden rounded-2xl bg-brand-deep">
              <Image src="/images/crop-leaf-scan.jpg" alt="Guided leaf scan sample" fill className="object-cover" />
              <div className="absolute inset-4 rounded-xl border-2 border-white/80" />
              <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-medium text-brand-lime backdrop-blur-md">
                <Camera className="mr-1 inline h-3.5 w-3.5" /> 3-Photo Protocol: Leaf • Whole Plant • Field
              </span>
            </div>

            <label className="block space-y-1">
              <span className="font-medium">Crop Type</span>
              <select value={cropName} onChange={(e) => setCropName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3">
                <option value="Wheat">Wheat (Pilot)</option>
                <option value="Rice">Rice (Pilot)</option>
                <option value="Cotton">Cotton (Pilot)</option>
                <option value="Tomato">Tomato (Pilot)</option>
                <option value="Sugarcane">Sugarcane (Unsupported — tests safety gate)</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="font-medium">Observed Symptoms</span>
              <input value={symptomsNote} onChange={(e) => setSymptomsNote(e.target.value)} placeholder="e.g. Brown circular spots on lower leaves" className="min-h-[44px] w-full rounded-xl border border-border px-3" />
            </label>

            <div className="rounded-2xl bg-brand-sage-soft p-3.5 text-xs text-brand-deep">
              <p className="font-semibold">{isHi ? "स्पष्ट स्कैन के लिए 3 फ़ोटो:" : "3-Photo Capture Checklist:"}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>{isHi ? "प्रभावित पत्ती की दिन की रोशनी में करीबी फ़ोटो" : "Close-up of the affected leaf in natural daylight"}</li>
                <li>{isHi ? "पूरे पौधे का चित्र" : "Whole plant view showing height and canopy"}</li>
                <li>{isHi ? "आस-पास के खेत का दृश्य (फैलाव देखने हेतु)" : "Wider field view to see spread across the plot"}</li>
              </ul>
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-border p-3 text-xs">
              <input type="checkbox" checked={trainingConsent} onChange={(e) => setTrainingConsent(e.target.checked)} className="mt-0.5 accent-brand-forest" />
              <span>Optional separate opt-in: allow anonymized photo use for model improvement (defaults OFF).</span>
            </label>

            <button type="submit" className="min-h-[46px] w-full rounded-full bg-brand-forest font-semibold text-white hover:brightness-110">
              Run Safety-Gated Preliminary Check
            </button>
          </form>

          {/* Policy Result & History */}
          <div className="space-y-4 lg:col-span-6">
            {latest && (
              <div className="rounded-3xl border border-border bg-surface p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    latest.decision === "PRELIMINARY_OBSERVATION"
                      ? "bg-brand-sage-soft text-brand-forest"
                      : "bg-amber-100 text-amber-900"
                  }`}>
                    {latest.decision === "PRELIMINARY_OBSERVATION" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                    {latest.decision === "UNSUPPORTED_CROP"
                      ? isHi ? "फ़सल अभी पायलट में नहीं है" : "Crop not yet in pilot"
                      : latest.decision === "REQUEST_BETTER_PHOTO"
                        ? isHi ? "कृपया स्पष्ट फ़ोटो दोबारा लें" : "Please retake clearer photo"
                        : latest.decision === "ESCALATE_TO_EXPERT"
                          ? isHi ? "विशेषज्ञ समीक्षा के लिए भेजें" : "Recommended for expert review"
                          : isHi ? "प्रारंभिक अवलोकन" : "Preliminary observation"}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-ink-muted">
                    {latest.modelVersion} • {latest.policyVersion}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-ink">{latest.candidateIssue}</h2>
                <p className="text-xs text-ink-muted">{latest.uncertaintyNote}</p>
                <p className="rounded-2xl bg-canvas p-3 text-xs text-ink">{latest.safeNextSteps}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-ink-muted">
                  <span>Dosage guidance allowed: <strong>{String(latest.allowDosageGuidance)}</strong></span>
                  <button
                    type="button"
                    onClick={() => escalate(latest.id)}
                    disabled={latest.escalated}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-brand-deep px-4 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {latest.escalated ? (isHi ? "विशेषज्ञ कतार में भेजा गया" : "Sent for Expert Review") : (isHi ? "विशेषज्ञ को भेजें" : "Escalate to Expert")}
                  </button>
                </div>
                <p className="text-[11px] text-ink-muted">
                  {isHi
                    ? "विशेषज्ञ समीक्षा: एक प्रमाणित कृषि विशेषज्ञ आपकी फ़ोटो देखकर सुरक्षित अगले कदम बताएगा।"
                    : "What happens next: A verified agronomist reviews your photo and replies with safe next steps."}
                </p>
              </div>
            )}

            <div className="rounded-3xl border border-border bg-surface p-6">
              <h2 className="mb-3 text-base font-bold text-ink">Recent Scan Cases</h2>
              {scans.length === 0 ? (
                <p className="text-xs text-ink-muted">No scans yet. Test high confidence, low confidence, blurry image, or unsupported crop.</p>
              ) : (
                <div className="space-y-2.5">
                  {scans.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-canvas p-3 text-xs">
                      <div>
                        <p className="font-semibold text-ink">{s.cropName} — {s.decision}</p>
                        <p className="text-ink-muted">Confidence: {s.confidencePct}% • Training Opt-in: {s.trainingConsentGranted ? "Yes" : "No"}</p>
                      </div>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium">
                        {s.escalated ? "ESCALATED" : "RECORDED"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

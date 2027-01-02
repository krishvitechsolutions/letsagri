"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BadgeCheck, CalendarDays, CheckCircle2, Clock, GraduationCap, MessageSquarePlus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";

interface Phase7Snapshot {
  experts: {
    id: string;
    fullName: string;
    qualification: string;
    specialization: string;
    regions: string;
    languages: string;
    slaHours: number;
  }[];
  questions: {
    id: string;
    cropName: string;
    subject: string;
    body: string;
    status: string;
  }[];
  sessions: {
    id: string;
    titleEn: string;
    titleHi: string;
    topic: string;
    date: string;
    mode: string;
    host: string;
    registered: boolean;
  }[];
}

export default function AdvisoryPage() {
  const { locale, session } = useApp();
  const isHi = locale === "hi";
  const isLoggedIn = session.authenticated;
  const [data, setData] = useState<Phase7Snapshot | null>(null);
  const [cropName, setCropName] = useState("Wheat");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/phase7", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: Phase7Snapshot) => {
        if (active) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/phase7", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ASK_QUESTION", payload: { cropName, subject, body } }),
    });
    if (res.ok) {
      setData(await res.json());
      setSubject("");
      setBody("");
      setNotice("Question submitted to verified experts. Responses include sources and limitations.");
      setTimeout(() => setNotice(null), 3500);
    } else {
      setErrorMsg(res.status === 401 ? "Please sign in to submit an advisory question." : "Unable to submit your question right now.");
    }
  };

  const registerSession = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch("/api/phase7", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REGISTER_TRAINING", payload: { id } }),
    });
    if (res.ok) setData(await res.json());
    else setErrorMsg(res.status === 401 ? "Please sign in to register for this session." : "Unable to register right now.");
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {isHi ? "प्रमाणित कृषि विशेषज्ञ व प्रशिक्षण" : "Verified Expert Advisory & Training"}
            </h1>
            <p className="text-sm text-ink-muted">
              {isHi
                ? "प्रमाणित कृषि विशेषज्ञ, स्रोत-आधारित मार्गदर्शन और पारदर्शी प्रशिक्षण सत्र।"
                : "Credential-reviewed agronomists, evidence-backed answers, and transparent training programmes."}
            </p>
          </div>
          <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            {isHi ? "स्रोत-आधारित मार्गदर्शन" : "Evidence-Backed Guidance"}
          </span>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-5 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-status-healthy/30 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-status-healthy" /> {notice}
          </div>
        )}

        {!data ? (
          <div className="h-64 animate-pulse rounded-3xl bg-border/50" />
        ) : (
          <div className="space-y-8">
            <section className="grid gap-5 md:grid-cols-2">
              {data.experts.map((exp) => (
                <div key={exp.id} className="rounded-3xl border border-border bg-surface p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-ink">{exp.fullName}</h2>
                      <p className="text-xs text-ink-muted">{exp.qualification}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-sage-soft px-2.5 py-1 text-[11px] font-semibold text-brand-forest">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified Expert
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-ink/90">{exp.specialization}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                    <span>{exp.regions}</span>
                    <span>• {exp.languages}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {isHi ? `सामान्य उत्तर समय: ${exp.slaHours} घंटे (सोम–शनि)` : `Typically replies in ${exp.slaHours}h (Mon–Sat, IST)`}</span>
                  </p>
                </div>
              ))}
            </section>

            <div className="grid gap-6 lg:grid-cols-12">
              {isLoggedIn ? (
                <form onSubmit={ask} className="space-y-3 rounded-3xl border border-border bg-surface p-6 text-sm lg:col-span-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold"><MessageSquarePlus className="h-5 w-5 text-brand-forest" /> Ask an Expert</h2>
                  <p className="text-xs text-ink-muted">
                    {isHi
                      ? "बेहतर उत्तर के लिए फ़सल की किस्म, बुवाई तारीख, हालिया बारिश और पत्तियों के लक्षण लिखें। सत्यापन केवल शैक्षिक योग्यता जांच दर्शाता है।"
                      : "Tip: Include crop variety, sowing date, recent rainfall, and leaf symptoms for a faster reply. Verification confirms reviewed credentials under our policy."}
                  </p>
                  <input required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="Crop Name" className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <input required minLength={3} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Question subject" className="min-h-[42px] w-full rounded-xl border border-border px-3" />
                  <textarea required minLength={10} rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Describe symptoms, sowing date, weather, and soil observations..." className="w-full rounded-xl border border-border p-3" />
                  <button type="submit" className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white">Submit Advisory Question</button>

                  {data.questions.length > 0 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      {data.questions.map((q) => (
                        <div key={q.id} className="rounded-2xl bg-canvas p-3 text-xs">
                          <p className="font-semibold text-ink">{q.cropName}: {q.subject} <span className="ml-1 rounded bg-surface px-1.5 py-0.5">{q.status}</span></p>
                          <p className="mt-1 text-ink-muted">{q.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              ) : (
                <div className="flex flex-col items-start justify-center space-y-3 rounded-3xl border border-border bg-surface p-6 lg:col-span-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold"><MessageSquarePlus className="h-5 w-5 text-brand-forest" /> {isHi ? "विशेषज्ञ से पूछें" : "Ask an Expert"}</h2>
                  <p className="text-sm text-ink-muted">
                    {isHi
                      ? "प्रमाणित कृषि विशेषज्ञों से फसल-विशिष्ट प्रश्न पूछने के लिए लॉगिन करें।"
                      : "Sign in to ask verified agronomists crop-specific questions and receive evidence-backed responses."}
                  </p>
                  <Link
                    href="/login?next=/advisory"
                    className="inline-flex min-h-[42px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
                  >
                    {isHi ? "प्रश्न पूछने हेतु लॉगिन करें" : "Sign In to Ask"}
                  </Link>
                </div>
              )}

              <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 lg:col-span-6">
                <h2 className="flex items-center gap-2 text-lg font-bold"><GraduationCap className="h-5 w-5 text-brand-forest" /> {isHi ? "प्रशिक्षण व वेबिनार" : "Training & Webinars"}</h2>
                {data.sessions.map((s) => (
                  <div key={s.id} className="rounded-2xl border border-border p-4 text-sm">
                    <span className="rounded-full bg-brand-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-forest">{s.topic} • {s.mode}</span>
                    <h3 className="mt-2 font-semibold text-ink">{locale === "hi" ? s.titleHi : s.titleEn}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                      <CalendarDays className="h-3.5 w-3.5" /> {s.date} • {s.host}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {isHi ? "शैक्षिक सत्र — किसी उत्पाद का प्रचार नहीं।" : "Educational session — no commercial product endorsement."}
                    </p>
                    {isLoggedIn ? (
                      <button
                        type="button"
                        disabled={s.registered}
                        onClick={() => registerSession(s.id)}
                        className="mt-3 min-h-[38px] rounded-full bg-brand-forest px-5 text-xs font-semibold text-white disabled:bg-status-healthy"
                      >
                        {s.registered ? "Registered ✓" : "Register Free"}
                      </button>
                    ) : (
                      <Link
                        href="/login?next=/advisory"
                        className="mt-3 inline-flex min-h-[38px] items-center rounded-full border border-brand-forest px-5 text-xs font-semibold text-brand-forest hover:bg-brand-sage-soft"
                      >
                        {isHi ? "पंजीकरण हेतु लॉगिन करें" : "Sign in to Register"}
                      </Link>
                    )}
                  </div>
                ))}
              </section>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

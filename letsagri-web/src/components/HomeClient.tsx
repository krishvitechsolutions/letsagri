"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Camera,
  CloudSun,
  MessageSquareText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Store,
  Users,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { AgriChatWidget, triggerOpenAgriChat } from "./AgriChatWidget";
import { useApp } from "./AppProviders";
import { UI_COPY } from "@/lib/i18n";
import { getCurrentIndianCropSeason } from "@/lib/ai-chat-policy";
import type { Article, FaqItem } from "@/lib/types";

const PILOT_CROPS = [
  {
    id: "wheat",
    en: "Wheat",
    hi: "गेहूं",
    seasonEn: "Rabi",
    seasonHi: "रबी",
    stageEn: "Crown Root & Tillering Focus",
    stageHi: "जड़ विकास व कल्ले निकलने का चरण",
    tipEn: "Inspect topsoil moisture at 5–7 cm depth early morning before irrigation; watch lower leaves for early yellowing.",
    tipHi: "सिंचाई से पहले सुबह 5–7 सेमी गहराई पर नमी जांचें और निचली पत्तियों के पीलेपन पर नज़र रखें।",
  },
  {
    id: "rice",
    en: "Rice",
    hi: "धान",
    seasonEn: "Kharif",
    seasonHi: "खरीफ",
    stageEn: "Vegetative & Panicle Readiness",
    stageHi: "वानस्पतिक विकास व बाली तैयारी",
    tipEn: "Maintain balanced alternate wetting and drying where feasible, and capture clear underside photos if spots appear.",
    tipHi: "जहां संभव हो संतुलित नमी प्रबंधन अपनाएं और धब्बे दिखने पर पत्ती के नीचे की स्पष्ट फ़ोटो लें।",
  },
  {
    id: "cotton",
    en: "Cotton",
    hi: "कपास",
    seasonEn: "Kharif",
    seasonHi: "खरीफ",
    stageEn: "Canopy & Boll Scouting",
    stageHi: "कैनोपी व टिंडा निरीक्षण",
    tipEn: "Scout inner leaves weekly in morning daylight rather than spraying preventively without expert review.",
    tipHi: "बिना विशेषज्ञ सलाह छिड़काव के बजाय सप्ताह में एक बार सुबह की रोशनी में पत्तियों की जांच करें।",
  },
  {
    id: "tomato",
    en: "Tomato",
    hi: "टमाटर",
    seasonEn: "Seasonal",
    seasonHi: "मौसमी",
    stageEn: "Flowering & Moisture Consistency",
    stageHi: "फूल अवस्था व संतुलित नमी",
    tipEn: "Mulch around rows to steady moisture and avoid wetting foliage late in the evening.",
    tipHi: "संतुलित नमी हेतु मल्चिंग अपनाएं और शाम देर पत्तियों को गीला करने से बचें।",
  },
] as const;

export function HomeClient({
  initialArticles,
  initialFaqs,
}: {
  initialArticles: Article[];
  initialFaqs: FaqItem[];
}) {
  const { locale, siteConfig } = useApp();
  const isHi = locale === "hi";
  const copy = UI_COPY[locale];
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [activeCropId, setActiveCropId] = useState<(typeof PILOT_CROPS)[number]["id"]>("wheat");
  const hasSwitchedLocale = useRef(false);

  const currentSeason = getCurrentIndianCropSeason(new Date().getMonth());
  const activeCrop = PILOT_CROPS.find((c) => c.id === activeCropId) ?? PILOT_CROPS[0];

  useEffect(() => {
    if (locale === "en" && !hasSwitchedLocale.current) return;
    hasSwitchedLocale.current = true;
    let active = true;
    fetch(`/api/cms?locale=${locale}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setArticles(data.articles ?? []);
        setFaqs(data.faqs ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [locale]);

  const services = [
    {
      icon: CalendarClock,
      title: isHi ? "फसल कैलेंडर व रिमाइंडर" : "Crop Calendar & Reminders",
      desc: isHi
        ? "बुवाई व फसल अवस्था के अनुसार व्यावहारिक कार्य अनुसूची।"
        : "Stage-by-stage crop activities and configurable field reminders.",
      href: "/dashboard",
    },
    {
      icon: CloudSun,
      title: isHi ? "मौसम-आधारित जानकारी" : "Weather-Aware Insights",
      desc: isHi
        ? "स्रोत व समय-स्टैम्प के साथ सतर्क मौसम पूर्वानुमान सूचनाएं।"
        : "Forecast snapshots with visible source, freshness, and cautious alerts.",
      href: "/dashboard",
    },
    {
      icon: Store,
      title: isHi ? "कृषि बाज़ार (सीधी पूछताछ)" : "Marketplace Enquiries",
      desc: isHi
        ? "किसान उपज व स्वीकृत इनपुट की लिस्टिंग और सीधी बातचीत।"
        : "Farmer produce & approved input listings with direct buyer–seller enquiries.",
      href: "/marketplace",
    },
    {
      icon: Users,
      title: isHi ? "किसान समुदाय" : "Farmer Communities",
      desc: isHi
        ? "फ़सल व भाषा के आधार पर सार्वजनिक व निजी किसान समूह।"
        : "Public, private & invite-only groups moderated for trust and safety.",
      href: "/communities",
    },
    {
      icon: ShieldCheck,
      title: isHi ? "प्रमाणित विशेषज्ञ नेटवर्क" : "Verified Expert Advisory",
      desc: isHi
        ? "संदर्भ-युक्त मार्गदर्शन व AI स्कैन मामलों की विशेषज्ञ समीक्षा।"
        : "Qualification-reviewed agronomists for complex questions & AI escalation.",
      href: "/advisory",
    },
    {
      icon: BookOpen,
      title: isHi ? "सीख और प्रशिक्षण" : "Learning & Training",
      desc: isHi
        ? "समीक्षित लेख, वीडियो व टिकाऊ कृषि संसाधन (CMS-संचालित)।"
        : "Agronomist-reviewed guides, videos & training managed via Admin CMS.",
      href: "/knowledge",
    },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar overlay />

      {/* Futuristic Full-Bleed Hero with Ambient Glow & Quick Command Bar */}
      <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden px-4 pt-28 pb-16 text-white">
        <Image
          src="/images/hero-farm.jpg"
          alt="Sunlit green Indian agricultural fields with distant mountains"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/60 via-brand-deep/45 to-brand-deep/85"
        />
        <div aria-hidden="true" className="ambient-grid pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
            <span className="glass-dark inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-xs font-medium sm:text-sm">
              <Star className="h-3.5 w-3.5 fill-brand-lime text-brand-lime" aria-hidden="true" />
              <span>{siteConfig.ratingText}</span>
            </span>
            <span className="glass-dark inline-flex items-center gap-1.5 rounded-full border border-brand-lime/40 px-3.5 py-1.5 text-xs font-semibold text-brand-lime">
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isHi ? currentSeason.hi : currentSeason.en}</span>
            </span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
            <span className="block">{copy.hero.headlineTop}</span>
            <span className="block bg-gradient-to-r from-white via-brand-lime to-white bg-clip-text text-transparent">
              {copy.hero.headlineBottom}
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-base text-white/90 sm:text-lg">
            {copy.hero.subheadline}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => triggerOpenAgriChat()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-lime px-7 py-3 text-sm font-semibold text-brand-deep shadow-[0_10px_30px_rgba(215,242,90,0.35)] transition hover:-translate-y-0.5 hover:brightness-95"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? "AgriAI से पूछें" : "Ask AgriAI"}</span>
            </button>
            <Link
              href="/marketplace"
              className="glass-dark inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/25 px-7 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-brand-lime/70"
            >
              <span>{copy.hero.secondaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Interactive Quick-Action Command Bar */}
          <div className="glass-dark mt-8 grid w-full max-w-3xl grid-cols-2 gap-2 rounded-3xl border border-white/15 p-2 text-left sm:grid-cols-4">
            <button
              type="button"
              onClick={() => triggerOpenAgriChat(isHi ? "मिट्टी की नमी कैसे बचाएं?" : "How to conserve soil moisture?")}
              className="flex min-h-[48px] items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
            >
              <MessageSquareText className="h-4 w-4 shrink-0 text-brand-lime" aria-hidden="true" />
              <span>{isHi ? "नमी सुझाव" : "Soil Tips"}</span>
            </button>
            <a
              href="#crop-explorer"
              className="flex min-h-[48px] items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
            >
              <Sprout className="h-4 w-4 shrink-0 text-brand-lime" aria-hidden="true" />
              <span>{isHi ? "फ़सल सीज़न" : "Crop Explorer"}</span>
            </a>
            <Link
              href="/marketplace"
              className="flex min-h-[48px] items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
            >
              <Store className="h-4 w-4 shrink-0 text-brand-lime" aria-hidden="true" />
              <span>{isHi ? "स्थानीय बाज़ार" : "Local Market"}</span>
            </Link>
            <Link
              href="/crop-scan"
              className="flex min-h-[48px] items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
            >
              <Camera className="h-4 w-4 shrink-0 text-brand-lime" aria-hidden="true" />
              <span>{isHi ? "मोबाइल स्कैन" : "Mobile Scan"}</span>
            </Link>
          </div>
        </div>

        {/* Bottom corner glass pills */}
        <div className="pointer-events-none absolute inset-x-4 bottom-6 z-10 mx-auto hidden max-w-6xl items-center justify-between sm:flex">
          <div className="glass-dark inline-flex items-center gap-3 rounded-full border border-white/20 px-4 py-2 text-sm font-medium">
            <div className="flex -space-x-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white bg-brand-forest text-[10px] font-bold">
                RK
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white bg-brand-sage text-[10px] font-bold text-brand-deep">
                AP
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white bg-brand-lime text-[10px] font-bold text-brand-deep">
                SD
              </span>
            </div>
            <span>{siteConfig.userCountText}</span>
          </div>

          <a
            href="#services"
            className="glass-dark pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
          >
            <span>{copy.hero.scrollNow}</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Interactive Live Season Pulse & Crop Explorer */}
      <section id="crop-explorer" className="mx-auto max-w-6xl px-4 pt-14 pb-4 sm:px-6">
        <div className="overflow-hidden rounded-[2rem] border border-brand-sage/40 bg-brand-deep p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime/15 px-3 py-1 text-xs font-semibold text-brand-lime">
                <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? `${currentSeason.hi} • प्रमुख: ${currentSeason.cropsHi}` : `${currentSeason.en} • Focus: ${currentSeason.cropsEn}`}
              </span>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold sm:text-3xl">
                {isHi ? "पायलट फ़सल एक्सप्लोरर" : "Interactive Crop Explorer"}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label={isHi ? "फ़सल चुनें" : "Select pilot crop"}>
              {PILOT_CROPS.map((crop) => {
                const selected = crop.id === activeCropId;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCropId(crop.id)}
                    className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                      selected
                        ? "bg-brand-lime text-brand-deep"
                        : "border border-white/20 bg-white/5 text-white/85 hover:bg-white/15"
                    }`}
                  >
                    {isHi ? crop.hi : crop.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-3xl border border-white/15 bg-white/5 p-5 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-8">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-lime">
                {isHi ? `${activeCrop.hi} • ${activeCrop.seasonHi}` : `${activeCrop.en} • ${activeCrop.seasonEn}`}
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                {isHi ? activeCrop.stageHi : activeCrop.stageEn}
              </h3>
              <p className="mt-1.5 text-sm text-white/80">
                {isHi ? activeCrop.tipHi : activeCrop.tipEn}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-4 sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  triggerOpenAgriChat(
                    isHi
                      ? `${activeCrop.hi} के लिए मिट्टी की नमी और देखभाल के सुझाव बताएं`
                      : `Tips for ${activeCrop.en} soil moisture and field scouting?`
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-lime px-4 text-xs font-semibold text-brand-deep transition hover:brightness-95"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? "AI से पूछें" : "Ask AgriAI"}
              </button>
              <Link
                href="/crop-scan"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-semibold text-white hover:bg-white/10"
              >
                {isHi ? "मोबाइल ऐप" : "Mobile App"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-2 sm:px-6">
        <div className="grid gap-4 rounded-3xl border border-border bg-surface p-6 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: isHi ? "2 मिनट में जुड़ें" : "Sign up in 2 minutes",
              desc: isHi ? "फ़ोन या ईमेल OTP से सुरक्षित पंजीकरण।" : "Quick phone or email OTP onboarding — free to browse and learn.",
            },
            {
              step: "2",
              title: isHi ? "फ़सल ट्रैक व जांच करें" : "Track crops & leaf checks",
              desc: isHi ? "स्टेज रिमाइंडर, मौसम सूचनाएं और प्रारंभिक AI अवलोकन पाएं।" : "Stage reminders, cautious weather cues, and preliminary leaf checks.",
            },
            {
              step: "3",
              title: isHi ? "विशेषज्ञ व खरीदारों से जुड़ें" : "Connect with experts & buyers",
              desc: isHi ? "प्रमाणित विशेषज्ञ सलाह और सीधी बाज़ार पूछताछ — बिना कमीशन।" : "Ask credential-reviewed agronomists or contact sellers directly.",
            },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-sage-soft text-sm font-bold text-brand-forest">
                {item.step}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-0.5 text-xs text-ink-muted">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services Bento Grid */}
      <section id="services" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {copy.servicesTitle}
          </h2>
          <p className="mt-3 text-base text-ink-muted">{copy.servicesSubtitle}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group rounded-3xl border border-border bg-surface p-6 transition hover:-translate-y-0.5 hover:border-brand-forest/45 hover:shadow-[0_14px_36px_rgba(28,107,55,0.09)]"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-sage-soft text-brand-forest transition group-hover:bg-brand-deep group-hover:text-brand-lime">
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Mobile App & AI Crop Scan Showcase */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-brand-sage/35 bg-gradient-to-br from-surface via-surface to-brand-sage-soft/60 p-6 sm:p-10 lg:grid-cols-2">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {isHi ? "केवल मोबाइल ऐप • Android-प्रथम" : "Mobile App Only • Android-First"}
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {copy.mobileSection.title}
            </h2>
            <p className="text-sm text-ink-muted sm:text-base">{copy.mobileSection.body}</p>
            <div className="rounded-2xl border border-status-warn/30 bg-amber-50 p-4 text-xs text-amber-950">
              <strong className="inline-flex items-center gap-1 font-semibold">
                <Sparkles className="h-3.5 w-3.5" /> {isHi ? "AI सुरक्षा नियम:" : "AI Safety Guardrail:"}
              </strong>{" "}
              {copy.mobileSection.disclaimer}
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => triggerOpenAgriChat()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-semibold text-brand-lime transition hover:-translate-y-0.5"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isHi ? "लाइव AgriAI चैट खोलें" : "Open Live AgriAI Chat"}
              </button>
              <Link
                href="/crop-scan"
                className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-canvas"
              >
                {isHi ? "मोबाइल ऐप विवरण" : "Mobile App Details"}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-[2.2rem] border-8 border-brand-deep bg-brand-deep shadow-2xl">
            <div className="relative aspect-[4/5] w-full">
              <Image
                src="/images/crop-leaf-scan.jpg"
                alt="Close-up plant leaf photo demonstrating guided crop scan framing"
                fill
                className="object-cover"
              />
              <div className="absolute inset-6 rounded-2xl border-2 border-brand-lime/80" />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/75 p-3.5 text-white backdrop-blur-md">
                <p className="text-[11px] font-medium text-brand-lime">
                  {isHi ? "प्रारंभिक अवलोकन (पायलट)" : "Preliminary Observation (Pilot)"}
                </p>
                <p className="text-sm font-semibold">
                  {isHi ? "पत्ती में शुरुआती तनाव की संभावना" : "Possible Early Leaf Stress"}
                </p>
                <p className="mt-1 text-[11px] text-white/75 tabular-nums">
                  {isHi
                    ? "उदाहरण चित्र (विश्वास स्तर: 74%) — यह वास्तविक जांच नहीं है"
                    : "Example illustration (Confidence: 74%) — not a live diagnosis"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest CMS Articles + FAQs */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-ink">
              {isHi ? "प्रमुख कृषि लेख" : "Knowledge Highlights"}
            </h2>
            <Link href="/knowledge" className="text-sm font-semibold text-brand-forest hover:underline">
              {isHi ? "सभी देखें →" : "View all →"}
            </Link>
          </div>
          <div className="space-y-4">
            {articles.slice(0, 3).map((article) => (
              <article key={article.id} className="rounded-3xl border border-border bg-surface p-5">
                <span className="text-xs font-semibold text-brand-forest">{article.category}</span>
                <h3 className="mt-1 font-semibold text-ink">{article.title}</h3>
                <p className="mt-1.5 text-sm text-ink-muted">{article.summary}</p>
              </article>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-5 text-2xl font-bold text-ink">{copy.faqTitle}</h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.id}
                className="group rounded-3xl border border-border bg-surface p-5 open:border-brand-forest/35"
              >
                <summary className="cursor-pointer font-semibold text-ink">{faq.question}</summary>
                <p className="mt-2.5 text-sm text-ink-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <AgriChatWidget />
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CloudSun,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { useApp } from "./AppProviders";
import { UI_COPY } from "@/lib/i18n";
import type { Article, FaqItem } from "@/lib/types";

export function HomeClient({
  initialArticles,
  initialFaqs,
}: {
  initialArticles: Article[];
  initialFaqs: FaqItem[];
}) {
  const { locale, siteConfig } = useApp();
  const copy = UI_COPY[locale];
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const hasSwitchedLocale = useRef(false);

  useEffect(() => {
    // Avoid redundant /api/cms?locale=en fetch on initial mount when SSR already supplied English data.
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
      title: locale === "hi" ? "फसल कैलेंडर व रिमाइंडर" : "Crop Calendar & Reminders",
      desc:
        locale === "hi"
          ? "बुवाई व फसल अवस्था के अनुसार व्यावहारिक कार्य अनुसूची।"
          : "Stage-by-stage crop activities and configurable field reminders.",
      href: "/dashboard",
    },
    {
      icon: CloudSun,
      title: locale === "hi" ? "मौसम-आधारित जानकारी" : "Weather-Aware Insights",
      desc:
        locale === "hi"
          ? "स्रोत व समय-स्टैम्प के साथ सतर्क मौसम पूर्वानुमान सूचनाएं।"
          : "Forecast snapshots with visible source, freshness, and cautious alerts.",
      href: "/dashboard",
    },
    {
      icon: Store,
      title: locale === "hi" ? "कृषि बाज़ार (सीधी पूछताछ)" : "Marketplace Enquiries",
      desc:
        locale === "hi"
          ? "किसान उपज व स्वीकृत इनपुट की लिस्टिंग और सीधी बातचीत।"
          : "Farmer produce & approved input listings with direct buyer–seller enquiries.",
      href: "/marketplace",
    },
    {
      icon: Users,
      title: locale === "hi" ? "किसान समुदाय" : "Farmer Communities",
      desc:
        locale === "hi"
          ? "फ़सल व भाषा के आधार पर सार्वजनिक व निजी किसान समूह।"
          : "Public, private & invite-only groups moderated for trust and safety.",
      href: "/communities",
    },
    {
      icon: ShieldCheck,
      title: locale === "hi" ? "प्रमाणित विशेषज्ञ नेटवर्क" : "Verified Expert Advisory",
      desc:
        locale === "hi"
          ? "संदर्भ-युक्त मार्गदर्शन व AI स्कैन मामलों की विशेषज्ञ समीक्षा।"
          : "Qualification-reviewed agronomists for complex questions & AI escalation.",
      href: "/advisory",
    },
    {
      icon: BookOpen,
      title: locale === "hi" ? "सीख और प्रशिक्षण" : "Learning & Training",
      desc:
        locale === "hi"
          ? "समीक्षित लेख, वीडियो व टिकाऊ कृषि संसाधन (CMS-संचालित)।"
          : "Agronomist-reviewed guides, videos & training managed via Admin CMS.",
      href: "/knowledge",
    },
  ];

  return (
    <div className="min-h-screen">
      <Navbar overlay />

      {/* Full-bleed Hero inspired by docs/home_page.jpg */}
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
          className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/60"
        />

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-sm font-medium backdrop-blur-md">
            <Star className="h-4 w-4 fill-brand-lime text-brand-lime" aria-hidden="true" />
            <span>{siteConfig.ratingText}</span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl md:text-6xl">
            <span className="block">{copy.hero.headlineTop}</span>
            <span className="block">{copy.hero.headlineBottom}</span>
          </h1>

          <p className="mt-5 max-w-2xl text-base text-white/90 sm:text-lg">
            {copy.hero.subheadline}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-lime px-7 py-3 text-sm font-semibold text-brand-deep shadow-lg transition hover:brightness-95"
            >
              <span>{copy.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-deep/90 px-7 py-3 text-sm font-semibold text-white border border-white/20 transition hover:bg-brand-deep"
            >
              {copy.hero.secondaryCta}
            </Link>
          </div>
        </div>

        {/* Bottom corner glass pills matching home_page.jpg (with typo fixed to Scroll Now) */}
        <div className="pointer-events-none absolute inset-x-4 bottom-6 z-10 mx-auto hidden max-w-6xl items-center justify-between sm:flex">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-black/30 px-4 py-2 text-sm font-medium backdrop-blur-md">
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
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-black/45"
          >
            <span>{copy.hero.scrollNow}</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-2 sm:px-6">
        <div className="grid gap-4 rounded-3xl border border-border bg-surface p-6 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: locale === "hi" ? "2 मिनट में जुड़ें" : "Sign up in 2 minutes",
              desc: locale === "hi" ? "फ़ोन या ईमेल OTP से सुरक्षित पंजीकरण।" : "Quick phone or email OTP onboarding — free to browse and learn.",
            },
            {
              step: "2",
              title: locale === "hi" ? "फ़सल ट्रैक व जांच करें" : "Track crops & leaf checks",
              desc: locale === "hi" ? "स्टेज रिमाइंडर, मौसम सूचनाएं और प्रारंभिक AI अवलोकन पाएं।" : "Stage reminders, cautious weather cues, and preliminary leaf checks.",
            },
            {
              step: "3",
              title: locale === "hi" ? "विशेषज्ञ व खरीदारों से जुड़ें" : "Connect with experts & buyers",
              desc: locale === "hi" ? "प्रमाणित विशेषज्ञ सलाह और सीधी बाज़ार पूछताछ — बिना कमीशन।" : "Ask credential-reviewed agronomists or contact sellers directly.",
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
      <section id="services" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
              className="group rounded-3xl border border-border bg-surface p-6 transition hover:border-brand-forest/40 hover:shadow-md"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-sage-soft text-brand-forest transition group-hover:bg-brand-forest group-hover:text-white">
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
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-border bg-surface p-6 sm:p-10 lg:grid-cols-2">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.mobileSection.badge}
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {copy.mobileSection.title}
            </h2>
            <p className="text-sm text-ink-muted sm:text-base">{copy.mobileSection.body}</p>
            <div className="rounded-2xl border border-status-warn/30 bg-amber-50 p-4 text-xs text-amber-950">
              <strong className="inline-flex items-center gap-1 font-semibold">
                <Sparkles className="h-3.5 w-3.5" /> {locale === "hi" ? "AI सुरक्षा नियम:" : "AI Safety Guardrail:"}
              </strong>{" "}
              {copy.mobileSection.disclaimer}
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
              <div className="absolute inset-6 rounded-2xl border-2 border-white/80" />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/75 p-3.5 text-white backdrop-blur-md">
                <p className="text-[11px] font-medium text-brand-lime">
                  {locale === "hi" ? "प्रारंभिक अवलोकन (पायलट)" : "Preliminary Observation (Pilot)"}
                </p>
                <p className="text-sm font-semibold">
                  {locale === "hi" ? "पत्ती में शुरुआती तनाव की संभावना" : "Possible Early Leaf Stress"}
                </p>
                <p className="mt-1 text-[11px] text-white/75 tabular-nums">
                  {locale === "hi"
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
              {locale === "hi" ? "प्रमुख कृषि लेख" : "Knowledge Highlights"}
            </h2>
            <Link href="/knowledge" className="text-sm font-semibold text-brand-forest hover:underline">
              {locale === "hi" ? "सभी देखें →" : "View all →"}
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
    </div>
  );
}

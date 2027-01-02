"use client";

import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { Article, FaqItem } from "@/lib/types";

export default function KnowledgePage() {
  const { locale } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loadedLocale, setLoadedLocale] = useState<string | null>(null);
  const loading = loadedLocale !== locale;

  useEffect(() => {
    let active = true;
    fetch(`/api/cms?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setArticles(data.articles ?? []);
        setFaqs(data.faqs ?? []);
        setLoadedLocale(locale);
      })
      .catch(() => {
        if (active) setLoadedLocale(locale);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            <BookOpen className="h-3.5 w-3.5" /> CMS-Managed Learning Center
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">
            {locale === "hi" ? "कृषि ज्ञान और प्रशिक्षण" : "Agriculture Knowledge & Training"}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {locale === "hi"
              ? "समीक्षित लेख व अक्सर पूछे जाने वाले प्रश्न (एडमिन CMS द्वारा संचालित)।"
              : "Evidence-led guides and FAQs managed dynamically through the Admin CMS."}
          </p>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl bg-border/50" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-3xl border border-border bg-surface p-8 text-center text-sm text-ink-muted">
            {locale === "hi"
              ? "इस भाषा के लिए अभी कोई प्रकाशित लेख उपलब्ध नहीं है।"
              : "No published articles are available for this language yet."}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {articles.map((article) => (
              <article key={article.id} className="flex flex-col rounded-3xl border border-border bg-surface p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
                    {article.category}
                  </span>
                  {article.reviewedBy && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-status-healthy">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {article.reviewedBy}
                    </span>
                  )}
                </div>
                <h2 className="mt-4 text-lg font-bold text-ink">{article.title}</h2>
                <p className="mt-2 text-sm text-ink-muted">{article.summary}</p>
                <p className="mt-3 text-sm text-ink/90">{article.body}</p>
                {article.sourceReference && (
                  <p className="mt-auto pt-4 text-xs text-ink-muted">
                    {locale === "hi" ? "स्रोत" : "Source"}: {article.sourceReference} •{" "}
                    {locale === "hi" ? "समीक्षित" : "Reviewed"}: {article.updatedAt.slice(0, 10)}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold text-ink">
            {locale === "hi" ? "अक्सर पूछे जाने वाले प्रश्न" : "FAQs"}
          </h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.id} className="rounded-3xl border border-border bg-surface p-5">
                <h3 className="font-semibold text-ink">{faq.question}</h3>
                <p className="mt-1.5 text-sm text-ink-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

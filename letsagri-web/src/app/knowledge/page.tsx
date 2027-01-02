"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Clock, Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { Article, FaqItem } from "@/lib/types";

function estimateReadMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export default function KnowledgePage() {
  const { locale } = useApp();
  const isHi = locale === "hi";
  const [articles, setArticles] = useState<Article[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loadedLocale, setLoadedLocale] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const loading = loadedLocale !== locale;

  useEffect(() => {
    let active = true;
    fetch(`/api/cms?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setArticles(data.articles ?? []);
        setFaqs(data.faqs ?? []);
        setSelectedCategory("all");
        setLoadedLocale(locale);
      })
      .catch(() => {
        if (active) setLoadedLocale(locale);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [articles]);

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (selectedCategory !== "all" && a.category !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [articles, selectedCategory, search]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />{" "}
            {isHi ? "समीक्षित कृषि ज्ञान केंद्र" : "CMS-Managed Learning Center"}
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">
            {isHi ? "कृषि ज्ञान और प्रशिक्षण" : "Agriculture Knowledge & Training"}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {isHi
              ? "समीक्षित लेख व अक्सर पूछे जाने वाले प्रश्न (एडमिन CMS द्वारा संचालित)।"
              : "Evidence-led guides and FAQs managed dynamically through the Admin CMS."}
          </p>
        </div>

        {/* Search & Dynamic Category Pills */}
        {!loading && articles.length > 0 && (
          <div className="mb-6 space-y-3">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                aria-label={isHi ? "लेख खोजें" : "Search guides and articles"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isHi ? "विषय या लेख खोजें..." : "Search guides or topics..."}
                className="min-h-[44px] w-full rounded-full border border-border bg-surface pl-11 pr-4 text-sm outline-none focus:border-brand-forest"
              />
            </div>

            {categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition ${
                    selectedCategory === "all"
                      ? "bg-brand-forest text-white"
                      : "border border-border bg-surface text-ink-muted hover:border-brand-forest/40"
                  }`}
                >
                  {isHi ? "सभी विषय" : "All Topics"}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition ${
                      selectedCategory === cat
                        ? "bg-brand-forest text-white"
                        : "border border-border bg-surface text-ink-muted hover:border-brand-forest/40"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl bg-border/50" />
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="space-y-3 rounded-3xl border border-border bg-surface p-8 text-center text-sm text-ink-muted">
            <p>
              {isHi
                ? "इस खोज या भाषा के लिए कोई प्रकाशित लेख नहीं मिला।"
                : "No published articles match your current filter."}
            </p>
            {(search.trim() || selectedCategory !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("all");
                }}
                className="inline-flex min-h-[38px] items-center rounded-full border border-border px-4 text-xs font-semibold text-ink hover:bg-canvas"
              >
                {isHi ? "फ़िल्टर हटाएं" : "Clear filters"}
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredArticles.map((article) => (
              <article key={article.id} className="flex flex-col rounded-3xl border border-border bg-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {estimateReadMinutes(article.body)} {isHi ? "मिनट" : "min read"}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-ink">{article.title}</h2>
                <p className="mt-2 text-sm text-ink-muted">{article.summary}</p>
                <p className="mt-3 text-sm text-ink/90">{article.body}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-ink-muted">
                  {article.reviewedBy && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-status-healthy">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> {article.reviewedBy}
                    </span>
                  )}
                  {article.sourceReference && (
                    <span>
                      {isHi ? "स्रोत" : "Source"}: {article.sourceReference} •{" "}
                      {isHi ? "समीक्षित" : "Reviewed"}: {article.updatedAt.slice(0, 10)}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold text-ink">
            {isHi ? "अक्सर पूछे जाने वाले प्रश्न" : "FAQs"}
          </h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details key={faq.id} className="rounded-3xl border border-border bg-surface p-5 open:border-brand-forest/35">
                <summary className="cursor-pointer font-semibold text-ink">{faq.question}</summary>
                <p className="mt-2 text-sm text-ink-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

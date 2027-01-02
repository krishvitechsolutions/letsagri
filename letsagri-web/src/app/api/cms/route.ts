import { NextRequest } from "next/server";
import {
  backendErrorResponse,
  backendJsonResponse,
  extractCorrelationId,
  fetchBackendJson,
  shouldFallbackToPreview,
} from "@/lib/backend-client";
import { getLocalCms } from "@/lib/cms-store";
import type { Article, FaqItem, Locale, ProductCategory, SiteConfig } from "@/lib/types";

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const localeParam = req.nextUrl.searchParams.get("locale");
  const locale: Locale = localeParam === "hi" ? "hi" : "en";

  const [configRes, catsRes, articlesRes, faqsRes] = await Promise.all([
    fetchBackendJson<SiteConfig>("/public/site-config", { correlationId }),
    fetchBackendJson<ProductCategory[]>("/public/categories", { correlationId }),
    fetchBackendJson<{ items?: Article[] }>(`/public/articles?locale=${locale}`, { correlationId }),
    fetchBackendJson<FaqItem[]>(`/public/faqs?locale=${locale}`, { correlationId }),
  ]);

  if (configRes.ok && catsRes.ok && articlesRes.ok && faqsRes.ok) {
    return backendJsonResponse(
      {
        source: "spring-boot" as const,
        siteConfig: configRes.data,
        categories: catsRes.data,
        articles: articlesRes.data.items ?? [],
        faqs: faqsRes.data,
      },
      { source: "spring-boot", correlationId }
    );
  }

  const firstFailure = !configRes.ok
    ? configRes
    : !catsRes.ok
      ? catsRes
      : !articlesRes.ok
        ? articlesRes
        : !faqsRes.ok
          ? faqsRes
          : null;

  if (firstFailure && !shouldFallbackToPreview(firstFailure.reason)) {
    return backendErrorResponse(firstFailure, correlationId);
  }

  const state = getLocalCms();
  return backendJsonResponse(
    {
      source: "preview-fallback" as const,
      siteConfig: state.siteConfig,
      categories: state.categories
        .filter((c) => c.active)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      articles: state.articles.filter((a) => a.status === "PUBLISHED" && a.locale === locale),
      faqs: state.faqs
        .filter((f) => f.locale === locale)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    },
    { source: "preview-fallback", correlationId }
  );
}

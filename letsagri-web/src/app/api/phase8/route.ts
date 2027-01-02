import { NextRequest, NextResponse } from "next/server";
import {
  backendErrorResponse,
  backendJsonResponse,
  extractBearerToken,
  extractCorrelationId,
  fetchBackendJson,
  requireAuthToken,
  shouldFallbackToPreview,
  verifySameOrigin,
} from "@/lib/backend-client";
import { getLocalCms } from "@/lib/cms-store";
import { getPhase2State } from "@/lib/phase2-store";
import { getPhase4State } from "@/lib/phase4-store";

interface LangEntry {
  code: string;
  displayName: string;
  nativeName: string;
  status: "LIVE" | "REVIEW" | "PLANNED";
  coveragePct: number;
  fallbackCode: string;
}

interface BackendAnalyticsSummary {
  totalUsers?: number;
  totalFarms?: number;
  totalCommunities?: number;
  openModerationReports?: number;
  totalBuyerEnquiries?: number;
  liveLanguages?: number;
}

const g = globalThis as unknown as { __letsagriLanguages?: LangEntry[] };
if (!g.__letsagriLanguages) {
  g.__letsagriLanguages = [
    { code: "en", displayName: "English", nativeName: "English", status: "LIVE", coveragePct: 100, fallbackCode: "en" },
    { code: "hi", displayName: "Hindi", nativeName: "हिन्दी", status: "LIVE", coveragePct: 100, fallbackCode: "en" },
    { code: "mr", displayName: "Marathi", nativeName: "मराठी", status: "REVIEW", coveragePct: 45, fallbackCode: "hi" },
    { code: "pa", displayName: "Punjabi", nativeName: "ਪੰਜਾਬੀ", status: "PLANNED", coveragePct: 10, fallbackCode: "hi" },
    { code: "gu", displayName: "Gujarati", nativeName: "ગુજરાતી", status: "PLANNED", coveragePct: 10, fallbackCode: "hi" },
    { code: "ta", displayName: "Tamil", nativeName: "தமிழ்", status: "PLANNED", coveragePct: 0, fallbackCode: "en" },
    { code: "te", displayName: "Telugu", nativeName: "తెలుగు", status: "PLANNED", coveragePct: 0, fallbackCode: "en" },
  ];
}

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);
  const cms = getLocalCms();
  const p2 = getPhase2State();
  const p4 = getPhase4State();

  const langRes = await fetchBackendJson<LangEntry[]>("/public/languages", { correlationId });
  if (langRes.ok) {
    let kpis = {
      totalAccounts: p2.accounts.length,
      totalFarms: p2.farms.length,
      activeCommunities: p4.communities.length,
      openReports: p4.reports.filter((r) => r.status === "OPEN").length,
      categories: cms.categories.length,
      articles: cms.articles.length,
      enquiries: cms.enquiries.length,
      liveLanguages: langRes.data.filter((l) => l.status === "LIVE").length,
    };

    if (bearerToken) {
      const summaryRes = await fetchBackendJson<BackendAnalyticsSummary>("/admin/analytics/summary", {
        bearerToken,
        correlationId,
      });
      if (!summaryRes.ok && !shouldFallbackToPreview(summaryRes.reason)) {
        return backendErrorResponse(summaryRes, correlationId);
      }
      if (summaryRes.ok) {
        kpis = {
          ...kpis,
          totalAccounts: summaryRes.data.totalUsers ?? kpis.totalAccounts,
          totalFarms: summaryRes.data.totalFarms ?? kpis.totalFarms,
          activeCommunities: summaryRes.data.totalCommunities ?? kpis.activeCommunities,
          openReports: summaryRes.data.openModerationReports ?? kpis.openReports,
          enquiries: summaryRes.data.totalBuyerEnquiries ?? kpis.enquiries,
          liveLanguages: summaryRes.data.liveLanguages ?? kpis.liveLanguages,
        };
      }
    }

    return backendJsonResponse(
      { languages: langRes.data, kpis },
      { source: "spring-boot", correlationId, isPrivate: Boolean(bearerToken) }
    );
  }
  if (!shouldFallbackToPreview(langRes.reason)) {
    return backendErrorResponse(langRes, correlationId);
  }

  return backendJsonResponse(
    {
      languages: g.__letsagriLanguages!,
      kpis: {
        totalAccounts: p2.accounts.length,
        totalFarms: p2.farms.length,
        activeCommunities: p4.communities.length,
        openReports: p4.reports.filter((r) => r.status === "OPEN").length,
        categories: cms.categories.length,
        articles: cms.articles.length,
        enquiries: cms.enquiries.length,
        liveLanguages: g.__letsagriLanguages!.filter((l) => l.status === "LIVE").length,
      },
    },
    { source: "preview-fallback", correlationId, isPrivate: true }
  );
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const auth = requireAuthToken(req, correlationId);
  if (auth.error) return auth.error;
  const bearerToken = auth.token;
  const body = await req.json();

  if (body.action === "SET_LANG_STATUS") {
    const code = String(body.payload?.code ?? "");
    const status = body.payload?.status as LangEntry["status"];
    const coveragePct = status === "LIVE" ? 100 : Number(body.payload?.coveragePct ?? 45);

    const remote = await fetchBackendJson<LangEntry>(
      `/admin/languages/${encodeURIComponent(code)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, coveragePct }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return GET(req);
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const lang = g.__letsagriLanguages!.find((l) => l.code === code);
    if (!lang) return NextResponse.json({ error: "Language not found" }, { status: 404 });
    lang.status = status;
    if (status === "LIVE") lang.coveragePct = 100;
    getLocalCms().auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: "admin-preview@letsagri.local",
      action: "LANGUAGE_STATUS_UPDATED",
      entityType: "SUPPORTED_LANGUAGE",
      entityId: lang.code,
      summary: `Set ${lang.displayName} (${lang.code}) to ${lang.status}`,
      createdAt: new Date().toISOString(),
    });
  }
  return GET(req);
}

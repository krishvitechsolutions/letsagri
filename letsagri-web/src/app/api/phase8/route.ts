import { NextRequest, NextResponse } from "next/server";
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

export async function GET() {
  const cms = getLocalCms();
  const p2 = getPhase2State();
  const p4 = getPhase4State();
  return NextResponse.json({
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
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (body.action === "SET_LANG_STATUS") {
    const lang = g.__letsagriLanguages!.find((l) => l.code === body.payload?.code);
    if (!lang) return NextResponse.json({ error: "Language not found" }, { status: 404 });
    lang.status = body.payload.status;
    if (body.payload.status === "LIVE") lang.coveragePct = 100;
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
  return GET();
}

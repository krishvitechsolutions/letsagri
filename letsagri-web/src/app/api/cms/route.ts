import { NextRequest, NextResponse } from "next/server";
import { fetchPublicCmsSnapshot } from "@/lib/cms-store";
import type { Locale } from "@/lib/types";

export async function GET(req: NextRequest) {
  const localeParam = req.nextUrl.searchParams.get("locale");
  const locale: Locale = localeParam === "hi" ? "hi" : "en";
  const snapshot = await fetchPublicCmsSnapshot(locale);
  return NextResponse.json(snapshot);
}

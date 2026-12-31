import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MARKETPLACE_PREVIEW_ITEMS, getLocalCms } from "@/lib/cms-store";
import type { MarketplacePreviewItem } from "@/lib/types";

interface ManagedListing extends MarketplacePreviewItem {
  status: "PENDING_REVIEW" | "APPROVED" | "REMOVED";
}

const g = globalThis as unknown as { __letsagriPhase5Listings?: ManagedListing[] };
if (!g.__letsagriPhase5Listings) {
  g.__letsagriPhase5Listings = MARKETPLACE_PREVIEW_ITEMS.map((i) => ({ ...i, status: "APPROVED" }));
}

const CreateListingSchema = z.object({
  categorySlug: z.string().min(2),
  nameEn: z.string().trim().min(3).max(120),
  sellerName: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  priceInr: z.number().positive(),
  unit: z.string().trim().min(1).max(30),
  season: z.enum(["Rabi", "Kharif", "Seasonal"]),
  description: z.string().trim().min(10).max(400),
});

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  const list = g.__letsagriPhase5Listings!;
  return NextResponse.json(includeAll ? list : list.filter((i) => i.status === "APPROVED"));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const list = g.__letsagriPhase5Listings!;
  const cms = getLocalCms();

  if (body.action === "CREATE_LISTING") {
    const parsed = CreateListingSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const created: ManagedListing = {
      id: `m-${crypto.randomUUID().slice(0, 8)}`,
      categorySlug: parsed.data.categorySlug,
      nameEn: parsed.data.nameEn,
      nameHi: parsed.data.nameEn,
      variety: "Pending Review",
      sellerName: parsed.data.sellerName,
      sellerType: "FARMER",
      location: parsed.data.location,
      priceInr: parsed.data.priceInr,
      unit: parsed.data.unit,
      season: parsed.data.season,
      tags: ["Direct Farm"],
      rating: 0,
      ratingsCount: 0,
      description: parsed.data.description,
      accentHex: "#DDEBD1",
      status: "PENDING_REVIEW",
    };
    list.unshift(created);
    cms.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: parsed.data.sellerName,
      action: "LISTING_SUBMITTED",
      entityType: "LISTING",
      entityId: created.id,
      summary: `Submitted listing "${created.nameEn}" (${created.categorySlug}) — awaiting review.`,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ created, listings: list }, { status: 201 });
  }

  if (body.action === "SET_STATUS") {
    const target = list.find((i) => i.id === body.payload?.id);
    if (!target) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    const status = body.payload?.status as ManagedListing["status"];
    target.status = status;
    cms.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: "admin-preview@letsagri.local",
      action: "LISTING_STATUS_UPDATED",
      entityType: "LISTING",
      entityId: target.id,
      summary: `Set listing "${target.nameEn}" to ${status}.`,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ listings: list });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

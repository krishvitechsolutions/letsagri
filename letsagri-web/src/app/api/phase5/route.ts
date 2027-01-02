import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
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
import { MARKETPLACE_PREVIEW_ITEMS, getLocalCms } from "@/lib/cms-store";
import type { MarketplacePreviewItem } from "@/lib/types";

interface ManagedListing extends MarketplacePreviewItem {
  status: "PENDING_REVIEW" | "APPROVED" | "REMOVED";
}

interface BackendListing {
  id: string;
  sellerName: string;
  sellerType: "FARMER" | "VERIFIED_BUSINESS";
  categorySlug: string;
  titleEn: string;
  titleHi: string;
  varietyOrSpec?: string;
  description: string;
  unit: string;
  expectedPriceInr: number;
  season: "Rabi" | "Kharif" | "Seasonal";
  state: string;
  district: string;
  status: "PENDING_REVIEW" | "APPROVED" | "PAUSED" | "REJECTED" | "EXPIRED" | "REMOVED";
}

function mapBackendListing(item: BackendListing): ManagedListing {
  return {
    id: item.id,
    categorySlug: item.categorySlug,
    nameEn: item.titleEn,
    nameHi: item.titleHi || item.titleEn,
    variety: item.varietyOrSpec || "Standard",
    sellerName: item.sellerName,
    sellerType: item.sellerType,
    location: `${item.district}, ${item.state}`,
    priceInr: Number(item.expectedPriceInr),
    unit: item.unit,
    season: item.season || "Seasonal",
    tags: item.sellerType === "VERIFIED_BUSINESS" ? ["Verified Business"] : ["Direct Farm"],
    rating: 0,
    ratingsCount: 0,
    description: item.description,
    accentHex: "#DDEBD1",
    status: item.status === "APPROVED" ? "APPROVED" : item.status === "PENDING_REVIEW" ? "PENDING_REVIEW" : "REMOVED",
  };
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
  quantity: z.number().positive().optional(),
});

const SendEnquirySchema = z.object({
  listingId: z.string().min(1),
  listingName: z.string().trim().min(1).max(160).optional(),
  sellerName: z.string().trim().max(160).optional(),
  location: z.string().trim().max(120).optional(),
  buyerName: z.string().trim().min(2).max(120),
  buyerContact: z.string().trim().min(5).max(160),
  quantityRequested: z.number().positive().optional(),
  message: z.string().trim().min(5).max(1000),
});

const ReportListingSchema = z.object({
  listingId: z.string().min(1),
  reason: z.enum(["SCAM", "MISLEADING_CLAIM", "PROHIBITED_ITEM", "WRONG_PRICE", "OTHER"]),
  details: z.string().trim().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);
  const includeAll = req.nextUrl.searchParams.get("all") === "1";

  const params = new URLSearchParams();
  if (!includeAll) {
    const category = req.nextUrl.searchParams.get("category");
    const state = req.nextUrl.searchParams.get("state");
    const q = req.nextUrl.searchParams.get("q");
    if (category && category !== "all") params.set("category", category);
    if (state && state !== "all") params.set("state", state);
    if (q && q.trim()) params.set("q", q.trim());
  }
  const query = params.toString();
  const path = includeAll
    ? "/admin/marketplace/listings"
    : `/public/marketplace/listings${query ? `?${query}` : ""}`;
  const remote = await fetchBackendJson<BackendListing[]>(path, {
    bearerToken: includeAll ? bearerToken : undefined,
    correlationId,
  });
  if (remote.ok) {
    return backendJsonResponse(remote.data.map(mapBackendListing), {
      source: "spring-boot",
      correlationId,
      isPrivate: includeAll,
    });
  }
  if (!shouldFallbackToPreview(remote.reason)) {
    return backendErrorResponse(remote, correlationId);
  }

  const list = g.__letsagriPhase5Listings!;
  return backendJsonResponse(includeAll ? list : list.filter((i) => i.status === "APPROVED"), {
    source: "preview-fallback",
    correlationId,
    isPrivate: includeAll,
  });
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const auth = requireAuthToken(req, correlationId);
  if (auth.error) return auth.error;
  const bearerToken = auth.token;
  const body = await req.json();
  const list = g.__letsagriPhase5Listings!;
  const cms = getLocalCms();

  if (body.action === "CREATE_LISTING") {
    const parsed = CreateListingSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const [districtRaw, stateRaw] = parsed.data.location.split(",").map((part) => part.trim());
    const remote = await fetchBackendJson<BackendListing>("/marketplace/listings", {
      method: "POST",
      body: JSON.stringify({
        sellerName: parsed.data.sellerName,
        categorySlug: parsed.data.categorySlug,
        titleEn: parsed.data.nameEn,
        titleHi: parsed.data.nameEn,
        description: parsed.data.description,
        quantity: parsed.data.quantity ?? 1,
        unit: parsed.data.unit,
        expectedPriceInr: parsed.data.priceInr,
        season: parsed.data.season,
        district: districtRaw || parsed.data.location,
        state: stateRaw || "India",
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      const created = mapBackendListing(remote.data);
      return backendJsonResponse(
        { created, listings: [created, ...list] },
        { status: 201, source: "spring-boot", correlationId }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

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
    return backendJsonResponse(
      { created, listings: list },
      { status: 201, source: "preview-fallback", correlationId }
    );
  }

  if (body.action === "SEND_ENQUIRY") {
    const parsed = SendEnquirySchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson("/marketplace/enquiries", {
      method: "POST",
      body: JSON.stringify({
        listingId: parsed.data.listingId,
        buyerName: parsed.data.buyerName,
        buyerContact: parsed.data.buyerContact,
        quantityRequested: parsed.data.quantityRequested,
        message: parsed.data.message,
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, {
        status: 201,
        source: "spring-boot",
        correlationId,
        isPrivate: true,
      });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const record = {
      id: `menq-${crypto.randomUUID().slice(0, 8)}`,
      fullName: parsed.data.buyerName,
      phoneOrEmail: parsed.data.buyerContact,
      state: parsed.data.location,
      enquiryType: "BUYER" as const,
      message: `Marketplace listing enquiry for ${parsed.data.listingName ?? parsed.data.listingId}${parsed.data.sellerName ? ` (${parsed.data.sellerName})` : ""}: ${parsed.data.message}`,
      status: "NEW" as const,
      createdAt: new Date().toISOString(),
    };
    cms.enquiries.unshift(record);
    return backendJsonResponse(record, {
      status: 201,
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  if (body.action === "REPORT_LISTING") {
    const parsed = ReportListingSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson(
      `/marketplace/listings/${encodeURIComponent(parsed.data.listingId)}/report`,
      {
        method: "POST",
        body: JSON.stringify({
          reason: parsed.data.reason,
          details: parsed.data.details,
        }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(remote.data, {
        status: 201,
        source: "spring-boot",
        correlationId,
        isPrivate: true,
      });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const target = list.find((i) => i.id === parsed.data.listingId);
    cms.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor: "member-preview",
      action: "LISTING_REPORTED",
      entityType: "LISTING",
      entityId: parsed.data.listingId,
      summary: `Reported listing "${target?.nameEn ?? parsed.data.listingId}" (${parsed.data.reason})${parsed.data.details ? ` — ${parsed.data.details}` : ""}`,
      createdAt: new Date().toISOString(),
    });
    return backendJsonResponse(
      { reported: true, listingId: parsed.data.listingId, reason: parsed.data.reason },
      { status: 201, source: "preview-fallback", correlationId, isPrivate: true }
    );
  }

  if (body.action === "SET_STATUS") {
    const id = String(body.payload?.id ?? "");
    const status = body.payload?.status as ManagedListing["status"];

    const remote = await fetchBackendJson<BackendListing>(
      `/admin/marketplace/listings/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(
        { listings: [mapBackendListing(remote.data)] },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const target = list.find((i) => i.id === id);
    if (!target) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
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
    return backendJsonResponse({ listings: list }, { source: "preview-fallback", correlationId, isPrivate: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

import { fetchBackendJson, shouldFallbackToPreview } from "@/lib/backend-client";
import { MARKETPLACE_PREVIEW_ITEMS } from "@/lib/cms-store";
import type { MarketplacePreviewItem } from "@/lib/types";

export interface ManagedListing extends MarketplacePreviewItem {
  status: "PENDING_REVIEW" | "APPROVED" | "REMOVED";
}

export interface BackendListing {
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

export function mapBackendListing(item: BackendListing): ManagedListing {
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
    status:
      item.status === "APPROVED"
        ? "APPROVED"
        : item.status === "PENDING_REVIEW"
          ? "PENDING_REVIEW"
          : "REMOVED",
  };
}

const g = globalThis as unknown as { __letsagriPhase5Listings?: ManagedListing[] };
export function getPreviewListings(): ManagedListing[] {
  if (!g.__letsagriPhase5Listings) {
    g.__letsagriPhase5Listings = MARKETPLACE_PREVIEW_ITEMS.map((i) => ({
      ...i,
      status: "APPROVED",
    }));
  }
  return g.__letsagriPhase5Listings;
}

export async function fetchApprovedListingsForServer(): Promise<ManagedListing[]> {
  const remote = await fetchBackendJson<BackendListing[]>("/public/marketplace/listings");
  if (remote.ok) {
    return remote.data.map(mapBackendListing);
  }
  if (!shouldFallbackToPreview(remote.reason)) {
    return [];
  }
  return getPreviewListings().filter((item) => item.status === "APPROVED");
}

export async function fetchListingDetail(id: string): Promise<{
  listing: ManagedListing | null;
  related: ManagedListing[];
}> {
  const all = await fetchApprovedListingsForServer();
  const listing = all.find((item) => item.id === id) ?? null;
  if (!listing) {
    return { listing: null, related: [] };
  }
  const listingState = listing.location.split(",").pop()?.trim() ?? "";
  const related = all
    .filter(
      (item) =>
        item.id !== listing.id &&
        (item.categorySlug === listing.categorySlug ||
          (listingState && item.location.endsWith(listingState)))
    )
    .slice(0, 3);
  return { listing, related };
}

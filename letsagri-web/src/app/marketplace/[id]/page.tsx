import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchListingDetail } from "@/lib/marketplace-data";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const revalidate = 30;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { listing } = await fetchListingDetail(id);
  if (!listing) {
    return { title: "Listing Not Found — LetsAgri" };
  }
  const priceLabel = `₹${listing.priceInr.toLocaleString("en-IN")}/${listing.unit}`;
  const title = `${listing.nameEn} (${priceLabel}) — LetsAgri Market`;
  const description = `${listing.description} Location: ${listing.location}. Direct buyer–seller enquiries only (no online checkout).`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
  };
}

export default async function MarketplaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { listing, related } = await fetchListingDetail(id);
  if (!listing) {
    notFound();
  }
  return <ListingDetailClient listing={listing} related={related} />;
}

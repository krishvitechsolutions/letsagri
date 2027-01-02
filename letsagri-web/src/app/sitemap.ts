import type { MetadataRoute } from "next";
import { fetchApprovedListingsForServer } from "@/lib/marketplace-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.letsagri.com").replace(/\/+$/, "");
  const now = new Date();
  const listings = await fetchApprovedListingsForServer();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/marketplace`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/knowledge`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/communities`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${baseUrl}/advisory`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/crop-scan`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  const listingRoutes: MetadataRoute.Sitemap = listings.map((item) => ({
    url: `${baseUrl}/marketplace/${item.id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticRoutes, ...listingRoutes];
}

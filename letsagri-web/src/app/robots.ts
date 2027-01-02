import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.letsagri.com").replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/marketplace", "/knowledge", "/communities", "/advisory", "/contact"],
        disallow: ["/dashboard", "/admin", "/portal", "/crop-scan", "/onboarding", "/login", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

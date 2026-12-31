import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fetchPublicCmsSnapshot } from "@/lib/cms-store";
import { AppProviders } from "@/components/AppProviders";

export const viewport: Viewport = {
  themeColor: "#1C6B37",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { siteConfig } = await fetchPublicCmsSnapshot("en");
  return {
    title: `${siteConfig.brandName} — Sustainable Agriculture Platform for India`,
    description: siteConfig.taglineEn,
    manifest: "/manifest.webmanifest",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { siteConfig } = await fetchPublicCmsSnapshot("en");

  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-canvas text-ink">
        <AppProviders initialConfig={siteConfig}>{children}</AppProviders>
      </body>
    </html>
  );
}

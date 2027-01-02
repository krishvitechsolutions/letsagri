"use client";

import Link from "next/link";
import { Leaf, Mail, MapPin, Phone } from "lucide-react";
import { useApp } from "./AppProviders";
import { UI_COPY } from "@/lib/i18n";

export function Footer() {
  const { locale, siteConfig } = useApp();
  const copy = UI_COPY[locale];
  const isHi = locale === "hi";

  return (
    <footer className="mt-16 border-t border-border bg-brand-deep text-white/85">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-semibold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-lime text-brand-deep">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-lg">{siteConfig.brandName}</span>
          </div>
          <p className="text-sm text-white/70">
            {isHi ? siteConfig.taglineHi : siteConfig.taglineEn}
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">{isHi ? "प्लेटफ़ॉर्म" : "Platform"}</p>
          <div className="flex flex-col gap-1.5 text-white/75">
            <Link href="/dashboard" className="hover:text-brand-lime">{isHi ? "किसान डैशबोर्ड" : "Farmer Dashboard"}</Link>
            <Link href="/onboarding" className="hover:text-brand-lime">{isHi ? "पंजीकरण / ऑनबोर्डिंग" : "Register / Onboarding"}</Link>
            <Link href="/login" className="hover:text-brand-lime">{isHi ? "लॉगिन" : "Sign In"}</Link>
            <Link href="/portal/profile" className="hover:text-brand-lime">{isHi ? "मेरे खेत व सत्यापन" : "My Farms & Verification"}</Link>
            <Link href="/communities" className="hover:text-brand-lime">{isHi ? "किसान समुदाय" : "Farmer Communities"}</Link>
            <Link href="/crop-scan" className="hover:text-brand-lime">{isHi ? "AI फसल स्कैन पायलट" : "AI Crop Scan Pilot"}</Link>
            <Link href="/advisory" className="hover:text-brand-lime">{isHi ? "प्रमाणित विशेषज्ञ व प्रशिक्षण" : "Verified Experts & Training"}</Link>
            <Link href="/marketplace" className="hover:text-brand-lime">{isHi ? "बाज़ार पूछताछ" : "Marketplace Enquiries"}</Link>
            <Link href="/knowledge" className="hover:text-brand-lime">{isHi ? "जानकारी व FAQ" : "Knowledge & FAQs"}</Link>
            <Link href="/admin" className="hover:text-brand-lime">{isHi ? "एडमिन CMS कंसोल" : "Admin CMS Console"}</Link>
          </div>
        </div>

        <div className="space-y-2 text-sm text-white/75">
          <p className="font-semibold text-white">{isHi ? "संपर्क" : "Contact"}</p>
          <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-lime" /> {siteConfig.supportEmail}</p>
          <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-lime" /> {siteConfig.supportPhone}</p>
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-lime" /> {siteConfig.headquarters}</p>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/60">
        <p>{copy.footerNote}</p>
      </div>
    </footer>
  );
}

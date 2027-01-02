"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Globe, Leaf, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "./AppProviders";
import { UI_COPY } from "@/lib/i18n";

export function Navbar({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, siteConfig, session, signOut } = useApp();
  const copy = UI_COPY[locale].nav;
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin =
    session.authenticated &&
    session.roles.some((r) => r === "ROLE_ADMIN" || r === "ADMIN");

  // Public discovery links visible to everyone
  const publicLinks = [
    { href: "/", label: copy.home },
    { href: "/marketplace", label: copy.marketplace },
    { href: "/communities", label: locale === "hi" ? "समुदाय" : "Groups" },
    { href: "/advisory", label: locale === "hi" ? "विशेषज्ञ" : "Experts" },
    { href: "/knowledge", label: copy.knowledge },
  ];

  // Private account links shown strictly after login (AI Crop Scan Pilot is mobile-app only)
  const privateLinks = session.authenticated
    ? [
        { href: "/dashboard", label: copy.dashboard },
        { href: "/portal/profile", label: locale === "hi" ? "मेरे खेत" : "My Farms" },
      ]
    : [];

  const adminLinks = isAdmin ? [{ href: "/admin", label: copy.admin }] : [];
  const links = [...publicLinks, ...privateLinks, ...adminLinks];

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header
      className={
        overlay
          ? "fixed inset-x-0 top-4 z-50 px-3 sm:px-6"
          : "sticky top-0 z-50 px-3 py-3 sm:px-6"
      }
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-full border border-white/10 bg-brand-deep/92 px-3 py-2 text-white shadow-lg backdrop-blur-md"
      >
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-2 pr-3 font-semibold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-deep">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base sm:text-lg">{siteConfig.brandName}</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-brand-deep"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "hi" : "en")}
            aria-label="Switch language between English and Hindi"
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 px-3 text-xs font-medium text-white transition hover:bg-white/10"
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === "en" ? "हिन्दी" : "EN"}</span>
          </button>

          {session.authenticated ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="hidden min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-transparent px-4 text-sm font-medium text-white transition hover:bg-white/10 sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{locale === "hi" ? "लॉगआउट" : "Sign Out"}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="hidden min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border border-white/25 bg-transparent px-4 text-sm font-medium text-white transition hover:bg-white/10 sm:inline-flex"
            >
              {locale === "hi" ? "लॉगिन" : "Sign In"}
            </Link>
          )}

          <Link
            href="/contact"
            className="hidden min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border border-brand-lime/70 bg-transparent px-4 text-sm font-medium text-brand-lime transition hover:bg-brand-lime hover:text-brand-deep sm:inline-flex"
          >
            {copy.contact}
          </Link>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-white lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-7xl rounded-3xl border border-white/10 bg-brand-deep/95 p-3 text-white shadow-xl backdrop-blur-md lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center rounded-2xl px-4 text-sm font-medium ${
                    active ? "bg-brand-lime text-brand-deep" : "text-white/90 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-2xl px-4 text-sm font-medium text-brand-lime hover:bg-white/10"
            >
              {copy.contact}
            </Link>
            {session.authenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[44px] items-center gap-2 rounded-2xl px-4 text-left text-sm font-medium text-white/90 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {locale === "hi" ? "लॉगआउट" : "Sign Out"}
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-2xl px-4 text-sm font-medium text-white/90 hover:bg-white/10"
              >
                {locale === "hi" ? "लॉगिन" : "Sign In"}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

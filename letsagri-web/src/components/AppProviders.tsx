"use client";

import React, { createContext, useContext, useState, useSyncExternalStore } from "react";
import type { Locale, SiteConfig } from "@/lib/types";

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  siteConfig: SiteConfig;
  refreshSiteConfig: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCALE_KEY = "letsagri_locale";
const listeners = new Set<() => void>();

function subscribeLocale(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function getLocaleSnapshot(): Locale {
  const saved = window.localStorage.getItem(LOCALE_KEY);
  return saved === "hi" ? "hi" : "en";
}

function getServerLocaleSnapshot(): Locale {
  return "en";
}

export function AppProviders({
  initialConfig,
  children,
}: {
  initialConfig: SiteConfig;
  children: React.ReactNode;
}) {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getServerLocaleSnapshot);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialConfig);

  const setLocale = (loc: Locale) => {
    window.localStorage.setItem(LOCALE_KEY, loc);
    document.documentElement.lang = loc === "hi" ? "hi-IN" : "en-IN";
    listeners.forEach((cb) => cb());
  };

  const refreshSiteConfig = async () => {
    try {
      const res = await fetch(`/api/cms?locale=${locale}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.siteConfig) setSiteConfig(data.siteConfig);
      }
    } catch {
      // Keep last known config when offline
    }
  };

  return (
    <AppContext.Provider value={{ locale, setLocale, siteConfig, refreshSiteConfig }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}

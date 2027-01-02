"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { Locale, SiteConfig } from "@/lib/types";
import { AgriChatWidget } from "./AgriChatWidget";
import { OfflineBanner } from "./OfflineBanner";

export interface ClientSession {
  authenticated: boolean;
  mode: "spring-boot" | "unconfigured";
  roles: string[];
  userId?: string;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  siteConfig: SiteConfig;
  refreshSiteConfig: () => Promise<void>;
  session: ClientSession;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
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

const DEFAULT_SESSION: ClientSession = {
  authenticated: false,
  mode: "unconfigured",
  roles: [],
};

export function AppProviders({
  initialConfig,
  children,
}: {
  initialConfig: SiteConfig;
  children: React.ReactNode;
}) {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getServerLocaleSnapshot);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialConfig);
  const [session, setSession] = useState<ClientSession>(DEFAULT_SESSION);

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

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        authenticated?: boolean;
        mode?: "spring-boot" | "unconfigured";
        user?: { userId?: string; roles?: string[] };
      };
      setSession({
        authenticated: Boolean(json.authenticated),
        mode: json.mode === "spring-boot" ? "spring-boot" : "unconfigured",
        roles: Array.isArray(json.user?.roles) ? json.user.roles : [],
        userId: json.user?.userId,
      });
    } catch {
      // Leave session unchanged when network is unreachable
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      setSession((prev) => ({
        authenticated: false,
        mode: prev.mode,
        roles: [],
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            authenticated?: boolean;
            mode?: "spring-boot" | "unconfigured";
            user?: { userId?: string; roles?: string[] };
          } | null
        ) => {
          if (!active || !json) return;
          setSession({
            authenticated: Boolean(json.authenticated),
            mode: json.mode === "spring-boot" ? "spring-boot" : "unconfigured",
            roles: Array.isArray(json.user?.roles) ? json.user.roles : [],
            userId: json.user?.userId,
          });
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppContext.Provider
      value={{ locale, setLocale, siteConfig, refreshSiteConfig, session, refreshSession, signOut }}
    >
      <OfflineBanner />
      {children}
      <AgriChatWidget />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}

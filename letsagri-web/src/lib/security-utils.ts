/**
 * Pure, framework-free security utilities shared by Next.js BFF routes, pages, and unit tests.
 */

export function sanitizeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  if (/[\r\n\t]/.test(trimmed)) return null;
  return trimmed;
}

export function isSameOriginRequest(input: {
  secFetchSite: string | null;
  origin: string | null;
  host: string | null;
  forwardedHost: string | null;
}): { allowed: boolean; reason?: string } {
  if (input.secFetchSite === "cross-site") {
    return { allowed: false, reason: "Cross-site state-changing request rejected." };
  }
  if (!input.origin) {
    return { allowed: true };
  }
  try {
    const originHost = new URL(input.origin).host.toLowerCase();
    const requestHost = (input.forwardedHost ?? input.host ?? "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    if (requestHost && originHost !== requestHost) {
      return { allowed: false, reason: "Request origin does not match host." };
    }
    return { allowed: true };
  } catch {
    return { allowed: false, reason: "Invalid Origin header." };
  }
}

export function computeShouldFallback(
  reason: "unconfigured" | "unreachable" | "http_error",
  env: { allowFallback?: string; nodeEnv?: string }
): boolean {
  if (reason === "unconfigured") return true;
  if (reason === "http_error") return false;
  if (env.allowFallback === "false") return false;
  if (env.allowFallback === "true") return true;
  return env.nodeEnv !== "production";
}

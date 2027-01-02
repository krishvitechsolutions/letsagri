/**
 * Centralized server-side BFF helper forwarding Next.js API calls to Spring Boot (/api/v1)
 * when LETSAGRI_API_URL is configured. Forwards X-Correlation-Id and enforces a 5s timeout.
 */
export async function fetchBackendJson<T>(
  path: string,
  init: RequestInit & { bearerToken?: string; correlationId?: string } = {}
): Promise<{ ok: true; status: number; data: T } | { ok: false; reason: "unconfigured" | "unreachable" | "http_error"; status?: number }> {
  const baseUrl = process.env.LETSAGRI_API_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    return { ok: false, reason: "unconfigured" };
  }

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (init.bearerToken) {
    headers.set("Authorization", `Bearer ${init.bearerToken}`);
  }
  if (init.correlationId) {
    headers.set("X-Correlation-Id", init.correlationId);
  }

  try {
    const res = await fetch(`${baseUrl}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: init.signal ?? AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return { ok: false, reason: "http_error", status: res.status };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}

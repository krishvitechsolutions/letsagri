import { NextRequest, NextResponse } from "next/server";

export type BackendResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      reason: "unconfigured" | "unreachable" | "http_error";
      status?: number;
      errorBody?: unknown;
    };

export type DataSource = "spring-boot" | "preview-fallback";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Enforces an authenticated bearer/cookie session token on protected Next.js BFF mutation routes,
 * returning HTTP 401 before executing either live backend calls or preview-store fallback mutations.
 */
export function requireAuthToken(
  req: NextRequest,
  correlationId: string
): { token: string; error: null } | { token: null; error: NextResponse } {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      token: null,
      error: NextResponse.json(
        { code: "UNAUTHORIZED", message: "Please sign in to perform this action." },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, private",
            "X-Robots-Tag": "noindex, nofollow",
            "X-Correlation-Id": correlationId,
          },
        }
      ),
    };
  }
  return { token, error: null };
}

/**
 * Extracts a bearer JWT from the incoming request's Authorization header
 * or the optional `letsagri_access_token` cookie (for SSR/BFF calls).
 */
export function extractBearerToken(req: NextRequest): string | undefined {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieToken = req.cookies.get("letsagri_access_token")?.value?.trim();
  return cookieToken || undefined;
}

/**
 * Propagates an incoming X-Correlation-Id header or generates a new UUID.
 */
export function extractCorrelationId(req: NextRequest): string {
  return req.headers.get("x-correlation-id")?.trim() || crypto.randomUUID();
}

/**
 * Defense-in-depth CSRF guard for cookie-authenticated state-changing BFF routes.
 * Rejects cross-site browser requests with HTTP 403 while allowing same-origin and non-browser clients.
 */
export function verifySameOrigin(req: NextRequest): NextResponse | null {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return NextResponse.json(
      { code: "CSRF_ORIGIN_MISMATCH", message: "Cross-site state-changing request rejected." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }
  const origin = req.headers.get("origin");
  if (!origin) return null;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    if (requestHost && originHost !== requestHost) {
      return NextResponse.json(
        { code: "CSRF_ORIGIN_MISMATCH", message: "Request origin does not match host." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  } catch {
    return NextResponse.json(
      { code: "CSRF_ORIGIN_MISMATCH", message: "Invalid Origin header." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }
  return null;
}

/**
 * Returns true when preview fallback is allowed for the given failure reason.
 * Real backend HTTP errors (4xx/5xx) are never masked by preview data.
 * Fails closed (503) in production unless LETSAGRI_ALLOW_PREVIEW_FALLBACK=true is explicitly set.
 */
export function shouldFallbackToPreview(
  reason: "unconfigured" | "unreachable" | "http_error"
): boolean {
  if (reason === "unconfigured") return true;
  if (reason === "http_error") return false;
  const flag = process.env.LETSAGRI_ALLOW_PREVIEW_FALLBACK;
  if (flag === "false") return false;
  if (flag === "true") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * Centralized server-side BFF helper forwarding Next.js API calls to Spring Boot (/api/v1)
 * when LETSAGRI_API_URL is configured. Forwards X-Correlation-Id and enforces a 5s timeout.
 */
export async function fetchBackendJson<T>(
  path: string,
  init: RequestInit & { bearerToken?: string; correlationId?: string } = {}
): Promise<BackendResult<T>> {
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
      ...(init.next ? {} : { cache: "no-store" }),
      signal: init.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    const contentType = res.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");

    if (!res.ok) {
      let errorBody: unknown = undefined;
      try {
        errorBody = isJson ? await res.json() : await res.text();
      } catch {
        errorBody = undefined;
      }
      return { ok: false, reason: "http_error", status: res.status, errorBody };
    }

    if (res.status === 204) {
      return { ok: true, status: 204, data: undefined as T };
    }

    const data = (isJson ? await res.json() : await res.text()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}

/**
 * Wraps a JSON response with consistent tracing, source, and privacy headers.
 */
export function backendJsonResponse<T>(
  data: T,
  options: {
    status?: number;
    source: DataSource;
    correlationId: string;
    isPrivate?: boolean;
  }
): NextResponse {
  const headers: Record<string, string> = {
    "X-Data-Source": options.source,
    "X-Correlation-Id": options.correlationId,
    "Cache-Control": "no-store",
  };
  if (options.isPrivate) {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }
  return NextResponse.json(data, { status: options.status ?? 200, headers });
}

/**
 * Converts a non-fallback BackendResult failure into an explicit HTTP error response.
 */
export function backendErrorResponse(
  result: Extract<BackendResult<unknown>, { ok: false }>,
  correlationId: string
): NextResponse {
  const status = result.reason === "http_error" ? (result.status ?? 502) : 503;
  const payload =
    result.reason === "http_error" && result.errorBody !== undefined
      ? typeof result.errorBody === "string"
        ? { code: "BACKEND_ERROR", message: result.errorBody }
        : result.errorBody
      : {
          code: "BACKEND_UNAVAILABLE",
          message: "Upstream LetsAgri API is currently unreachable.",
        };

  return NextResponse.json(payload, {
    status,
    headers: {
      "X-Data-Source": "spring-boot",
      "X-Correlation-Id": correlationId,
      "Cache-Control": "no-store",
    },
  });
}

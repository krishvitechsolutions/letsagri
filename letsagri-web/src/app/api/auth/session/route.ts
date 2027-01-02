import { NextRequest, NextResponse } from "next/server";
import {
  backendErrorResponse,
  extractBearerToken,
  extractCorrelationId,
  fetchBackendJson,
  verifySameOrigin,
} from "@/lib/backend-client";

const ACCESS_COOKIE = "letsagri_access_token";
const REFRESH_COOKIE = "letsagri_refresh_token";

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);
  const headers = {
    "Cache-Control": "no-store, private",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Correlation-Id": correlationId,
  };

  if (!process.env.LETSAGRI_API_URL) {
    return NextResponse.json(
      { authenticated: false, mode: "unconfigured" },
      { status: 200, headers }
    );
  }

  if (!bearerToken) {
    return NextResponse.json(
      { authenticated: false, mode: "spring-boot" },
      { status: 200, headers }
    );
  }

  const me = await fetchBackendJson("/auth/me", { bearerToken, correlationId });
  if (me.ok) {
    return NextResponse.json(
      { authenticated: true, mode: "spring-boot", user: me.data },
      { status: 200, headers }
    );
  }

  if (me.reason === "http_error" && me.status === 401) {
    return NextResponse.json(
      { authenticated: false, mode: "spring-boot" },
      { status: 200, headers }
    );
  }

  return backendErrorResponse(me, correlationId);
}

export async function DELETE(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (refreshToken && process.env.LETSAGRI_API_URL) {
    await fetchBackendJson("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
      correlationId,
    });
  }

  const res = NextResponse.json(
    { signedOut: true },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Correlation-Id": correlationId,
      },
    }
  );
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
  return res;
}

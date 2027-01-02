import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendErrorResponse,
  extractCorrelationId,
  fetchBackendJson,
  verifySameOrigin,
} from "@/lib/backend-client";

interface TokenResponse {
  verified: boolean;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  userId?: string;
  roles?: string[];
}

const AdminLoginSchema = z.object({
  username: z.string().trim().min(3).max(160),
  password: z.string().min(6).max(200),
});

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const body = await req.json().catch(() => null);
  const parsed = AdminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const remote = await fetchBackendJson<TokenResponse>("/auth/admin/login", {
    method: "POST",
    body: JSON.stringify(parsed.data),
    correlationId,
  });
  if (!remote.ok) {
    if (remote.reason === "unconfigured") {
      return NextResponse.json(
        {
          code: "BACKEND_UNCONFIGURED",
          message: "Staff login requires LETSAGRI_API_URL to be configured.",
        },
        { status: 503, headers: { "X-Correlation-Id": correlationId, "Cache-Control": "no-store" } }
      );
    }
    return backendErrorResponse(remote, correlationId);
  }

  const secureCookie = req.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";
  const res = NextResponse.json(
    {
      authenticated: true,
      userId: remote.data.userId ?? null,
      roles: remote.data.roles ?? [],
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Correlation-Id": correlationId,
      },
    }
  );
  res.cookies.set("letsagri_access_token", remote.data.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: remote.data.expiresInSeconds || 900,
  });
  if (remote.data.refreshToken) {
    res.cookies.set("letsagri_refresh_token", remote.data.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie,
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }
  return res;
}

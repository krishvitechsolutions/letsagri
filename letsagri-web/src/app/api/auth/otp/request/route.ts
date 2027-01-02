import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendErrorResponse,
  extractCorrelationId,
  fetchBackendJson,
  verifySameOrigin,
} from "@/lib/backend-client";

const OtpReqSchema = z.object({
  destination: z.string().trim().min(5).max(160),
});

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const body = await req.json().catch(() => null);
  const parsed = OtpReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const remote = await fetchBackendJson("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify({ destination: parsed.data.destination, purpose: "LOGIN" }),
    correlationId,
  });
  if (!remote.ok) {
    if (remote.reason === "unconfigured") {
      return NextResponse.json(
        {
          code: "BACKEND_UNCONFIGURED",
          message: "Live authentication requires LETSAGRI_API_URL to be configured.",
        },
        { status: 503, headers: { "X-Correlation-Id": correlationId, "Cache-Control": "no-store" } }
      );
    }
    return backendErrorResponse(remote, correlationId);
  }

  return NextResponse.json(remote.data, {
    status: 200,
    headers: { "X-Correlation-Id": correlationId, "Cache-Control": "no-store" },
  });
}

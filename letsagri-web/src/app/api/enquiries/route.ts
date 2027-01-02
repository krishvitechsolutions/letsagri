import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendErrorResponse,
  backendJsonResponse,
  extractCorrelationId,
  fetchBackendJson,
  shouldFallbackToPreview,
  verifySameOrigin,
} from "@/lib/backend-client";
import { getLocalCms } from "@/lib/cms-store";

const EnquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  phoneOrEmail: z.string().trim().min(5, "Enter phone or email").max(160),
  state: z.string().trim().max(80).optional(),
  enquiryType: z.enum(["FARMER", "BUSINESS", "BUYER", "EXPERT", "PARTNER", "GENERAL"]),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000),
});

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  try {
    const body = await req.json();
    const parsed = EnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const remote = await fetchBackendJson("/public/enquiries", {
      method: "POST",
      body: JSON.stringify(parsed.data),
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, {
        status: 201,
        source: "spring-boot",
        correlationId,
      });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const state = getLocalCms();
    const record = {
      id: `enq-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "NEW" as const,
      createdAt: new Date().toISOString(),
    };
    state.enquiries.unshift(record);
    return backendJsonResponse(record, {
      status: 201,
      source: "preview-fallback",
      correlationId,
    });
  } catch {
    return NextResponse.json({ code: "INVALID_JSON", message: "Invalid request payload" }, { status: 400 });
  }
}

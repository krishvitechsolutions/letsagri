import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractCorrelationId, verifySameOrigin } from "@/lib/backend-client";
import {
  detectUnsafeDosageQuery,
  evaluateAgriChatMessage,
  type AgriChatReply,
} from "@/lib/ai-chat-policy";

const ChatSchema = z.object({
  message: z.string().trim().min(2).max(500),
  locale: z.enum(["en", "hi"]).default("en"),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_MIN = 20;
const g = globalThis as unknown as {
  __letsagriChatRate?: Map<string, { start: number; count: number }>;
};
if (!g.__letsagriChatRate) {
  g.__letsagriChatRate = new Map();
}

function checkRateLimit(ip: string): number {
  const store = g.__letsagriChatRate!;
  const now = Date.now();
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      if (now - v.start >= RATE_WINDOW_MS) store.delete(k);
    }
  }
  const existing = store.get(ip);
  if (!existing || now - existing.start >= RATE_WINDOW_MS) {
    store.set(ip, { start: now, count: 1 });
    return 0;
  }
  existing.count += 1;
  if (existing.count > RATE_MAX_PER_MIN) {
    return Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - existing.start)) / 1000));
  }
  return 0;
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);

  const clientKey = req.headers.get("x-real-ip")?.trim() || "local";
  const retryAfter = checkRateLimit(clientKey);
  if (retryAfter > 0) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Too many messages. Please wait a moment." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "Please enter a short question (2–500 characters)." },
      { status: 400, headers: { "Cache-Control": "no-store", "X-Correlation-Id": correlationId } }
    );
  }

  const { message, locale } = parsed.data;
  const policyReply = evaluateAgriChatMessage(message, locale);

  // Hard safety gate: never forward unsafe chemical/dosage requests to an external LLM.
  const externalUrl = process.env.LETSAGRI_AI_CHAT_URL?.trim();
  if (externalUrl && !policyReply.escalated && !detectUnsafeDosageQuery(message)) {
    try {
      const upstream = await fetch(externalUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Correlation-Id": correlationId,
        },
        body: JSON.stringify({ message, locale }),
        signal: AbortSignal.timeout(6000),
      });
      if (upstream.ok) {
        const data = (await upstream.json()) as { reply?: string };
        if (data.reply && !detectUnsafeDosageQuery(data.reply)) {
          const safeExternal: AgriChatReply = {
            ...policyReply,
            reply: data.reply,
            source: "external-rag",
            allowDosageGuidance: false,
          };
          return NextResponse.json(safeExternal, {
            status: 200,
            headers: { "Cache-Control": "no-store, private", "X-Correlation-Id": correlationId },
          });
        }
      }
    } catch {
      // Fall back transparently to the reviewed local policy knowledge engine
    }
  }

  return NextResponse.json(policyReply, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Correlation-Id": correlationId,
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getLocalCms } from "@/lib/cms-store";

const EnquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  phoneOrEmail: z.string().trim().min(5, "Enter phone or email").max(160),
  state: z.string().trim().max(80).optional(),
  enquiryType: z.enum(["FARMER", "BUSINESS", "BUYER", "EXPERT", "PARTNER", "GENERAL"]),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = EnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const apiUrl = process.env.LETSAGRI_API_URL;
    if (apiUrl) {
      try {
        const res = await fetch(`${apiUrl}/public/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        if (res.ok) {
          return NextResponse.json(await res.json(), { status: 201 });
        }
      } catch {
        // Fall through to local Phase 1 preview store
      }
    }

    const state = getLocalCms();
    const record = {
      id: `enq-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "NEW" as const,
      createdAt: new Date().toISOString(),
    };
    state.enquiries.unshift(record);
    return NextResponse.json(record, { status: 201 });
  } catch {
    return NextResponse.json({ code: "INVALID_JSON", message: "Invalid request payload" }, { status: 400 });
  }
}

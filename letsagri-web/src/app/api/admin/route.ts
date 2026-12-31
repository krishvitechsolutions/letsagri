import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getLocalCms } from "@/lib/cms-store";

const SiteConfigUpdateSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  taglineEn: z.string().trim().min(4).max(240),
  taglineHi: z.string().trim().min(4).max(240),
  supportEmail: z.string().email(),
  supportPhone: z.string().trim().min(5).max(40),
  headquarters: z.string().trim().min(2).max(200),
  ratingText: z.string().trim().min(2).max(80),
  userCountText: z.string().trim().min(2).max(80),
});

const CategoryCreateSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  nameEn: z.string().trim().min(2).max(100),
  nameHi: z.string().trim().min(1).max(100),
  requiresApproval: z.boolean(),
});

const ArticleCreateSchema = z.object({
  locale: z.enum(["en", "hi"]),
  category: z.string().trim().min(2).max(60),
  title: z.string().trim().min(5).max(200),
  summary: z.string().trim().min(10).max(400),
  body: z.string().trim().min(20),
  sourceReference: z.string().trim().max(300).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

const EnquiryStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["NEW", "IN_REVIEW", "RESOLVED", "SPAM"]),
  note: z.string().trim().max(500).optional(),
});

/**
 * Local Phase 1 Admin CMS BFF endpoint.
 * Note: In staging/prod this must validate staff session/JWT with ROLE_ADMIN enforced in Spring Boot.
 */
export async function GET() {
  const state = getLocalCms();
  return NextResponse.json(state);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const state = getLocalCms();
  const actor = "admin-preview@letsagri.local";
  const now = new Date().toISOString();

  if (body.action === "UPDATE_SITE_CONFIG") {
    const parsed = SiteConfigUpdateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    state.siteConfig = { ...state.siteConfig, ...parsed.data, updatedAt: now };
    state.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor,
      action: "UPDATE_SITE_CONFIG",
      entityType: "PLATFORM_SETTINGS",
      entityId: "default",
      summary: `Updated branding/config for ${parsed.data.brandName}`,
      createdAt: now,
    });
    return NextResponse.json(state);
  }

  if (body.action === "CREATE_CATEGORY") {
    const parsed = CategoryCreateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const created = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      displayOrder: state.categories.length + 1,
      active: true,
    };
    state.categories.push(created);
    state.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor,
      action: "CREATE_CATEGORY",
      entityType: "PRODUCT_CATEGORY",
      entityId: created.id,
      summary: `Added category "${created.nameEn}" (approval required: ${created.requiresApproval})`,
      createdAt: now,
    });
    return NextResponse.json(state);
  }

  if (body.action === "CREATE_ARTICLE") {
    const parsed = ArticleCreateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const slug = parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || `article-${Date.now()}`;
    const created = {
      id: `art-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      ...parsed.data,
      reviewedBy: "Pending Agronomist Review",
      updatedAt: now,
    };
    state.articles.unshift(created);
    state.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor,
      action: "CREATE_ARTICLE",
      entityType: "ARTICLE",
      entityId: created.id,
      summary: `Created article "${created.title}" (${created.status})`,
      createdAt: now,
    });
    return NextResponse.json(state);
  }

  if (body.action === "TRIAGE_ENQUIRY") {
    const parsed = EnquiryStatusSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const target = state.enquiries.find((e) => e.id === parsed.data.id);
    if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
    target.status = parsed.data.status;
    target.triageNote = parsed.data.note;
    state.auditEvents.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor,
      action: "TRIAGE_ENQUIRY",
      entityType: "CONTACT_ENQUIRY",
      entityId: target.id,
      summary: `Changed enquiry for ${target.fullName} to ${target.status}`,
      createdAt: now,
    });
    return NextResponse.json(state);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

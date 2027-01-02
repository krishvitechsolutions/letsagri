import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendErrorResponse,
  backendJsonResponse,
  extractBearerToken,
  extractCorrelationId,
  fetchBackendJson,
  requireAuthToken,
  shouldFallbackToPreview,
  verifySameOrigin,
} from "@/lib/backend-client";
import { getLocalCms } from "@/lib/cms-store";
import type { Article, AuditEvent, EnquiryRecord, ProductCategory, SiteConfig } from "@/lib/types";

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

async function loadRemoteAdminSnapshot(bearerToken: string | undefined, correlationId: string) {
  const [siteConfigRes, categoriesRes, articlesRes, enquiriesRes, auditRes] = await Promise.all([
    fetchBackendJson<SiteConfig>("/public/site-config", { correlationId }),
    fetchBackendJson<ProductCategory[]>("/admin/categories", { bearerToken, correlationId }),
    fetchBackendJson<Article[]>("/admin/articles", { bearerToken, correlationId }),
    fetchBackendJson<EnquiryRecord[]>("/admin/enquiries", { bearerToken, correlationId }),
    fetchBackendJson<AuditEvent[]>("/admin/audit-events", { bearerToken, correlationId }),
  ]);

  if (siteConfigRes.ok && categoriesRes.ok && articlesRes.ok && enquiriesRes.ok && auditRes.ok) {
    return {
      ok: true as const,
      data: {
        siteConfig: siteConfigRes.data,
        categories: categoriesRes.data,
        articles: articlesRes.data,
        enquiries: enquiriesRes.data,
        auditEvents: auditRes.data,
      },
    };
  }

  const firstFailure = !siteConfigRes.ok
    ? siteConfigRes
    : !categoriesRes.ok
      ? categoriesRes
      : !articlesRes.ok
        ? articlesRes
        : !enquiriesRes.ok
          ? enquiriesRes
          : !auditRes.ok
            ? auditRes
            : null;

  return { ok: false as const, failure: firstFailure! };
}

/**
 * Admin CMS BFF endpoint.
 * Forwards authenticated admin requests to Spring Boot (/api/v1/admin/*) when LETSAGRI_API_URL is set.
 * Real backend 4xx/5xx errors are surfaced directly; private responses are always no-store & noindex.
 */
export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);

  const remote = await loadRemoteAdminSnapshot(bearerToken, correlationId);
  if (remote.ok) {
    const preview = getLocalCms();
    return backendJsonResponse(
      { ...preview, ...remote.data },
      { source: "spring-boot", correlationId, isPrivate: true }
    );
  }
  if (!shouldFallbackToPreview(remote.failure.reason)) {
    return backendErrorResponse(remote.failure, correlationId);
  }

  return backendJsonResponse(getLocalCms(), {
    source: "preview-fallback",
    correlationId,
    isPrivate: true,
  });
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;
  const correlationId = extractCorrelationId(req);
  const auth = requireAuthToken(req, correlationId);
  if (auth.error) return auth.error;
  const bearerToken = auth.token;
  const body = await req.json();
  const state = getLocalCms();
  const actor = "admin-preview@letsagri.local";
  const now = new Date().toISOString();

  if (body.action === "UPDATE_SITE_CONFIG") {
    const parsed = SiteConfigUpdateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<SiteConfig>("/admin/site-config", {
      method: "PUT",
      body: JSON.stringify({
        ...parsed.data,
        supportedLocales: state.siteConfig.supportedLocales.join(","),
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...state, siteConfig: remote.data },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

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
    return backendJsonResponse(state, {
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  if (body.action === "CREATE_CATEGORY") {
    const parsed = CategoryCreateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<ProductCategory>("/admin/categories", {
      method: "POST",
      body: JSON.stringify({
        ...parsed.data,
        displayOrder: state.categories.length + 1,
        active: true,
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...state, categories: [...state.categories, remote.data] },
        { status: 201, source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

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
    return backendJsonResponse(state, {
      status: 201,
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  if (body.action === "CREATE_ARTICLE") {
    const parsed = ArticleCreateSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const slug =
      parsed.data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || `article-${Date.now()}`;

    const remote = await fetchBackendJson<Article>("/admin/articles", {
      method: "POST",
      body: JSON.stringify({
        slug,
        ...parsed.data,
        reviewedBy: "Pending Agronomist Review",
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(
        { ...state, articles: [remote.data, ...state.articles] },
        { status: 201, source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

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
    return backendJsonResponse(state, {
      status: 201,
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  if (body.action === "TRIAGE_ENQUIRY") {
    const parsed = EnquiryStatusSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson<EnquiryRecord>(
      `/admin/enquiries/${encodeURIComponent(parsed.data.id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: parsed.data.status, note: parsed.data.note }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(
        {
          ...state,
          enquiries: state.enquiries.map((e) => (e.id === parsed.data.id ? remote.data : e)),
        },
        { source: "spring-boot", correlationId, isPrivate: true }
      );
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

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
    return backendJsonResponse(state, {
      source: "preview-fallback",
      correlationId,
      isPrivate: true,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

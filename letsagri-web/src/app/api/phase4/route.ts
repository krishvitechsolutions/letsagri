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
import { getPhase4State, logModerationAudit } from "@/lib/phase4-store";

const CreateCommunitySchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(400),
  cropOrTopic: z.string().trim().min(2).max(60),
  region: z.string().trim().min(2).max(80),
  language: z.enum(["en", "hi"]).default("en"),
  visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  rules: z.string().trim().max(300).default("Be respectful. No spam or unverified chemical dosages."),
});

const CreatePostSchema = z.object({
  communityId: z.string().min(1),
  authorName: z.string().trim().min(2).max(80).default("Farmer Member"),
  body: z.string().trim().min(5).max(1500),
});

const ReportSchema = z.object({
  postId: z.string().min(1),
  reason: z.enum(["SPAM", "HARASSMENT", "SCAM", "UNSAFE_ADVICE", "MISINFORMATION", "OTHER"]),
  details: z.string().trim().max(400).optional(),
});

const DecisionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["ACTION_TAKEN", "DISMISSED"]),
});

export async function GET(req: NextRequest) {
  const correlationId = extractCorrelationId(req);
  const bearerToken = extractBearerToken(req);

  const remote = await fetchBackendJson<unknown[]>("/public/communities", { correlationId });
  if (remote.ok) {
    const preview = getPhase4State();
    let reports = preview.reports;
    if (bearerToken) {
      const repRes = await fetchBackendJson<typeof preview.reports>("/admin/moderation/reports", {
        bearerToken,
        correlationId,
      });
      if (repRes.ok) reports = repRes.data;
    }
    return backendJsonResponse(
      { ...preview, communities: remote.data, reports },
      { source: "spring-boot", correlationId }
    );
  }
  if (!shouldFallbackToPreview(remote.reason)) {
    return backendErrorResponse(remote, correlationId);
  }

  return backendJsonResponse(getPhase4State(), {
    source: "preview-fallback",
    correlationId,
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
  const s = getPhase4State();
  const now = new Date().toISOString();

  if (body.action === "CREATE_COMMUNITY") {
    const parsed = CreateCommunitySchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson("/communities", {
      method: "POST",
      body: JSON.stringify(parsed.data),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, { status: 201, source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const created = {
      id: `comm-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      description: parsed.data.description,
      cropOrTopic: parsed.data.cropOrTopic,
      region: parsed.data.region,
      language: parsed.data.language,
      visibility: parsed.data.visibility,
      rules: parsed.data.rules,
      memberCount: 1,
      joined: true,
    };
    s.communities.unshift(created);
    return backendJsonResponse(s, { status: 201, source: "preview-fallback", correlationId });
  }

  if (body.action === "TOGGLE_JOIN") {
    const id = String(body.payload?.id ?? "");
    const remote = await fetchBackendJson(`/communities/${encodeURIComponent(id)}/join`, {
      method: "POST",
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, { source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const comm = s.communities.find((c) => c.id === id);
    if (!comm) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (comm.visibility === "PUBLIC") {
      comm.joined = !comm.joined;
      comm.memberCount += comm.joined ? 1 : -1;
    }
    return backendJsonResponse(s, { source: "preview-fallback", correlationId });
  }

  if (body.action === "CREATE_POST") {
    const parsed = CreatePostSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson(
      `/communities/${encodeURIComponent(parsed.data.communityId)}/posts`,
      {
        method: "POST",
        body: JSON.stringify({ body: parsed.data.body }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(remote.data, { status: 201, source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    s.posts.unshift({
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      communityId: parsed.data.communityId,
      authorName: parsed.data.authorName,
      body: parsed.data.body,
      expertVerified: false,
      likes: 0,
      comments: [],
      status: "ACTIVE",
      createdAt: now,
    });
    return backendJsonResponse(s, { status: 201, source: "preview-fallback", correlationId });
  }

  if (body.action === "LIKE_POST") {
    const postId = String(body.payload?.postId ?? "");
    const remote = await fetchBackendJson(`/posts/${encodeURIComponent(postId)}/reactions`, {
      method: "POST",
      body: JSON.stringify({ reactionType: "LIKE" }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, { source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const post = s.posts.find((p) => p.id === postId);
    if (post) post.likes += 1;
    return backendJsonResponse(s, { source: "preview-fallback", correlationId });
  }

  if (body.action === "ADD_COMMENT") {
    const postId = String(body.payload?.postId ?? "");
    const text = String(body.payload?.body ?? "").trim();
    if (!postId || text.length < 2) return NextResponse.json({ error: "Invalid comment" }, { status: 400 });

    const remote = await fetchBackendJson(`/posts/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: text }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, { status: 201, source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const post = s.posts.find((p) => p.id === postId);
    if (!post) return NextResponse.json({ error: "Invalid comment" }, { status: 400 });
    post.comments.push({ id: `cm-${crypto.randomUUID().slice(0, 8)}`, authorName: "Farmer Member", body: text });
    return backendJsonResponse(s, { status: 201, source: "preview-fallback", correlationId });
  }

  if (body.action === "REPORT_POST") {
    const parsed = ReportSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson("/moderation/reports", {
      method: "POST",
      body: JSON.stringify({
        entityType: "POST",
        entityId: parsed.data.postId,
        reason: parsed.data.reason,
        details: parsed.data.details,
      }),
      bearerToken,
      correlationId,
    });
    if (remote.ok) {
      return backendJsonResponse(remote.data, { status: 201, source: "spring-boot", correlationId });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const post = s.posts.find((p) => p.id === parsed.data.postId);
    const created = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      entityType: "POST" as const,
      entityId: parsed.data.postId,
      reason: parsed.data.reason,
      details: parsed.data.details,
      postSnippet: post?.body.slice(0, 120),
      status: "OPEN" as const,
      createdAt: now,
    };
    s.reports.unshift(created);
    return backendJsonResponse(s, { status: 201, source: "preview-fallback", correlationId });
  }

  if (body.action === "DECIDE_REPORT") {
    const parsed = DecisionSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const remote = await fetchBackendJson(
      `/admin/moderation/reports/${encodeURIComponent(parsed.data.id)}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: parsed.data.status }),
        bearerToken,
        correlationId,
      }
    );
    if (remote.ok) {
      return backendJsonResponse(remote.data, { source: "spring-boot", correlationId, isPrivate: true });
    }
    if (!shouldFallbackToPreview(remote.reason)) {
      return backendErrorResponse(remote, correlationId);
    }

    const rep = s.reports.find((r) => r.id === parsed.data.id);
    if (!rep) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    rep.status = parsed.data.status;
    if (rep.status === "ACTION_TAKEN") {
      const target = s.posts.find((p) => p.id === rep.entityId);
      if (target) target.status = "REMOVED";
    }
    logModerationAudit("MODERATION_DECISION", rep.id, `Resolved report (${rep.reason}) -> ${rep.status}`);
    return backendJsonResponse(s, { source: "preview-fallback", correlationId, isPrivate: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

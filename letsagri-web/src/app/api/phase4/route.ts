import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPhase4State, logModerationAudit } from "@/lib/phase4-store";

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

export async function GET() {
  return NextResponse.json(getPhase4State());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const s = getPhase4State();
  const now = new Date().toISOString();

  if (body.action === "TOGGLE_JOIN") {
    const comm = s.communities.find((c) => c.id === body.payload?.id);
    if (!comm) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (comm.visibility === "PUBLIC") {
      comm.joined = !comm.joined;
      comm.memberCount += comm.joined ? 1 : -1;
    }
    return NextResponse.json(s);
  }

  if (body.action === "CREATE_POST") {
    const parsed = CreatePostSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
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
    return NextResponse.json(s, { status: 201 });
  }

  if (body.action === "LIKE_POST") {
    const post = s.posts.find((p) => p.id === body.payload?.postId);
    if (post) post.likes += 1;
    return NextResponse.json(s);
  }

  if (body.action === "ADD_COMMENT") {
    const post = s.posts.find((p) => p.id === body.payload?.postId);
    const text = String(body.payload?.body ?? "").trim();
    if (!post || text.length < 2) return NextResponse.json({ error: "Invalid comment" }, { status: 400 });
    post.comments.push({ id: `cm-${crypto.randomUUID().slice(0, 8)}`, authorName: "Farmer Member", body: text });
    return NextResponse.json(s, { status: 201 });
  }

  if (body.action === "REPORT_POST") {
    const parsed = ReportSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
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
    return NextResponse.json(s, { status: 201 });
  }

  if (body.action === "DECIDE_REPORT") {
    const parsed = DecisionSchema.safeParse(body.payload);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const rep = s.reports.find((r) => r.id === parsed.data.id);
    if (!rep) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    rep.status = parsed.data.status;
    if (rep.status === "ACTION_TAKEN") {
      const target = s.posts.find((p) => p.id === rep.entityId);
      if (target) target.status = "REMOVED";
    }
    logModerationAudit("MODERATION_DECISION", rep.id, `Resolved report (${rep.reason}) -> ${rep.status}`);
    return NextResponse.json(s);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

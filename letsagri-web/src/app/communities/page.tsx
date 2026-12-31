"use client";

import { FormEvent, useEffect, useState } from "react";
import { Flag, Lock, MessageCircle, Send, ThumbsUp, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import type { CommunityPostView, CommunityView } from "@/lib/phase4-store";

interface Phase4Snapshot {
  communities: CommunityView[];
  posts: CommunityPostView[];
}

export default function CommunitiesPage() {
  const [data, setData] = useState<Phase4Snapshot | null>(null);
  const [selectedId, setSelectedId] = useState("comm-1");
  const [newPost, setNewPost] = useState("");
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/phase4", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: Phase4Snapshot) => {
        if (active) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const toggleJoin = async (id: string) => {
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_JOIN", payload: { id } }),
    });
    if (res.ok) setData(await res.json());
  };

  const publishPost = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_POST", payload: { communityId: selectedId, body: newPost } }),
    });
    if (res.ok) {
      setData(await res.json());
      setNewPost("");
      flash("Post published as peer discussion (not verified agronomic advice).");
    }
  };

  const likePost = async (postId: string) => {
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "LIKE_POST", payload: { postId } }),
    });
    if (res.ok) setData(await res.json());
  };

  const addComment = async (postId: string) => {
    const text = (commentMap[postId] ?? "").trim();
    if (text.length < 2) return;
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_COMMENT", payload: { postId, body: text } }),
    });
    if (res.ok) {
      setData(await res.json());
      setCommentMap({ ...commentMap, [postId]: "" });
    }
  };

  const reportPost = async (postId: string) => {
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REPORT_POST",
        payload: { postId, reason: "UNSAFE_ADVICE", details: "Flagged from community feed for moderator review." },
      }),
    });
    if (res.ok) {
      setData(await res.json());
      flash("Reported to Admin Moderation Queue.");
    }
  };

  const selected = data?.communities.find((c) => c.id === selectedId);
  const visiblePosts = (data?.posts ?? []).filter((p) => p.communityId === selectedId && p.status === "ACTIVE");

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              Farmer Communities
            </h1>
            <p className="text-sm text-ink-muted">
              Peer discussions moderated for trust & safety. Posts are not verified agronomic advice unless expert-reviewed.
            </p>
          </div>
          <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            Phase 4 • Moderated Groups
          </span>
        </div>

        {notice && (
          <div className="mb-4 rounded-2xl border border-brand-forest/30 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
            {notice}
          </div>
        )}

        {!data ? (
          <div className="h-64 animate-pulse rounded-3xl bg-border/50" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <aside className="space-y-3 lg:col-span-4">
              {data.communities.map((comm) => (
                <button
                  key={comm.id}
                  type="button"
                  onClick={() => setSelectedId(comm.id)}
                  className={`w-full rounded-3xl border p-4 text-left transition ${
                    comm.id === selectedId ? "border-brand-forest bg-surface shadow-md" : "border-border bg-surface/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{comm.name}</span>
                    {comm.visibility === "PRIVATE" && <Lock className="h-4 w-4 text-status-warn" />}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{comm.cropOrTopic} • {comm.region} • {comm.memberCount} members</p>
                  <p className="mt-1.5 text-xs text-ink/80">{comm.description}</p>
                </button>
              ))}
            </aside>

            <section className="space-y-4 lg:col-span-8">
              {selected && (
                <div className="rounded-3xl border border-border bg-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
                        <Users className="h-5 w-5 text-brand-forest" /> {selected.name}
                      </h2>
                      <p className="text-xs text-ink-muted">Rules: {selected.rules}</p>
                    </div>
                    {selected.visibility === "PUBLIC" ? (
                      <button
                        type="button"
                        onClick={() => toggleJoin(selected.id)}
                        className={`min-h-[40px] rounded-full px-5 text-xs font-semibold ${
                          selected.joined ? "border border-border bg-canvas text-ink" : "bg-brand-forest text-white"
                        }`}
                      >
                        {selected.joined ? "Joined" : "Join Group"}
                      </button>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                        Private • Approval Required
                      </span>
                    )}
                  </div>
                </div>
              )}

              {selected?.visibility === "PRIVATE" ? (
                <div className="rounded-3xl border border-border bg-surface p-10 text-center text-sm text-ink-muted">
                  <Lock className="mx-auto mb-2 h-8 w-8 text-status-warn" />
                  Server-side access control blocks non-members from viewing private group posts (`403 Forbidden`).
                </div>
              ) : (
                <>
                  <form onSubmit={publishPost} className="space-y-3 rounded-3xl border border-border bg-surface p-5">
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                      placeholder="Share an observation or question with fellow farmers (no unverified chemical dosages)..."
                      className="w-full rounded-xl border border-border p-3 text-sm"
                    />
                    <button type="submit" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-forest px-5 text-xs font-semibold text-white">
                      <Send className="h-3.5 w-3.5" /> Post Update
                    </button>
                  </form>

                  <div className="space-y-4">
                    {visiblePosts.map((post) => (
                      <article key={post.id} className="rounded-3xl border border-border bg-surface p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{post.authorName}</span>
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] text-ink-muted">
                            {post.expertVerified ? "Expert Reviewed" : "Community Discussion"}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-ink/90">{post.body}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                          <button type="button" onClick={() => likePost(post.id)} className="inline-flex items-center gap-1 hover:text-brand-forest">
                            <ThumbsUp className="h-3.5 w-3.5" /> {post.likes} Helpful
                          </button>
                          <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {post.comments.length} Replies</span>
                          <button type="button" onClick={() => reportPost(post.id)} className="ml-auto inline-flex items-center gap-1 text-status-alert hover:underline">
                            <Flag className="h-3.5 w-3.5" /> Report
                          </button>
                        </div>

                        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
                          {post.comments.map((cm) => (
                            <p key={cm.id} className="rounded-xl bg-canvas px-3 py-2 text-xs">
                              <strong>{cm.authorName}:</strong> {cm.body}
                            </p>
                          ))}
                          <div className="flex gap-2">
                            <input
                              value={commentMap[post.id] ?? ""}
                              onChange={(e) => setCommentMap({ ...commentMap, [post.id]: e.target.value })}
                              placeholder="Add a reply..."
                              className="min-h-[38px] flex-1 rounded-full border border-border px-3 text-xs"
                            />
                            <button type="button" onClick={() => addComment(post.id)} className="min-h-[38px] rounded-full bg-brand-sage-soft px-4 text-xs font-semibold text-brand-forest">
                              Reply
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

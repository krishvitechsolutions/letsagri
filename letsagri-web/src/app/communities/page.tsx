"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Flag, Lock, MessageCircle, Plus, Search, Send, ThumbsUp, Users, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { CommunityPostView, CommunityView } from "@/lib/phase4-store";

interface Phase4Snapshot {
  communities: CommunityView[];
  posts: CommunityPostView[];
}

export default function CommunitiesPage() {
  const { locale, session } = useApp();
  const isHi = locale === "hi";
  const isLoggedIn = session.authenticated;
  const [data, setData] = useState<Phase4Snapshot | null>(null);
  const [selectedId, setSelectedId] = useState("comm-1");
  const [groupSearch, setGroupSearch] = useState("");
  const [langFilter, setLangFilter] = useState<"all" | "en" | "hi">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroup, setNewGroup] = useState({
    name: "",
    cropOrTopic: "Wheat",
    region: "",
    language: "en" as "en" | "hi",
    visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
    description: "",
  });
  const [newPost, setNewPost] = useState("");
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const showError = (status: number, fallback: string) => {
    setErrorMsg(status === 401 ? "Please sign in first to perform this action." : status === 403 ? "You do not have permission for this group action." : fallback);
  };

  const toggleJoin = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_JOIN", payload: { id } }),
    });
    if (res.ok) setData(await res.json());
    else showError(res.status, "Unable to update membership right now.");
  };

  const publishPost = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_POST", payload: { communityId: selectedId, body: newPost } }),
    });
    if (res.ok) {
      setData(await res.json());
      setNewPost("");
      flash("Post published as peer discussion (not verified agronomic advice).");
    } else {
      showError(res.status, "Unable to publish post. Please check your text and try again.");
    }
  };

  const likePost = async (postId: string) => {
    setErrorMsg(null);
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "LIKE_POST", payload: { postId } }),
    });
    if (res.ok) setData(await res.json());
    else showError(res.status, "Unable to record reaction right now.");
  };

  const addComment = async (postId: string) => {
    const text = (commentMap[postId] ?? "").trim();
    if (text.length < 2) return;
    setErrorMsg(null);
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_COMMENT", payload: { postId, body: text } }),
    });
    if (res.ok) {
      setData(await res.json());
      setCommentMap({ ...commentMap, [postId]: "" });
    } else {
      showError(res.status, "Unable to post comment right now.");
    }
  };

  const reportPost = async (postId: string) => {
    setErrorMsg(null);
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
      flash("Reported to the moderation team for review.");
    } else {
      showError(res.status, "Unable to submit report right now.");
    }
  };

  const createCommunity = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/phase4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_COMMUNITY", payload: newGroup }),
    });
    if (res.ok) {
      const updated: Phase4Snapshot = await res.json();
      setData(updated);
      if (updated.communities[0]) setSelectedId(updated.communities[0].id);
      setShowCreateModal(false);
      setNewGroup({ name: "", cropOrTopic: "Wheat", region: "", language: "en", visibility: "PUBLIC", description: "" });
      flash(isHi ? "नया किसान समूह बन गया।" : "Community group created successfully.");
    } else {
      showError(res.status, "Unable to create community right now.");
    }
  };

  const filteredCommunities = (data?.communities ?? []).filter((c) => {
    if (langFilter !== "all" && c.language !== langFilter) return false;
    if (groupSearch.trim()) {
      const q = groupSearch.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.cropOrTopic.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selected = data?.communities.find((c) => c.id === selectedId);
  const visiblePosts = (data?.posts ?? []).filter((p) => p.communityId === selectedId && p.status === "ACTIVE");

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              {isHi ? "किसान समुदाय" : "Farmer Communities"}
            </h1>
            <p className="text-sm text-ink-muted">
              {isHi
                ? "सुरक्षा व भरोसे के लिए मॉडरेटेड चर्चा समूह। पोस्ट विशेषज्ञ समीक्षा के बिना प्रमाणित सलाह नहीं हैं।"
                : "Peer discussions moderated for trust & safety. Posts are not verified agronomic advice unless expert-reviewed."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
              {isHi ? "मॉडरेटेड किसान समूह" : "Moderated Farmer Groups"}
            </span>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-forest px-4 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isHi ? "नया समूह बनाएं" : "Create Group"}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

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
              <div className="space-y-2 rounded-3xl border border-border bg-surface p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                  <input
                    value={groupSearch}
                    onChange={(e) => setGroupSearch(e.target.value)}
                    placeholder={isHi ? "फ़सल, राज्य या समूह खोजें..." : "Search crop, state, or group..."}
                    className="min-h-[38px] w-full rounded-full border border-border bg-canvas pl-9 pr-3 text-xs outline-none focus:border-brand-forest"
                  />
                </div>
                <div className="flex gap-1.5">
                  {(["all", "en", "hi"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLangFilter(code)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        langFilter === code ? "bg-brand-forest text-white" : "bg-canvas text-ink-muted"
                      }`}
                    >
                      {code === "all" ? (isHi ? "सभी" : "All") : code === "hi" ? "हिन्दी" : "English"}
                    </button>
                  ))}
                </div>
              </div>
              {filteredCommunities.map((comm) => (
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
                      isLoggedIn ? (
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
                        <Link
                          href="/login?next=/communities"
                          className="inline-flex min-h-[40px] items-center rounded-full bg-brand-forest px-5 text-xs font-semibold text-white"
                        >
                          {isHi ? "जुड़ने के लिए लॉगिन करें" : "Sign in to Join"}
                        </Link>
                      )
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
                  <Lock className="mx-auto mb-2 h-8 w-8 text-status-warn" aria-hidden="true" />
                  {isHi
                    ? "केवल सदस्यों के लिए — पोस्ट देखने हेतु समूह में शामिल होने की अनुमति आवश्यक है।"
                    : "Members-only group — join approval is required before viewing posts."}
                </div>
              ) : (
                <>
                  {isLoggedIn ? (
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
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-surface p-5">
                      <p className="text-sm text-ink-muted">
                        {isHi
                          ? "समूह में जुड़ने, पोस्ट करने, उत्तर देने या रिपोर्ट करने के लिए लॉगिन करें।"
                          : "Sign in to join groups, publish updates, reply, react, or report unsafe advice."}
                      </p>
                      <Link
                        href="/login?next=/communities"
                        className="inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-brand-forest px-5 text-xs font-semibold text-white"
                      >
                        {isHi ? "पोस्ट करने के लिए लॉगिन करें" : "Sign In to Post"}
                      </Link>
                    </div>
                  )}

                  <div className="space-y-4">
                    {visiblePosts.length === 0 ? (
                      <div className="rounded-3xl border border-border bg-surface p-8 text-center text-sm text-ink-muted">
                        No posts in this group yet. Share the first observation or question above.
                      </div>
                    ) : visiblePosts.map((post) => (
                      <article key={post.id} className="rounded-3xl border border-border bg-surface p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{post.authorName}</span>
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] text-ink-muted">
                            {post.expertVerified ? "Expert Reviewed" : "Community Discussion"}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-ink/90">{post.body}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                          {isLoggedIn ? (
                            <button type="button" onClick={() => likePost(post.id)} className="inline-flex items-center gap-1 hover:text-brand-forest">
                              <ThumbsUp className="h-3.5 w-3.5" /> {post.likes} Helpful
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <ThumbsUp className="h-3.5 w-3.5" /> {post.likes} Helpful
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {post.comments.length} Replies</span>
                          {isLoggedIn && (
                            <button type="button" onClick={() => reportPost(post.id)} className="ml-auto inline-flex items-center gap-1 text-status-alert hover:underline">
                              <Flag className="h-3.5 w-3.5" /> Report
                            </button>
                          )}
                        </div>

                        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
                          {post.comments.map((cm) => (
                            <p key={cm.id} className="rounded-xl bg-canvas px-3 py-2 text-xs">
                              <strong>{cm.authorName}:</strong> {cm.body}
                            </p>
                          ))}
                          {isLoggedIn && (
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
                          )}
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
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-ink-muted hover:bg-canvas"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 id="create-group-title" className="text-lg font-bold text-ink">
              {isHi ? "नया किसान समूह बनाएं" : "Create Farmer Community"}
            </h2>
            {!isLoggedIn ? (
              <div className="mt-4 space-y-3 rounded-2xl bg-canvas p-4 text-center text-sm">
                <p className="text-ink-muted">
                  {isHi ? "नया समूह बनाने के लिए कृपया लॉगिन करें।" : "Please sign in to create a moderated farmer group."}
                </p>
                <Link href="/login?next=/communities" className="inline-flex min-h-[40px] items-center rounded-full bg-brand-forest px-5 text-xs font-semibold text-white">
                  {isHi ? "लॉगिन करें" : "Sign In"}
                </Link>
              </div>
            ) : (
              <form onSubmit={createCommunity} className="mt-4 space-y-3 text-sm">
                <input
                  required
                  minLength={3}
                  placeholder={isHi ? "समूह का नाम" : "Group name"}
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-border px-3"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder={isHi ? "फ़सल / विषय" : "Crop or topic"}
                    value={newGroup.cropOrTopic}
                    onChange={(e) => setNewGroup({ ...newGroup, cropOrTopic: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-border px-3"
                  />
                  <input
                    required
                    placeholder={isHi ? "क्षेत्र / राज्य" : "State or region"}
                    value={newGroup.region}
                    onChange={(e) => setNewGroup({ ...newGroup, region: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-border px-3"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newGroup.language}
                    onChange={(e) => setNewGroup({ ...newGroup, language: e.target.value as "en" | "hi" })}
                    className="min-h-[42px] w-full rounded-xl border border-border px-2"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी</option>
                  </select>
                  <select
                    value={newGroup.visibility}
                    onChange={(e) => setNewGroup({ ...newGroup, visibility: e.target.value as "PUBLIC" | "PRIVATE" })}
                    className="min-h-[42px] w-full rounded-xl border border-border px-2"
                  >
                    <option value="PUBLIC">{isHi ? "सार्वजनिक" : "Public"}</option>
                    <option value="PRIVATE">{isHi ? "निजी (स्वीकृति)" : "Private"}</option>
                  </select>
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder={isHi ? "समूह का उद्देश्य लिखें..." : "Short description and purpose..."}
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                  className="w-full rounded-xl border border-border p-3"
                />
                <button type="submit" className="min-h-[44px] w-full rounded-full bg-brand-forest font-semibold text-white">
                  {isHi ? "समूह प्रकाशित करें" : "Create Group"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}

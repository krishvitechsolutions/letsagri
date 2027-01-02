"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BadgeCheck, BarChart3, CheckCircle2, ClipboardList, Flag, Layers, Newspaper, Settings, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { ModerationReportView } from "@/lib/phase4-store";
import type {
  Article,
  AuditEvent,
  EnquiryRecord,
  EnquiryStatus,
  ProductCategory,
  SiteConfig,
  VerificationItem,
  VerificationStatus,
} from "@/lib/types";

interface AdminState {
  siteConfig: SiteConfig;
  categories: ProductCategory[];
  articles: Article[];
  enquiries: EnquiryRecord[];
  auditEvents: AuditEvent[];
}

export default function AdminCmsPage() {
  const { refreshSiteConfig } = useApp();
  const [data, setData] = useState<AdminState | null>(null);
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [reports, setReports] = useState<ModerationReportView[]>([]);
  const [intel, setIntel] = useState<{
    languages: { code: string; displayName: string; nativeName: string; status: string; coveragePct: number; fallbackCode: string }[];
    kpis: Record<string, number>;
  } | null>(null);
  const [tab, setTab] = useState<"settings" | "categories" | "articles" | "enquiries" | "verifications" | "moderation" | "analytics" | "audit">("settings");
  const [notice, setNotice] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms
  const [brandForm, setBrandForm] = useState<Partial<SiteConfig>>({});
  const [catSlug, setCatSlug] = useState("");
  const [catEn, setCatEn] = useState("");
  const [catHi, setCatHi] = useState("");
  const [catApproval, setCatApproval] = useState(false);

  const [artTitle, setArtTitle] = useState("");
  const [artCategory, setArtCategory] = useState("Sustainable Farming");
  const [artSummary, setArtSummary] = useState("");
  const [artBody, setArtBody] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin", { cache: "no-store" }).then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          if (active) setAuthRequired(true);
          return null;
        }
        return r.ok ? r.json() : null;
      }),
      fetch("/api/phase2", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase4", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/phase8", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([adminJson, p2Json, p4Json, p8Json]) => {
        if (!active) return;
        if (adminJson) {
          setData(adminJson);
          setBrandForm(adminJson.siteConfig);
        }
        if (p2Json?.verifications) setVerifications(p2Json.verifications);
        if (p4Json?.reports) setReports(p4Json.reports);
        if (p8Json) setIntel(p8Json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateLanguageStatus = async (code: string, status: "PLANNED" | "REVIEW" | "LIVE") => {
    setErrorMsg(null);
    const res = await fetch("/api/phase8", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_LANG_STATUS", payload: { code, status } }),
    });
    if (res.ok) {
      setIntel(await res.json());
      flash(`Language "${code}" set to ${status}.`);
    } else {
      setErrorMsg(res.status === 401 || res.status === 403 ? "Staff sign-in required to update language status." : "Unable to update language status.");
    }
  };

  const decideVerification = async (id: string, status: VerificationStatus) => {
    const res = await fetch("/api/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "DECIDE_VERIFICATION",
        payload: { id, status, reason: `Admin decision: ${status}` },
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setVerifications(updated.verifications ?? []);
      const adminRes = await fetch("/api/admin", { cache: "no-store" });
      if (adminRes.ok) setData(await adminRes.json());
      flash(`Verification updated to ${status} + audit logged.`);
    }
  };

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_SITE_CONFIG", payload: brandForm }),
    });
    if (res.ok) {
      setData(await res.json());
      await refreshSiteConfig();
      flash("Branding & site settings updated live across the site + audit logged.");
    }
  };

  const addCategory = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_CATEGORY",
        payload: { slug: catSlug, nameEn: catEn, nameHi: catHi, requiresApproval: catApproval },
      }),
    });
    if (res.ok) {
      setData(await res.json());
      setCatSlug("");
      setCatEn("");
      setCatHi("");
      setCatApproval(false);
      flash("New configurable category added + audit logged.");
    }
  };

  const addArticle = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_ARTICLE",
        payload: {
          locale: "en",
          category: artCategory,
          title: artTitle,
          summary: artSummary,
          body: artBody,
          status: "PUBLISHED",
        },
      }),
    });
    if (res.ok) {
      setData(await res.json());
      setArtTitle("");
      setArtSummary("");
      setArtBody("");
      flash("Article published + audit logged.");
    }
  };

  const triageEnquiry = async (id: string, status: EnquiryStatus) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TRIAGE_ENQUIRY", payload: { id, status } }),
    });
    if (res.ok) {
      setData(await res.json());
      flash(`Enquiry marked ${status} + audit logged.`);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
              Admin CMS & Governance Console
            </h1>
            <p className="text-sm text-ink-muted">
              No hardcoding: manage branding, categories, content, enquiries, and immutable audit logs here.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5" /> Phase 1 Preview (ROLE_ADMIN enforced in Spring Boot)
          </span>
        </div>

        {notice && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-status-healthy/30 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-status-healthy" /> {notice}
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="mb-5 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "settings", label: "Brand & Settings", icon: Settings },
            { id: "categories", label: "Categories", icon: Layers },
            { id: "articles", label: "Articles", icon: Newspaper },
            { id: "enquiries", label: "Enquiries", icon: ClipboardList },
            { id: "verifications", label: "Verifications", icon: BadgeCheck },
            { id: "moderation", label: "Moderation", icon: Flag },
            { id: "analytics", label: "Analytics & Languages", icon: BarChart3 },
            { id: "audit", label: "Audit Log", icon: ShieldAlert },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
                tab === item.id
                  ? "bg-brand-forest text-white"
                  : "border border-border bg-surface text-ink-muted hover:border-brand-forest/40"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {authRequired ? (
          <div className="rounded-3xl border border-border bg-surface p-10 text-center">
            <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-status-warn" aria-hidden="true" />
            <h2 className="text-xl font-bold text-ink">Staff sign-in required</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
              Admin CMS and moderation controls require a verified staff account (ROLE_ADMIN).
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
            >
              Go to Staff Sign In
            </Link>
          </div>
        ) : !data ? (
          <div className="h-64 animate-pulse rounded-3xl bg-border/50" />
        ) : (
          <div className="rounded-3xl border border-border bg-surface p-6">
            {tab === "settings" && (
              <form onSubmit={saveSettings} className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["brandName", "Brand Name"],
                    ["ratingText", "Hero Rating Badge"],
                    ["userCountText", "Hero User Count Badge"],
                    ["supportEmail", "Support Email"],
                    ["supportPhone", "Support Phone"],
                    ["headquarters", "Headquarters / Reach"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="space-y-1 text-sm">
                    <span className="font-medium">{label}</span>
                    <input
                      required
                      value={String(brandForm[key] ?? "")}
                      onChange={(e) => setBrandForm({ ...brandForm, [key]: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-border px-3"
                    />
                  </label>
                ))}
                <label className="space-y-1 text-sm sm:col-span-2">
                  <span className="font-medium">Tagline (English)</span>
                  <input
                    required
                    value={String(brandForm.taglineEn ?? "")}
                    onChange={(e) => setBrandForm({ ...brandForm, taglineEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-border px-3"
                  />
                </label>
                <label className="space-y-1 text-sm sm:col-span-2">
                  <span className="font-medium">Tagline (Hindi)</span>
                  <input
                    required
                    value={String(brandForm.taglineHi ?? "")}
                    onChange={(e) => setBrandForm({ ...brandForm, taglineHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-border px-3"
                  />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" className="min-h-[44px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                    Save & Broadcast Changes
                  </button>
                </div>
              </form>
            )}

            {tab === "categories" && (
              <div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.categories.map((cat) => (
                    <div key={cat.id} className="rounded-2xl border border-border bg-canvas/50 p-4 text-sm">
                      <p className="font-semibold text-ink">{cat.nameEn} / {cat.nameHi}</p>
                      <p className="text-xs text-ink-muted">slug: <code>{cat.slug}</code></p>
                      <p className="mt-1 text-xs">
                        {cat.requiresApproval ? "Requires Seller Approval" : "Open Category"}
                      </p>
                    </div>
                  ))}
                </div>
                <form onSubmit={addCategory} className="grid gap-3 border-t border-border pt-5 sm:grid-cols-4">
                  <input required placeholder="slug (e.g. spices)" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                  <input required placeholder="Name (EN)" value={catEn} onChange={(e) => setCatEn(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                  <input required placeholder="नाम (HI)" value={catHi} onChange={(e) => setCatHi(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={catApproval} onChange={(e) => setCatApproval(e.target.checked)} />
                    Approval required
                  </label>
                  <button type="submit" className="min-h-[42px] rounded-full bg-brand-forest px-5 text-sm font-semibold text-white sm:col-span-4 sm:w-fit">
                    Add Configurable Category
                  </button>
                </form>
              </div>
            )}

            {tab === "articles" && (
              <div className="space-y-6">
                <form onSubmit={addArticle} className="grid gap-3 border-b border-border pb-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input required minLength={5} placeholder="Article Title" value={artTitle} onChange={(e) => setArtTitle(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                    <input required placeholder="Category" value={artCategory} onChange={(e) => setArtCategory(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                  </div>
                  <input required minLength={10} placeholder="Short summary" value={artSummary} onChange={(e) => setArtSummary(e.target.value)} className="min-h-[42px] rounded-xl border border-border px-3 text-sm" />
                  <textarea required minLength={20} rows={3} placeholder="Body text..." value={artBody} onChange={(e) => setArtBody(e.target.value)} className="rounded-xl border border-border p-3 text-sm" />
                  <button type="submit" className="min-h-[42px] w-fit rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                    Publish Article
                  </button>
                </form>

                <div className="space-y-2.5">
                  {data.articles.map((art) => (
                    <div key={art.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border p-4 text-sm">
                      <div>
                        <p className="font-semibold text-ink">{art.title}</p>
                        <p className="text-xs text-ink-muted">{art.category} • {art.locale.toUpperCase()} • {art.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "enquiries" && (
              <div className="space-y-3">
                {data.enquiries.map((enq) => (
                  <div key={enq.id} className="rounded-2xl border border-border p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{enq.fullName} <span className="text-xs font-normal text-ink-muted">({enq.enquiryType})</span></p>
                        <p className="text-xs text-ink-muted">{enq.phoneOrEmail} • {enq.state ?? "India"}</p>
                      </div>
                      <select
                        value={enq.status}
                        onChange={(e) => triageEnquiry(enq.id, e.target.value as EnquiryStatus)}
                        className="min-h-[36px] rounded-full border border-border bg-canvas px-3 text-xs font-semibold"
                      >
                        <option value="NEW">NEW</option>
                        <option value="IN_REVIEW">IN_REVIEW</option>
                        <option value="RESOLVED">RESOLVED</option>
                        <option value="SPAM">SPAM</option>
                      </select>
                    </div>
                    <p className="mt-2 text-xs text-ink/90">{enq.message}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "verifications" && (
              <div className="space-y-3">
                {verifications.map((ver) => (
                  <div key={ver.id} className="rounded-2xl border border-border p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">
                          {ver.fullName} <span className="text-xs font-normal text-ink-muted">({ver.entityType})</span>
                        </p>
                        <p className="text-xs text-ink-muted">{ver.phoneOrEmail} • {ver.region}</p>
                        {ver.decisionReason && (
                          <p className="mt-1 text-xs text-ink-muted">Reason: {ver.decisionReason}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold">{ver.status}</span>
                        <button type="button" onClick={() => decideVerification(ver.id, "APPROVED")} className="min-h-[34px] rounded-full bg-status-healthy px-3 text-xs font-semibold text-white">Approve</button>
                        <button type="button" onClick={() => decideVerification(ver.id, "CHANGES_REQUESTED")} className="min-h-[34px] rounded-full bg-status-warn px-3 text-xs font-semibold text-white">Request Changes</button>
                        <button type="button" onClick={() => decideVerification(ver.id, "REJECTED")} className="min-h-[34px] rounded-full bg-status-alert px-3 text-xs font-semibold text-white">Reject</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "moderation" && (
              <div className="space-y-3">
                {reports.length === 0 ? (
                  <p className="text-sm text-ink-muted">No open community reports. Flag a post on <code>/communities</code> to test moderation.</p>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="rounded-2xl border border-border p-4 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-ink">{rep.entityType} • {rep.reason}</p>
                          {rep.postSnippet && <p className="text-xs text-ink-muted">&ldquo;{rep.postSnippet}&rdquo;</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold">{rep.status}</span>
                          {rep.status === "OPEN" && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch("/api/phase4", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ action: "DECIDE_REPORT", payload: { id: rep.id, status: "ACTION_TAKEN" } }),
                                  });
                                  if (res.ok) {
                                    setReports((await res.json()).reports ?? []);
                                    const adminRes = await fetch("/api/admin", { cache: "no-store" });
                                    if (adminRes.ok) setData(await adminRes.json());
                                    flash("Content removed + audit logged.");
                                  }
                                }}
                                className="min-h-[34px] rounded-full bg-status-alert px-3 text-xs font-semibold text-white"
                              >
                                Remove Content
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch("/api/phase4", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ action: "DECIDE_REPORT", payload: { id: rep.id, status: "DISMISSED" } }),
                                  });
                                  if (res.ok) {
                                    setReports((await res.json()).reports ?? []);
                                    flash("Report dismissed + audit logged.");
                                  }
                                }}
                                className="min-h-[34px] rounded-full border border-border px-3 text-xs font-semibold"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "analytics" && intel && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(intel.kpis).map(([k, v]) => (
                    <div key={k} className="rounded-2xl border border-border bg-canvas/50 p-4">
                      <p className="text-[11px] uppercase tracking-wide text-ink-muted">{k.replace(/([A-Z])/g, " $1")}</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-brand-forest">{v}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-bold text-ink">Regional Language Rollout</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {intel.languages.map((lang) => (
                      <div key={lang.code} className="rounded-2xl border border-border p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{lang.displayName} ({lang.nativeName})</span>
                          <select
                            aria-label={`Status for ${lang.displayName}`}
                            value={lang.status}
                            onChange={(e) => updateLanguageStatus(lang.code, e.target.value as "PLANNED" | "REVIEW" | "LIVE")}
                            className="rounded-full border border-border bg-canvas px-2 py-0.5 text-[11px] font-semibold"
                          >
                            <option value="PLANNED">PLANNED</option>
                            <option value="REVIEW">REVIEW</option>
                            <option value="LIVE">LIVE</option>
                          </select>
                        </div>
                        <p className="mt-1 text-ink-muted">Coverage: <strong className="tabular-nums">{lang.coveragePct}%</strong> • Fallback: <code>{lang.fallbackCode}</code></p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "audit" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-ink-muted">
                      <th className="py-2 pr-4">Time (UTC)</th>
                      <th className="py-2 pr-4">Actor</th>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2">Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.auditEvents.map((ev) => (
                      <tr key={ev.id} className="border-b border-border/50">
                        <td className="py-2.5 pr-4 tabular-nums whitespace-nowrap text-ink-muted">
                          {ev.createdAt.replace("T", " ").slice(0, 19)}
                        </td>
                        <td className="py-2.5 pr-4 font-medium">{ev.actor}</td>
                        <td className="py-2.5 pr-4"><code>{ev.action}</code></td>
                        <td className="py-2.5 text-ink/90">{ev.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

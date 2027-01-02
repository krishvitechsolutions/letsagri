"use client";

import { FormEvent, useState } from "react";
import { CheckCircle2, Mail, Phone, Send } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { EnquiryType } from "@/lib/types";

export default function ContactPage() {
  const { siteConfig } = useApp();
  const [fullName, setFullName] = useState("");
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [state, setState] = useState("");
  const [enquiryType, setEnquiryType] = useState<EnquiryType>("FARMER");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phoneOrEmail, state, enquiryType, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Please check the required fields and try again.");
        return;
      }
      setSubmittedId(data.id);
      setFullName("");
      setPhoneOrEmail("");
      setState("");
      setMessage("");
    } catch {
      setError("Network unavailable. Please reconnect and retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
            Connect with {siteConfig.brandName}
          </h1>
          <p className="text-sm text-ink-muted">
            Submit farmer onboarding questions, agribusiness partnership requests, expert applications, or general support enquiries.
          </p>
          <div className="space-y-2 rounded-3xl border border-border bg-surface p-5 text-sm">
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-forest" /> {siteConfig.supportEmail}</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-forest" /> {siteConfig.supportPhone}</p>
            <p className="pt-1 text-xs text-ink-muted">
              Typically replies within 1–2 business days (Mon–Sat, IST). Please never share OTPs or passwords in enquiries.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 lg:col-span-3">
          {submittedId ? (
            <div className="space-y-3 py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-status-healthy" />
              <h2 className="text-xl font-bold">Enquiry Submitted</h2>
              <p className="text-sm text-ink-muted">
                Reference ID: <code className="rounded bg-canvas px-2 py-0.5">{submittedId}</code>. Our team will review your request and respond via your preferred contact channel.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="mt-2 min-h-[44px] rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
              >
                Send Another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
                  {error}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Full Name *</span>
                  <input
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-border bg-canvas/50 px-3"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Phone or Email *</span>
                  <input
                    required
                    minLength={5}
                    value={phoneOrEmail}
                    onChange={(e) => setPhoneOrEmail(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-border bg-canvas/50 px-3"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">State / Region</span>
                  <input
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. Madhya Pradesh"
                    className="min-h-[44px] w-full rounded-xl border border-border bg-canvas/50 px-3"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Enquiry Type *</span>
                  <select
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value as EnquiryType)}
                    className="min-h-[44px] w-full rounded-xl border border-border bg-canvas/50 px-3"
                  >
                    <option value="FARMER">Farmer</option>
                    <option value="BUSINESS">Business Seller</option>
                    <option value="BUYER">Buyer</option>
                    <option value="EXPERT">Agriculture Expert</option>
                    <option value="PARTNER">Partner / FPO</option>
                    <option value="GENERAL">General</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-sm">
                <span className="font-medium">Message *</span>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas/50 p-3"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-6 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Submit Enquiry"}
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

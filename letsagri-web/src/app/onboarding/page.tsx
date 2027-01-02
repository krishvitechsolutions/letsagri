"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { CheckCircle2, ShieldCheck, UserPlus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";
import type { AccountType } from "@/lib/types";

export default function OnboardingPage() {
  const { locale, siteConfig } = useApp();
  const isHi = locale === "hi";
  const [step, setStep] = useState<"FORM" | "OTP" | "DONE">("FORM");
  const [accountType, setAccountType] = useState<AccountType>("FARMER");
  const [fullName, setFullName] = useState("");
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [locationConsent, setLocationConsent] = useState(true);
  const [notificationsConsent, setNotificationsConsent] = useState(true);
  const [aiTrainingOptIn, setAiTrainingOptIn] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [registeredId, setRegisteredId] = useState<string | null>(null);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!termsAccepted) {
      setError("Please accept the platform terms and privacy notice.");
      return;
    }
    const res = await fetch("/api/phase2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REGISTER",
        payload: {
          fullName,
          phoneOrEmail,
          locale,
          accountType,
          state,
          district,
          businessName: accountType === "BUSINESS" ? businessName : undefined,
          termsAccepted: true,
          locationConsent,
          notificationsConsent,
          aiTrainingOptIn,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError("Please verify all required fields.");
      return;
    }
    setRegisteredId(json.account.id);
    setStep("OTP");
  };

  const handleOtp = (e: FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length < 4) {
      setError("Enter the 6-digit demo OTP (e.g. 123456).");
      return;
    }
    setError(null);
    setStep("DONE");
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage-soft px-3 py-1 text-xs font-semibold text-brand-forest">
            <UserPlus className="h-3.5 w-3.5" /> {isHi ? "ऑनबोर्डिंग • स्पष्ट सहमति" : "Onboarding • Explicit Consents"}
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold text-ink">
            {isHi ? `${siteConfig.brandName} से जुड़ें` : `Join ${siteConfig.brandName}`}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isHi
              ? "किसान, व्यवसाय विक्रेता या कृषि विशेषज्ञ के रूप में पंजीकरण करें। सत्यापन बैज समीक्षा के बाद ही दिखाई देता है।"
              : "Register as a Farmer, Business Seller, or Agriculture Expert. All verification badges require admin review."}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-2xl border border-status-alert/30 bg-red-50 px-4 py-3 text-sm text-red-900">
              {error}
            </div>
          )}

          {step === "FORM" && (
            <form onSubmit={handleRegister} className="space-y-4 text-sm">
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: "FARMER", label: isHi ? "किसान / FPO" : "Farmer / FPO", hint: isHi ? "फ़सल ट्रैक व उपज लिस्टिंग" : "Track crops & list produce" },
                    { id: "BUSINESS", label: isHi ? "कृषि व्यवसाय" : "Agri Business", hint: isHi ? "बीज व जैविक इनपुट" : "List seeds & organic inputs" },
                    { id: "EXPERT", label: isHi ? "कृषि विशेषज्ञ" : "Agronomy Expert", hint: isHi ? "प्रमाणित सलाह दें" : "Share credential-backed advice" },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setAccountType(role.id)}
                    className={`min-h-[54px] rounded-2xl border px-3 py-2 text-left transition ${
                      accountType === role.id
                        ? "border-brand-forest bg-brand-forest text-white"
                        : "border-border bg-canvas text-ink"
                    }`}
                  >
                    <p className="text-xs font-semibold">{role.label}</p>
                    <p className={`text-[11px] ${accountType === role.id ? "text-white/80" : "text-ink-muted"}`}>{role.hint}</p>
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium">Full Name *</span>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                </label>
                <label className="space-y-1">
                  <span className="font-medium">Phone or Email *</span>
                  <input required value={phoneOrEmail} onChange={(e) => setPhoneOrEmail(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                </label>
              </div>

              {accountType === "BUSINESS" && (
                <label className="block space-y-1">
                  <span className="font-medium">Registered Business Name *</span>
                  <input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                </label>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-medium">State *</span>
                  <input required value={state} onChange={(e) => setState(e.target.value)} placeholder="e.g. Madhya Pradesh" className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                </label>
                <label className="space-y-1">
                  <span className="font-medium">District *</span>
                  <input required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Sehore" className="min-h-[44px] w-full rounded-xl border border-border px-3" />
                </label>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-canvas p-4 text-xs">
                <p className="font-semibold text-ink flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-forest" /> Privacy & Explicit Consents (v3.0)
                </p>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5 accent-brand-forest" />
                  <span>I accept the platform terms & privacy notice (required).</span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={locationConsent} onChange={(e) => setLocationConsent(e.target.checked)} className="mt-0.5 accent-brand-forest" />
                  <span>Allow approximate location for relevant weather & market listings (optional).</span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={notificationsConsent} onChange={(e) => setNotificationsConsent(e.target.checked)} className="mt-0.5 accent-brand-forest" />
                  <span>Receive crop reminders, enquiry updates & advisory notices (optional).</span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={aiTrainingOptIn} onChange={(e) => setAiTrainingOptIn(e.target.checked)} className="mt-0.5 accent-brand-forest" />
                  <span>{isHi ? "वैकल्पिक: आपकी फ़ोटो केवल आपकी अनुमति पर ही AI सुधार हेतु उपयोग होगी।" : "Optional: Your crop photos are never used for AI training unless you turn this on."}</span>
                </label>
              </div>

              <button type="submit" className="min-h-[48px] w-full rounded-full bg-brand-forest font-semibold text-white">
                {isHi ? "OTP सत्यापन पर आगे बढ़ें" : "Continue to Free OTP Verification"}
              </button>
            </form>
          )}

          {step === "OTP" && (
            <form onSubmit={handleOtp} className="space-y-4 text-center">
              <h2 className="text-xl font-bold text-ink">Verify Your Contact</h2>
              <p className="text-xs text-ink-muted">
                Preview mode: enter any 6-digit code (e.g. <code>123456</code>). In staging/prod, Spring Boot verifies hashed OTPs with max 5 attempts.
              </p>
              <input
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="mx-auto block min-h-[48px] w-48 rounded-xl border border-border text-center text-lg font-bold tracking-widest tabular-nums"
              />
              <button type="submit" className="min-h-[48px] w-full rounded-full bg-brand-forest font-semibold text-white">
                Confirm OTP
              </button>
            </form>
          )}

          {step === "DONE" && (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-status-healthy" />
              <h2 className="text-xl font-bold text-ink">Account Registered (Pending Verification)</h2>
              <p className="text-xs text-ink-muted">
                Account ID: <code>{registeredId}</code>. Your profile has been submitted for review — a verified badge is shown only after approval.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link href="/portal/profile" className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white">
                  Open Farm & Profile Portal
                </Link>
                <Link href="/" className="inline-flex min-h-[44px] items-center rounded-full border border-border px-6 text-sm font-semibold text-ink">
                  Back to Home
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

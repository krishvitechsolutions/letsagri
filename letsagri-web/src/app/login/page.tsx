"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, KeyRound, LogOut, ShieldCheck, Smartphone } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";

interface SessionState {
  authenticated: boolean;
  mode: "spring-boot" | "unconfigured";
  user?: { userId?: string; username?: string; roles?: string[] };
}

export default function LoginPage() {
  const { locale } = useApp();
  const isHi = locale === "hi";
  const [tab, setTab] = useState<"otp" | "admin">("otp");
  const [session, setSession] = useState<SessionState | null>(null);
  const [destination, setDestination] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: SessionState | null) => {
        if (active && json) setSession(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const requestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? "Unable to send OTP.");
        return;
      }
      setOtpSent(true);
      setNotice(isHi ? "OTP भेजा गया। कृपया कोड दर्ज करें।" : "OTP requested. Enter the verification code to continue.");
    } catch {
      setError("Network unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, code: otpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? "Invalid or expired OTP code.");
        return;
      }
      setSession({ authenticated: true, mode: "spring-boot", user: json });
      setOtpCode("");
      setNotice(isHi ? "सफलतापूर्वक लॉगिन हो गया।" : "Signed in securely via HttpOnly session cookie.");
    } catch {
      setError("Network unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const loginAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? "Invalid staff credentials.");
        return;
      }
      setSession({ authenticated: true, mode: "spring-boot", user: json });
      setPassword("");
      setNotice(isHi ? "स्टाफ लॉगिन सफल।" : "Signed in as staff. Admin routes are now unlocked.");
    } catch {
      setError("Network unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    await fetch("/api/auth/session", { method: "DELETE" });
    setSession((prev) => ({ authenticated: false, mode: prev?.mode ?? "spring-boot" }));
    setOtpSent(false);
    setNotice(isHi ? "लॉगआउट हो गया।" : "Signed out and session cookies cleared.");
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-lg px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-sage-soft text-brand-forest">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-ink">
              {isHi ? "लेट्सएग्री लॉगिन" : "Sign in to LetsAgri"}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {isHi
                ? "सुरक्षित सत्र कुकी (HttpOnly) के माध्यम से प्रमाणित पहुंच।"
                : "Authenticated access backed by Spring Boot JWTs stored in HttpOnly cookies."}
            </p>
          </div>

          {session?.mode === "unconfigured" && (
            <div className="mb-5 rounded-2xl border border-status-warn/40 bg-amber-50 p-4 text-xs text-amber-950">
              <strong>{isHi ? "प्रीव्यू मोड:" : "Preview Mode:"}</strong>{" "}
              {isHi
                ? "LETSAGRI_API_URL अभी सेट नहीं है। स्थानीय डेमो पेज बिना लॉगिन के काम करते हैं।"
                : "LETSAGRI_API_URL is not configured yet. Connect the Spring Boot API to enable live OTP and staff login."}
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded-2xl border border-status-healthy/40 bg-brand-sage-soft p-3 text-xs font-medium text-brand-deep">
              {notice}
            </div>
          )}
          {error && (
            <div role="alert" className="mb-4 rounded-2xl border border-status-alert/40 bg-red-50 p-3 text-xs font-medium text-red-900">
              {error}
            </div>
          )}

          {session?.authenticated ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-status-healthy" aria-hidden="true" />
              <p className="text-sm font-semibold text-ink">
                {isHi ? "सक्रिय सत्र" : "Active Session"}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[42px] items-center rounded-full bg-brand-forest px-5 text-sm font-semibold text-white"
                >
                  {isHi ? "डैशबोर्ड खोलें" : "Open Dashboard"}
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex min-h-[42px] items-center rounded-full border border-border px-5 text-sm font-semibold text-ink hover:bg-canvas"
                >
                  {isHi ? "एडमिन कंसोल" : "Admin Console"}
                </Link>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={signOut}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold text-ink-muted hover:bg-canvas"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? "लॉगआउट करें" : "Sign Out"}
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-canvas p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab("otp");
                    setError(null);
                  }}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition ${
                    tab === "otp" ? "bg-brand-forest text-white" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  {isHi ? "OTP लॉगिन" : "Farmer OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab("admin");
                    setError(null);
                  }}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition ${
                    tab === "admin" ? "bg-brand-forest text-white" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {isHi ? "स्टाफ / एडमिन" : "Staff / Admin"}
                </button>
              </div>

              {tab === "otp" ? (
                otpSent ? (
                  <form onSubmit={verifyOtp} className="space-y-4">
                    <div>
                      <label htmlFor="otp-code" className="mb-1 block text-xs font-semibold text-ink">
                        {isHi ? "OTP कोड" : "Verification Code"}
                      </label>
                      <input
                        id="otp-code"
                        required
                        minLength={4}
                        maxLength={8}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="6-digit OTP"
                        className="min-h-[44px] w-full rounded-xl border border-border px-3 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[44px] w-full rounded-full bg-brand-forest text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {isHi ? "OTP सत्यापित करें" : "Verify & Sign In"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={requestOtp} className="space-y-4">
                    <div>
                      <label htmlFor="otp-dest" className="mb-1 block text-xs font-semibold text-ink">
                        {isHi ? "फ़ोन या ईमेल" : "Phone Number or Email"}
                      </label>
                      <input
                        id="otp-dest"
                        required
                        minLength={5}
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="+91 98XXXXXX10 or farmer@example.com"
                        className="min-h-[44px] w-full rounded-xl border border-border px-3 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[44px] w-full rounded-full bg-brand-forest text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {isHi ? "OTP भेजें" : "Request OTP"}
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={loginAdmin} className="space-y-4">
                  <div>
                    <label htmlFor="admin-user" className="mb-1 block text-xs font-semibold text-ink">
                      {isHi ? "स्टाफ यूज़रनेम" : "Staff Username / Email"}
                    </label>
                    <input
                      id="admin-user"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin@letsagri.com"
                      className="min-h-[44px] w-full rounded-xl border border-border px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-pass" className="mb-1 block text-xs font-semibold text-ink">
                      {isHi ? "पासवर्ड" : "Password"}
                    </label>
                    <input
                      id="admin-pass"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-border px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[44px] w-full rounded-full bg-brand-forest text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {isHi ? "लॉगिन करें" : "Sign In"}
                  </button>
                </form>
              )}

              <p className="mt-6 text-center text-xs text-ink-muted">
                {isHi ? "नए उपयोगकर्ता हैं?" : "New to LetsAgri?"}{" "}
                <Link href="/onboarding" className="font-semibold text-brand-forest underline">
                  {isHi ? "पंजीकरण करें" : "Create an account"}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

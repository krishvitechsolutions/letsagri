"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, CheckCircle2, ShieldAlert, Smartphone, UserCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProviders";

export default function CropScanMobileOnlyPage() {
  const { locale } = useApp();
  const isHi = locale === "hi";

  const captureSteps = [
    {
      title: isHi ? "1. प्रभावित पत्ती की करीबी फ़ोटो" : "1. Affected leaf close-up",
      desc: isHi
        ? "सुबह या शाम की प्राकृतिक रोशनी में पत्ती के आगे और पीछे की स्पष्ट तस्वीर लें।"
        : "Take a sharp photo of the affected leaf (front & back) in natural daylight.",
    },
    {
      title: isHi ? "2. पूरे पौधे का दृश्य" : "2. Whole plant view",
      desc: isHi
        ? "पौधे की ऊंचाई और पत्तियों की स्थिति दिखाने के लिए थोड़ी दूर से फ़ोटो लें।"
        : "Step back to show overall plant posture, canopy, and affected branches.",
    },
    {
      title: isHi ? "3. आसपास के खेत का दृश्य" : "3. Wider plot view",
      desc: isHi
        ? "लक्षणों का फैलाव समझने के लिए आसपास के पौधों को एक फ्रेम में दिखाएं।"
        : "Capture nearby plants so agronomists can judge spread across your plot.",
    },
  ];

  const pilotCrops = isHi
    ? ["गेहूं (Wheat)", "धान (Rice)", "कपास (Cotton)", "टमाटर (Tomato)"]
    : ["Wheat", "Rice", "Cotton", "Tomato"];

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-brand-sage/35 bg-gradient-to-br from-brand-deep via-brand-deep to-brand-forest p-6 text-white shadow-xl sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-lime/40 bg-brand-lime/15 px-3.5 py-1 text-xs font-semibold text-brand-lime">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {isHi ? "केवल मोबाइल ऐप में उपलब्ध" : "Mobile App Only • Android-First"}
            </span>

            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight sm:text-4xl">
              {isHi ? "AI फसल स्कैन पायलट" : "AI Crop Scan Pilot"}
            </h1>

            <p className="max-w-xl text-sm text-white/85 sm:text-base">
              {isHi
                ? "खेत में सीधी मार्गदर्शित कैमरा फ़ोटो कैप्चर के लिए AI फसल स्कैन केवल LetsAgri मोबाइल ऐप (Android-प्रथम Kotlin Multiplatform) में उपलब्ध है। यह धीमे ग्रामीण नेटवर्क पर भी बेहतर काम करने के लिए बनाया गया है।"
                : "To support live guided camera framing right in your field, AI Crop Scan Pilot is available exclusively in the LetsAgri Mobile App (Android-first Kotlin Multiplatform), built for affordable phones and intermittent rural networks."}
            </p>

            <div className="rounded-2xl border border-amber-300/35 bg-amber-500/15 p-4 text-xs text-amber-50">
              <p className="flex items-center gap-1.5 font-semibold text-brand-lime">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                {isHi ? "AI सुरक्षा नियम" : "AI Safety Guardrail"}
              </p>
              <p className="mt-1 text-white/90">
                {isHi
                  ? "केवल प्रारंभिक अवलोकन — कोई निश्चित निदान या सामान्य कीटनाशक/उर्वरक खुराक नहीं दी जाती। अनिश्चित मामलों को प्रमाणित कृषि विशेषज्ञ को भेजा जाता है।"
                  : "Preliminary observations only — never a guaranteed diagnosis or blanket pesticide/fertiliser dosage. Uncertain or unsupported cases are escalated to verified agronomists."}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/advisory"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-brand-lime px-6 text-sm font-semibold text-brand-deep transition hover:brightness-95"
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? "वेब पर विशेषज्ञ से पूछें" : "Ask a Verified Expert on Web"}</span>
              </Link>
              <Link
                href="/knowledge"
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-white/25 px-5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <span>{isHi ? "गाइड पढ़ें" : "Read Guides"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-[2.2rem] border-8 border-black/50 bg-brand-deep shadow-2xl">
              <div className="relative aspect-[4/5] w-full">
                <Image
                  src="/images/crop-leaf-scan.jpg"
                  alt={isHi ? "मोबाइल ऐप में पत्ती स्कैन का उदाहरण" : "Example leaf framing in the LetsAgri mobile app"}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-6 rounded-2xl border-2 border-brand-lime/80" />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/75 p-3.5 text-white backdrop-blur-md">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-brand-lime">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    {isHi ? "मोबाइल ऐप कैमरा फ़्रेमिंग" : "Guided Mobile Camera"}
                  </p>
                  <p className="mt-1 text-xs text-white/85">
                    {isHi
                      ? "उदाहरण चित्र — लाइव स्कैन के लिए Android ऐप उपयोग करें।"
                      : "Example illustration — run live scans in the mobile app."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pilot scope & 3-photo protocol */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-border bg-surface p-6 lg:col-span-7">
            <h2 className="text-lg font-bold text-ink">
              {isHi ? "मोबाइल ऐप में 3-फ़ोटो कैप्चर नियम" : "3-Photo Capture Protocol (In App)"}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {captureSteps.map((step) => (
                <div key={step.title} className="rounded-2xl bg-canvas p-4 text-xs">
                  <p className="font-semibold text-ink">{step.title}</p>
                  <p className="mt-1.5 text-ink-muted">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-surface p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-ink">
              {isHi ? "पायलट में शामिल फ़सलें" : "Validated Pilot Crops"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {isHi
                ? "अन्य फ़सलों के लिए सीधे प्रमाणित विशेषज्ञ से सलाह लें।"
                : "Other crops are automatically routed to verified agronomists."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
              {pilotCrops.map((crop) => (
                <div
                  key={crop}
                  className="flex items-center gap-2 rounded-2xl border border-border bg-brand-sage-soft/50 px-3.5 py-2.5 font-medium text-brand-deep"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-forest" aria-hidden="true" />
                  <span>{crop}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

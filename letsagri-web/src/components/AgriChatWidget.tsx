"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bot, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import { useApp } from "./AppProviders";
import type { ChatActionLink } from "@/lib/ai-chat-policy";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  escalated?: boolean;
  links?: ChatActionLink[];
}

export const OPEN_AGRI_CHAT_EVENT = "letsagri:open-agri-chat";

export function triggerOpenAgriChat(prompt?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_AGRI_CHAT_EVENT, { detail: { prompt } }));
}

export function AgriChatWidget() {
  const pathname = usePathname();
  const { locale } = useApp();
  const isHi = locale === "hi";
  const hiddenOnRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const starterChips = isHi
    ? [
        "मिट्टी की नमी कैसे बचाएं?",
        "पत्ती की सही फ़ोटो कैसे लें?",
        "बाज़ार कैसे काम करता है?",
        "कीटनाशक की खुराक बताओ",
      ]
    : [
        "How to conserve soil moisture?",
        "How to take a crop scan photo?",
        "How does the marketplace work?",
        "Can you suggest a pesticide dose?",
      ];

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2 || busy) return;
    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, locale }),
      });
      const json = (await res.json()) as {
        reply?: string;
        escalated?: boolean;
        suggestedLinks?: ChatActionLink[];
        message?: string;
      };
      if (!res.ok || !json.reply) {
        setErrorMsg(
          json.message ?? (isHi ? "उत्तर नहीं मिल सका। कृपया दोबारा प्रयास करें।" : "Unable to respond right now. Please try again.")
        );
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: json.reply!,
          escalated: json.escalated,
          links: json.suggestedLinks,
        },
      ]);
    } catch {
      setErrorMsg(isHi ? "नेटवर्क उपलब्ध नहीं है।" : "Network unavailable. Please reconnect and retry.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ prompt?: string }>;
      setOpen(true);
      if (custom.detail?.prompt) {
        void sendMessage(custom.detail.prompt);
      }
    };
    window.addEventListener(OPEN_AGRI_CHAT_EVENT, handler);
    return () => window.removeEventListener(OPEN_AGRI_CHAT_EVENT, handler);
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  if (hiddenOnRoute) {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={isHi ? "AgriAI चैट खोलें" : "Open AgriAI Assistant chat"}
          className="fixed right-4 bottom-4 z-50 inline-flex min-h-[52px] items-center gap-2.5 rounded-full border border-brand-lime/50 bg-brand-deep/95 px-5 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(15,38,23,0.45)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand-lime sm:right-6 sm:bottom-6"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-brand-lime text-brand-deep">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>AgriAI</span>
          <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-brand-lime sm:inline">
            {isHi ? "सहायक" : "Ask"}
          </span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={isHi ? "AgriAI कृषि सहायक चैट" : "AgriAI Assistant Chat"}
          className="fixed right-3 bottom-3 z-50 flex h-[min(560px,calc(100vh-2rem))] w-[min(390px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-brand-sage/40 bg-surface/95 shadow-[0_24px_64px_rgba(15,38,23,0.28)] backdrop-blur-xl sm:right-6 sm:bottom-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-brand-deep px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-lime text-brand-deep">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">AgriAI Assistant</p>
                <p className="flex items-center gap-1 text-[11px] text-brand-lime">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {isHi ? "सुरक्षा-नियंत्रित मार्गदर्शन" : "Safety-gated guidance"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isHi ? "चैट बंद करें" : "Close AgriAI chat"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="border-b border-border bg-amber-50 px-4 py-2 text-[11px] text-amber-950">
            {isHi
              ? "केवल सामान्य मार्गदर्शन — सामान्य कीटनाशक या उर्वरक खुराक नहीं दी जाती।"
              : "Guidance only — never a guaranteed diagnosis or chemical dosage prescription."}
          </p>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-xs sm:text-sm">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-2xl rounded-tl-sm border border-border bg-canvas px-3.5 py-2.5 text-ink">
                  {isHi
                    ? "नमस्ते! मैं AgriAI हूँ। मिट्टी की नमी, फ़सल सीज़न, पत्ती स्कैन या बाज़ार के बारे में पूछें।"
                    : "Namaste! I'm AgriAI. Ask about soil moisture, current crop season, leaf-scan tips, or marketplace enquiries."}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {starterChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendMessage(chip)}
                      className="rounded-full border border-brand-forest/25 bg-brand-sage-soft px-3 py-1.5 text-left text-[11px] font-medium text-brand-deep transition hover:border-brand-forest hover:bg-brand-lime/40"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "rounded-tr-sm bg-brand-forest text-white"
                      : m.escalated
                        ? "rounded-tl-sm border border-status-warn/40 bg-amber-50 text-amber-950"
                        : "rounded-tl-sm border border-border bg-canvas text-ink"
                  }`}
                >
                  {m.text}
                </div>
                {m.links && m.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.links.map((lk) => (
                      <Link
                        key={lk.href + lk.label}
                        href={lk.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-0.5 rounded-full border border-brand-forest/30 bg-surface px-2.5 py-1 text-[11px] font-semibold text-brand-forest hover:bg-brand-sage-soft"
                      >
                        <span>{lk.label}</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="inline-flex items-center gap-1.5 rounded-2xl bg-canvas px-3.5 py-2 text-xs text-ink-muted">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-forest" />
                {isHi ? "सोच रहा हूँ..." : "Thinking..."}
              </div>
            )}
            {errorMsg && (
              <p role="alert" className="rounded-xl border border-status-alert/30 bg-red-50 px-3 py-2 text-xs text-red-900">
                {errorMsg}
              </p>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border bg-surface px-3 py-2.5">
            <input
              aria-label={isHi ? "AgriAI से प्रश्न पूछें" : "Ask AgriAI a question"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder={isHi ? "अपना प्रश्न लिखें..." : "Ask a farming question..."}
              className="min-h-[40px] flex-1 rounded-full border border-border bg-canvas px-3.5 text-xs outline-none focus:border-brand-forest sm:text-sm"
            />
            <button
              type="submit"
              disabled={busy || input.trim().length < 2}
              aria-label={isHi ? "संदेश भेजें" : "Send message"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-forest text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

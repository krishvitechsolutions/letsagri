"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-16 text-center">
      <div className="max-w-md space-y-4 rounded-3xl border border-border bg-surface p-8 shadow-sm">
        <AlertTriangle className="mx-auto h-10 w-10 text-status-warn" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
        <p className="text-sm text-ink-muted">
          Please check your connection and try again. If this keeps happening, return to the home page.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-border px-6 text-sm font-semibold text-ink hover:bg-canvas"
          >
            Go Home
          </Link>
        </div>
      </div>
    </main>
  );
}

import Link from "next/link";
import { Leaf } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-16 text-center">
      <div className="max-w-md space-y-4 rounded-3xl border border-border bg-surface p-8 shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-sage-soft text-brand-forest">
          <Leaf className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold text-ink">Page not found</h1>
        <p className="text-sm text-ink-muted">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white"
          >
            Back to Home
          </Link>
          <Link
            href="/marketplace"
            className="inline-flex min-h-[44px] items-center rounded-full border border-border px-6 text-sm font-semibold text-ink hover:bg-canvas"
          >
            Explore Market
          </Link>
        </div>
      </div>
    </main>
  );
}

import { Leaf } from "lucide-react";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <span className="flex h-11 w-11 animate-pulse items-center justify-center rounded-full bg-brand-sage-soft text-brand-forest">
        <Leaf className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-ink-muted">Loading LetsAgri…</p>
    </div>
  );
}

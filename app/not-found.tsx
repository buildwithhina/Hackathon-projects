import Link from "next/link";
import { ArrowLeft, Compass, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <div className="bg-grid-pattern pointer-events-none fixed inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]" />
      <div className="relative max-w-md space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/35 bg-accent/10 text-accent shadow-[0_0_40px_-10px_rgba(10,10,10,0.08)]">
          <Compass className="h-8 w-8" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-accent">
          Error 404
        </p>
        <h1 className="font-display text-5xl font-extrabold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          The page or event you&apos;re looking for may have moved, closed, or doesn&apos;t exist.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Back home
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-5 py-3 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
          >
            <Sparkles className="h-4 w-4" />
            Explore events
          </Link>
        </div>
      </div>
    </div>
  );
}

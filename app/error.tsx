"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <div className="max-w-md space-y-6 rounded-3xl border border-line bg-surface p-10 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/35 bg-danger/10 text-danger">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
          Something went wrong
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          An unexpected error occurred while loading this view. Try refreshing or head back home.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center rounded-xl border border-line-strong bg-surface-elevated px-5 py-3 text-sm font-semibold text-ink hover:border-accent/50"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

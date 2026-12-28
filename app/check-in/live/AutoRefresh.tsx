"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function AutoRefresh({ intervalMs = 10000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [live, setLive] = useState(true);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [live, intervalMs, router]);

  return (
    <button
      type="button"
      onClick={() => setLive((prev) => !prev)}
      className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
        live
          ? "border-accent bg-accent/10 text-accent"
          : "border-line-strong bg-surface text-muted"
      }`}
    >
      <RefreshCw className={`h-3.5 w-3.5 ${live ? "animate-spin" : ""}`} />
      {live ? "Live (10s)" : "Paused"}
    </button>
  );
}

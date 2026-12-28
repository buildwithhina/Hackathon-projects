"use client";

import { useState } from "react";
import { Bookmark, Check, Share2 } from "lucide-react";
import { toggleSavedEventServer } from "@/app/saved/actions";
import { useToast } from "@/app/components/ui/Toast";

export function EventDetailActions({
  eventId,
  title,
  initialSaved,
}: {
  eventId: string;
  title: string;
  initialSaved?: boolean;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<boolean>(() => {
    if (typeof initialSaved === "boolean") return initialSaved;
    if (typeof window === "undefined") return false;
    try {
      const list = JSON.parse(
        window.localStorage.getItem("eventhub_saved_events") || "[]"
      ) as string[];
      return list.includes(eventId);
    } catch {
      return false;
    }
  });

  async function toggleSave() {
    const next = !saved;
    setSaved(next);

    try {
      const list = JSON.parse(
        window.localStorage.getItem("eventhub_saved_events") || "[]"
      ) as string[];
      const updated = next
        ? [...new Set([...list, eventId])]
        : list.filter((id) => id !== eventId);
      window.localStorage.setItem(
        "eventhub_saved_events",
        JSON.stringify(updated)
      );
    } catch {
      // ignore storage quota errors
    }

    // Sync cross-device when signed in (no-op gracefully if anonymous or unmigrated)
    try {
      await toggleSavedEventServer(eventId);
    } catch {
      // Keep localStorage state
    }
    toast(next ? "Saved to your bookmarks" : "Removed from saved events", "info");
  }

  async function share() {
    const url = `${window.location.origin}/events/${eventId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Event link copied to clipboard", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // user dismissed share dialog
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleSave}
        aria-pressed={saved}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
          saved
            ? "border-accent/50 bg-accent/15 text-accent"
            : "border-line-strong bg-surface-elevated text-ink hover:border-accent/40 hover:text-accent"
        }`}
      >
        <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-accent" : ""}`} />
        {saved ? "Saved" : "Save"}
      </button>

      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-700" />
            Copied link
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5" />
            Share
          </>
        )}
      </button>
    </div>
  );
}

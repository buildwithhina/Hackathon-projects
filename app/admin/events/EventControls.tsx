"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { deleteEvent, setEventPublished } from "@/app/admin/actions";

type Props = {
  eventId: string;
  eventTitle?: string;
  published: boolean;
};

export function EventControls({ eventId, eventTitle, published }: Props) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!confirmOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirmOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmOpen]);

  function togglePublish() {
    setMessage("");
    startTransition(async () => {
      const result = await setEventPublished(eventId, !published);
      setMessage(result.message);
    });
  }

  function confirmDelete() {
    setMessage("");
    startTransition(async () => {
      const result = await deleteEvent(eventId);
      setMessage(result.message);
      setConfirmOpen(false);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
      <Link
        href={`/organizer?event=${eventId}`}
        className="inline-flex items-center rounded-xl border border-line-strong bg-bg px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
      >
        Edit
      </Link>

      <button
        type="button"
        className="inline-flex items-center rounded-xl border border-line-strong bg-bg px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-55"
        onClick={togglePublish}
        disabled={pending}
      >
        {pending
          ? "Please wait..."
          : published
            ? "Unpublish"
            : "Publish"}
      </button>

      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-xl border border-danger/35 bg-danger/5 px-4 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-55"
        onClick={() => setConfirmOpen(true)}
        disabled={pending}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>

      {message && (
        <p
          className="w-full text-xs font-medium text-muted"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>
      )}

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-event-${eventId}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => !pending && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-line-strong bg-bg p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => !pending && setConfirmOpen(false)}
                className="rounded-xl p-1.5 text-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <h3
                id={`delete-event-${eventId}`}
                className="font-display text-xl font-bold text-ink"
              >
                Delete event permanently?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {eventTitle ? (
                  <>
                    <strong className="text-ink">&ldquo;{eventTitle}&rdquo;</strong>{" "}
                    and its linked registrations will be permanently deleted. Active
                    and pending registrants will be notified automatically.
                  </>
                ) : (
                  "This event and its linked registrations will be permanently deleted. Active and pending registrants will be notified automatically."
                )}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-xs font-semibold text-ink hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={confirmDelete}
                className="rounded-xl bg-danger px-4 py-2.5 text-xs font-bold text-white hover:bg-danger/90 disabled:opacity-55"
              >
                {pending ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

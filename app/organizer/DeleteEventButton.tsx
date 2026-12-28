"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { deleteEvent } from "@/app/organizer/actions";

export function DeleteEventButton({
  eventId,
  eventTitle,
}: {
  eventId: string;
  eventTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, action, pending] = useActionState(
    deleteEvent.bind(null, eventId),
    ""
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !pending) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, pending]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 bg-bg px-3.5 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete Event
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-event-title"
          onClick={() => !pending && setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 px-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-line-strong bg-bg p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger/10 text-danger">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h3
                id="delete-event-title"
                className="font-display text-xl font-bold text-ink"
              >
                Delete event?
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                Are you sure you want to permanently delete{" "}
                <strong className="text-ink">&ldquo;{eventTitle}&rdquo;</strong>?
                All linked registrations, QR passes, and rounds will also be
                removed, and registered attendees will be notified. This action
                cannot be undone.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-elevated disabled:opacity-55"
              >
                Cancel
              </button>
              <form action={action}>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-danger px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {pending ? "Deleting..." : "Yes, Delete Event"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

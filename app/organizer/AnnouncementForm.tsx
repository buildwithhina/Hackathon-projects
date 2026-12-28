"use client";

import { useActionState } from "react";
import { Megaphone } from "lucide-react";
import { sendEventAnnouncement } from "@/app/organizer/actions";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function AnnouncementForm({ eventId }: { eventId: string }) {
  const [message, action, pending] = useActionState(
    sendEventAnnouncement.bind(null, eventId),
    ""
  );

  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">
            Announcement title
          </span>
          <input
            name="title"
            required
            maxLength={120}
            placeholder="e.g. Check-in starts at 9:00 AM sharp"
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Message</span>
          <textarea
            name="message"
            required
            rows={3}
            maxLength={500}
            placeholder="Share schedule updates, venue instructions, or reminders with all registered attendees..."
            className={inputClass}
          />
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {message ? (
          <p
            role="status"
            className={`text-xs font-medium ${
              message.startsWith("Announcement sent")
                ? "text-emerald-700"
                : "text-danger"
            }`}
          >
            {message}
          </p>
        ) : (
          <span className="text-xs text-muted">
            Sends an in-app notification to all active registrants.
          </span>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Megaphone className="h-4 w-4" />
          {pending ? "Sending..." : "Send Announcement"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Bell, Star } from "lucide-react";
import { sendEventReminder, sendFeedbackPrompt } from "@/app/organizer/actions";

export function OrganizerQuickActions({ eventId }: { eventId: string }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  function run(kind: "reminder" | "feedback") {
    setMsg("");
    startTransition(async () => {
      const res =
        kind === "reminder"
          ? await sendEventReminder(eventId)
          : await sendFeedbackPrompt(eventId);
      setMsg(res);
    });
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run("reminder")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-bg px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-55"
        >
          <Bell className="h-3.5 w-3.5 text-accent" />
          Send Event Reminder
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => run("feedback")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-bg px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-55"
        >
          <Star className="h-3.5 w-3.5 text-warning" />
          Send Feedback Prompt
        </button>
      </div>

      {msg && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {msg}
        </p>
      )}
    </div>
  );
}

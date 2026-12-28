"use client";

import { useActionState } from "react";
import { Users } from "lucide-react";
import { createTeamPost } from "./actions";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function TeamFinderForm({ eventId }: { eventId: string }) {
  const [message, action, pending] = useActionState(
    createTeamPost.bind(null, eventId),
    ""
  );

  return (
    <form
      action={action}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-4"
    >
      <h2 className="font-display text-2xl font-bold text-ink">
        Post on Team Finder
      </h2>
      <fieldset disabled={pending} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Role needed / Your role</span>
            <input name="roleNeeded" required placeholder="e.g. Looking for UI Designer" className={inputClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Skills</span>
            <input name="skills" placeholder="React, Figma, Python" className={inputClass} />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">
            Contact (email, Discord, or LinkedIn — optional)
          </span>
          <input
            name="contact"
            maxLength={120}
            placeholder="alex@college.edu or discord: @alexdev"
            className={inputClass}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Message</span>
          <textarea name="message" required rows={3} placeholder="Introduce yourself and your hackathon idea..." className={inputClass} />
        </label>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {message ? (
          <p role="status" className="text-xs font-medium text-accent">{message}</p>
        ) : (
          <span className="text-xs text-muted">Find teammates for this event.</span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Users className="h-4 w-4" />
          {pending ? "Posting..." : "Publish Post"}
        </button>
      </div>
    </form>
  );
}

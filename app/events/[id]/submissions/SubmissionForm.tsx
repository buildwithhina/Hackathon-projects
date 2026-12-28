"use client";

import { useActionState } from "react";
import { Rocket } from "lucide-react";
import { submitProject } from "./actions";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function SubmissionForm({ eventId }: { eventId: string }) {
  const [message, action, pending] = useActionState(
    submitProject.bind(null, eventId),
    ""
  );

  return (
    <form
      action={action}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5"
    >
      <h2 className="font-display text-2xl font-bold text-ink">
        Submit your project
      </h2>

      <fieldset disabled={pending} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Team name</span>
            <input name="teamName" required placeholder="Team Volt" className={inputClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Project title</span>
            <input name="title" required placeholder="AI Study Buddy" className={inputClass} />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Summary</span>
          <textarea
            name="summary"
            required
            rows={4}
            placeholder="What problem does your project solve and how did you build it?"
            className={inputClass}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">GitHub Repo URL</span>
            <input name="repoUrl" type="url" placeholder="https://github.com/..." className={inputClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Live Demo URL</span>
            <input name="demoUrl" type="url" placeholder="https://..." className={inputClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Pitch Deck URL</span>
            <input name="deckUrl" type="url" placeholder="https://..." className={inputClass} />
          </label>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {message ? (
          <p
            role="status"
            className={`text-xs font-medium ${
              message.includes("successfully") ? "text-emerald-700" : "text-danger"
            }`}
          >
            {message}
          </p>
        ) : (
          <span className="text-xs text-muted">
            Submissions are reviewed by event judges.
          </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-bg hover:bg-accent-hover disabled:opacity-55"
        >
          <Rocket className="h-4 w-4" />
          {pending ? "Submitting..." : "Submit Project"}
        </button>
      </div>
    </form>
  );
}

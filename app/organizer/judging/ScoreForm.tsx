"use client";

import { useActionState } from "react";
import { scoreSubmission } from "./actions";

const numClass =
  "w-full rounded-lg border border-line-strong bg-bg px-2.5 py-2 text-center font-mono text-sm text-ink focus:border-accent focus:outline-none";

export function ScoreForm({ submissionId }: { submissionId: string }) {
  const [message, action, pending] = useActionState(
    scoreSubmission.bind(null, submissionId),
    ""
  );

  return (
    <form action={action} className="space-y-3 border-t border-line pt-4">
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { name: "innovation", label: "Innov." },
          { name: "design", label: "Design" },
          { name: "tech", label: "Tech" },
          { name: "impact", label: "Impact" },
        ].map((field) => (
          <label key={field.name} className="space-y-1">
            <span className="block font-mono text-[10px] uppercase text-muted">
              {field.label}
            </span>
            <input
              type="number"
              name={field.name}
              min={1}
              max={10}
              defaultValue={8}
              className={numClass}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-accent">{message}</span>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          {pending ? "Saving..." : "Save Score (/40)"}
        </button>
      </div>
    </form>
  );
}

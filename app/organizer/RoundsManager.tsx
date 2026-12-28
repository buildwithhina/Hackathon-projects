"use client";

import { useActionState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { addEventRound, deleteEventRound } from "@/app/organizer/actions";

type Round = {
  id: string;
  round_number: number;
  title: string;
  description: string | null;
  deadline: string;
  status: string;
};

const inputClass =
  "w-full rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none";

export function RoundsManager({
  eventId,
  rounds,
}: {
  eventId: string;
  rounds: Round[];
}) {
  const [message, addAction, adding] = useActionState(
    addEventRound.bind(null, eventId),
    ""
  );

  return (
    <div className="space-y-5">
      {rounds.length > 0 && (
        <div className="space-y-2.5">
          {rounds.map((round) => (
            <div
              key={round.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg p-4"
            >
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                  Round {round.round_number} · {round.status}
                </span>
                <strong className="mt-0.5 block text-sm text-ink">
                  {round.title}
                </strong>
                {round.description && (
                  <p className="text-xs text-muted">{round.description}</p>
                )}
              </div>
              <form action={deleteEventRound.bind(null, round.id, eventId)}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:border-danger hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      <form
        action={addAction}
        className="grid gap-3 rounded-xl border border-dashed border-line-strong bg-bg/50 p-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
      >
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-muted">Round #</span>
          <input
            type="number"
            name="roundNumber"
            min={1}
            defaultValue={rounds.length + 1}
            required
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-muted">Title</span>
          <input
            name="title"
            required
            placeholder="Idea Pitch"
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-muted">Deadline</span>
          <input
            type="datetime-local"
            name="deadline"
            required
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={adding}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Plus className="h-4 w-4" />
          {adding ? "Adding..." : "Add Round"}
        </button>
      </form>

      {message && (
        <p role="status" className="text-xs font-medium text-accent">
          {message}
        </p>
      )}
    </div>
  );
}

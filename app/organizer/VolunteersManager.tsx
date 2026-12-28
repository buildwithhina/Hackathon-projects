"use client";

import { useActionState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import {
  assignEventVolunteer,
  removeEventVolunteer,
} from "@/app/organizer/actions";

type Volunteer = {
  id: string;
  volunteer_email: string;
  created_at: string;
};

export function VolunteersManager({
  eventId,
  volunteers,
}: {
  eventId: string;
  volunteers: Volunteer[];
}) {
  const [message, action, pending] = useActionState(
    assignEventVolunteer.bind(null, eventId),
    ""
  );

  return (
    <div className="space-y-5">
      <form
        action={action}
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <label className="block flex-1 space-y-1.5">
          <span className="text-xs font-medium text-muted">
            Volunteer email address (must have an EventHub account)
          </span>
          <input
            type="email"
            name="email"
            required
            placeholder="volunteer@college.edu"
            className="w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <UserPlus className="h-4 w-4" />
          {pending ? "Assigning..." : "Assign Volunteer"}
        </button>
      </form>

      {message && (
        <p
          role="status"
          className={`text-xs font-medium ${
            message.startsWith("Assigned ") ? "text-emerald-700" : "text-danger"
          }`}
        >
          {message}
        </p>
      )}

      {volunteers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong p-5 text-center text-xs text-muted">
          No volunteers assigned to this event yet.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-bg">
          {volunteers.map((v) => (
            <li
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <strong className="block text-sm font-semibold text-ink">
                  {v.volunteer_email}
                </strong>
                <span className="font-mono text-[10px] text-muted">
                  Assigned {new Date(v.created_at).toLocaleDateString("en-IN")}
                </span>
              </div>
              <form action={removeEventVolunteer.bind(null, v.id, eventId)}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:border-danger hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

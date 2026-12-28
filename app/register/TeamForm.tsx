"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { joinWaitlist, registerTeam } from "@/app/register/actions";

type Props = {
  eventId: string;
  email: string;
  name: string;
  minMembers?: number;
  maxMembers: number;
  waitlist?: boolean;
};

export function TeamForm({
  eventId,
  email,
  name,
  minMembers = 1,
  maxMembers,
  waitlist = false,
}: Props) {
  const action = waitlist
    ? joinWaitlist.bind(null, eventId)
    : registerTeam.bind(null, eventId);

  const initialCount = Math.min(maxMembers, Math.max(1, minMembers));
  const [message, formAction, pending] = useActionState(action, "");
  const [members, setMembers] = useState(() =>
    Array.from({ length: initialCount }, (_, i) => i)
  );
  const [nextMember, setNextMember] = useState(initialCount);

  function addMember() {
    if (pending || members.length >= maxMembers) return;

    setMembers((current) => [...current, nextMember]);
    setNextMember((current) => current + 1);
  }

  function removeMember(id: number) {
    if (pending || members.length <= Math.max(1, minMembers)) return;

    setMembers((current) => current.filter((member) => member !== id));
  }

  return (
    <form
      action={formAction}
      className="rounded-3xl border border-line bg-surface p-7 sm:p-9 space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">
          {waitlist ? "Join the waitlist" : "Complete your registration"}
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          {waitlist
            ? "A waitlist is currently active for this event. Join the queue and we'll notify you when your team can be registered."
            : "Enter your team name and attendee details below."}
        </p>
      </div>

      <label htmlFor="team" className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Team name</span>
        <input
          id="team"
          name="team"
          type="text"
          maxLength={100}
          required
          disabled={pending}
          placeholder="Enter your team name"
          className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
      </label>

      <div className="space-y-4">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <Users className="h-4.5 w-4.5 text-accent" />
          Attendee details
        </h3>

        {members.map((member, index) => (
          <section
            key={member}
            className="rounded-2xl border border-line bg-bg/50 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <strong className="font-mono text-xs uppercase tracking-wider text-accent">
                Attendee {index + 1}
              </strong>

              {members.length > Math.max(1, minMembers) && (
                <button
                  type="button"
                  onClick={() => removeMember(member)}
                  disabled={pending}
                  className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-danger/50 hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label htmlFor={`name-${member}`} className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">Full name</span>
                <input
                  id={`name-${member}`}
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  disabled={pending}
                  defaultValue={index === 0 ? name : ""}
                  placeholder="Attendee name"
                  className="w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </label>

              <label htmlFor={`email-${member}`} className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">
                  Email address
                </span>
                <input
                  id={`email-${member}`}
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  disabled={pending}
                  defaultValue={index === 0 ? email : ""}
                  placeholder="attendee@example.com"
                  className="w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </label>
            </div>
          </section>
        ))}

        {members.length < maxMembers && (
          <button
            type="button"
            onClick={addMember}
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl border border-dashed border-line-strong bg-surface-elevated/50 px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/60 hover:text-accent"
          >
            <Plus className="h-4 w-4" />
            Add attendee
          </button>
        )}
      </div>

      {message && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
          {message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <p className="text-xs text-muted">
          {members.length} attendee{members.length === 1 ? "" : "s"} added
          {minMembers > 1 ? ` · Min ${minMembers}` : ""}
          {maxMembers ? ` · Max ${maxMembers}` : ""}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-accent-hover disabled:opacity-55"
        >
          {pending
            ? "Please wait..."
            : waitlist
              ? "Join waitlist"
              : "Confirm registration"}
        </button>
      </div>
    </form>
  );
}

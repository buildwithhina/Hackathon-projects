"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { joinTeamWithCode } from "./actions";

export function JoinTeamByCode() {
  const [message, action, pending] = useActionState(joinTeamWithCode, "");

  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-end"
    >
      <label className="flex-1 space-y-1.5">
        <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
          <UserPlus className="h-3.5 w-3.5" />
          Join a team via invite code
        </span>
        <input
          name="code"
          required
          placeholder="EH-XXXXXX"
          className="h-[42px] w-full rounded-xl border border-line-strong bg-bg px-4 font-mono text-sm uppercase tracking-wider text-ink placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-accent focus:outline-none"
        />
      </label>

      <label className="sm:w-52 space-y-1.5">
        <span className="block text-xs font-medium text-muted">Your name</span>
        <input
          name="name"
          placeholder="Full name (optional)"
          className="h-[42px] w-full rounded-xl border border-line-strong bg-bg px-4 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="h-[42px] rounded-xl bg-ink px-5 text-xs font-bold text-white transition-colors hover:bg-accent disabled:opacity-55"
      >
        {pending ? "Joining..." : "Join team"}
      </button>

      {message && (
        <p
          role="status"
          className={`text-xs font-medium sm:basis-full ${
            message.includes("successfully") ? "text-emerald-700" : "text-danger"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}

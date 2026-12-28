"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { createStaffAccount } from "./actions";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function CreateStaffForm() {
  const [message, formAction, pending] = useActionState(createStaffAccount, "");

  return (
    <form
      action={formAction}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5"
    >
      <div>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
          <UserPlus className="h-5 w-5 text-accent" />
          Create Staff Account
        </h2>
        <p className="mt-1 text-sm text-muted">
          Directly create a verified Volunteer, Organizer, or Admin account without touching Supabase.
        </p>
      </div>

      <fieldset
        disabled={pending}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
      >
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Full name</span>
          <input
            name="fullName"
            required
            placeholder="Alex Rivera"
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Email</span>
          <input
            name="email"
            type="email"
            required
            placeholder="staff@campus.edu"
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">
            Temporary password
          </span>
          <input
            name="password"
            type="password"
            minLength={8}
            required
            placeholder="Min 8 characters"
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Role</span>
          <select name="role" defaultValue="volunteer" className={inputClass}>
            <option value="volunteer">Volunteer</option>
            <option value="organizer">Organizer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {message ? (
          <p
            role="status"
            className={`text-xs font-medium ${
              message.startsWith("Created ") ? "text-emerald-700" : "text-danger"
            }`}
          >
            {message}
          </p>
        ) : (
          <span className="text-xs text-muted">
            Accounts are auto-confirmed and ready to sign in immediately.
          </span>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <UserPlus className="h-4 w-4" />
          {pending ? "Creating..." : "Create Account"}
        </button>
      </div>
    </form>
  );
}

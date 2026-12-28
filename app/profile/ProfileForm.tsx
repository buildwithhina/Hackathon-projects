"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { updateProfile } from "./actions";

type Props = {
  fullName: string;
  college: string;
  branch: string;
  year: string;
  bio: string;
  skills: string;
  github: string;
  linkedin: string;
};

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function ProfileForm(props: Props) {
  const [message, formAction, pending] = useActionState(updateProfile, "");

  return (
    <form
      action={formAction}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5"
    >
      <h2 className="font-display text-2xl font-bold text-ink">
        Edit Profile
      </h2>

      <fieldset disabled={pending} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Full name</span>
            <input
              name="fullName"
              required
              defaultValue={props.fullName}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              College / University
            </span>
            <input
              name="college"
              defaultValue={props.college}
              placeholder="e.g. Delhi Technological University"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              Branch / Major
            </span>
            <input
              name="branch"
              defaultValue={props.branch}
              placeholder="e.g. Computer Science"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Year</span>
            <input
              name="year"
              defaultValue={props.year}
              placeholder="e.g. 3rd Year"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Bio</span>
          <textarea
            name="bio"
            rows={3}
            maxLength={400}
            defaultValue={props.bio}
            placeholder="Tell organizers and teammates about yourself..."
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">
            Skills (comma-separated)
          </span>
          <input
            name="skills"
            defaultValue={props.skills}
            placeholder="React, Next.js, Python, UI Design"
            className={inputClass}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">GitHub URL</span>
            <input
              name="github"
              type="url"
              defaultValue={props.github}
              placeholder="https://github.com/username"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">LinkedIn URL</span>
            <input
              name="linkedin"
              type="url"
              defaultValue={props.linkedin}
              placeholder="https://linkedin.com/in/username"
              className={inputClass}
            />
          </label>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {message ? (
          <p
            role="status"
            className={`text-xs font-medium ${
              message.includes("successfully")
                ? "text-emerald-700"
                : "text-danger"
            }`}
          >
            {message}
          </p>
        ) : (
          <span className="text-xs text-muted">
            Displayed on your EventHub portfolio.
          </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </form>
  );
}

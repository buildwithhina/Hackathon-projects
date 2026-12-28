"use client";

import { useActionState, useState } from "react";
import { ImagePlus, Rocket, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { submitProject } from "./actions";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function SubmissionForm({ eventId }: { eventId: string }) {
  const [message, action, pending] = useActionState(
    submitProject.bind(null, eventId),
    ""
  );
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (screenshots.length + files.length > 6) {
      setUploadError("You can attach up to 6 screenshots.");
      return;
    }

    setUploading(true);
    setUploadError("");
    const supabase = createClient();

    try {
      const uploaded: string[] = [];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds 5 MB.`);
        }
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        const path = `${eventId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage
          .from("submission_screenshots")
          .upload(path, file, { contentType: file.type, upsert: false });

        if (error) {
          throw new Error(
            error.message.includes("Bucket not found")
              ? "Run supabase/migrations/15_features_suite.sql to enable screenshot uploads."
              : error.message
          );
        }

        const { data } = supabase.storage
          .from("submission_screenshots")
          .getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      setScreenshots((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload screenshot."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <form
      action={action}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5"
    >
      <input type="hidden" name="screenshots" value={JSON.stringify(screenshots)} />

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

        {/* Screenshots Upload */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              Demo Screenshots (optional, up to 6 images, max 5 MB each)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent">
              <ImagePlus className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Add screenshots"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                disabled={uploading}
                onChange={handleFiles}
                className="sr-only"
              />
            </label>
          </div>

          {uploadError && (
            <p className="text-xs font-medium text-danger">{uploadError}</p>
          )}

          {screenshots.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {screenshots.map((url) => (
                <div
                  key={url}
                  className="group relative overflow-hidden rounded-xl border border-line bg-bg aspect-video"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt="Submission preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove screenshot"
                    onClick={() =>
                      setScreenshots((prev) => prev.filter((item) => item !== url))
                    }
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white hover:bg-danger"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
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
          disabled={pending || uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Rocket className="h-4 w-4" />
          {pending ? "Submitting..." : "Submit Project"}
        </button>
      </div>
    </form>
  );
}

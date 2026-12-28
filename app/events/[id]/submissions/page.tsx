import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Code2, ExternalLink, FileText, Trash2 } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { uuid } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
import { SubmissionForm } from "./SubmissionForm";
import { deleteSubmission } from "./actions";

export const dynamic = "force-dynamic";

export default async function EventSubmissionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: event }, { data: authData }, { data: submissions, error }] =
    await Promise.all([
      supabase.from("events").select("id,title,category").eq("id", id).maybeSingle(),
      supabase.auth.getUser(),
      supabase
        .from("project_submissions")
        .select("id,user_id,team_name,title,summary,repo_url,demo_url,deck_url,screenshots,submitted_at")
        .eq("event_id", id)
        .order("submitted_at", { ascending: false }),
    ]);

  if (!event) notFound();

  return (
    <EventShell signedIn={Boolean(authData.user)}>
      <div className="space-y-10">
        <Link
          href={`/events/${event.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {event.title}
        </Link>

        <SectionHeader
          eyebrow="Project Submissions Portal"
          title={event.title}
          accent="submissions"
          description="Submit your GitHub repository, live demo, and pitch deck for judging."
        />

        {authData.user ? (
          <SubmissionForm eventId={event.id} />
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <Link
              href={`/login?next=/events/${event.id}/submissions`}
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>{" "}
            to submit your team&apos;s project.
          </div>
        )}

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            Submitted Projects ({submissions?.length ?? 0})
          </h2>

          {error ? (
            <p className="rounded-2xl border border-warning/35 bg-warning/10 p-5 text-sm text-warning">
              Project submissions table not yet initialized. Run{" "}
              <code className="font-mono text-xs">
                supabase/migrations/10_hackathon_engine.sql
              </code>{" "}
              in Supabase SQL Editor to activate.
            </p>
          ) : !submissions?.length ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              No projects submitted yet. Be the first team to ship!
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {submissions.map((sub) => {
                const isOwner = authData.user?.id === sub.user_id;
                const repoUrl = safeHttpUrl(sub.repo_url ?? "");
                const demoUrl = safeHttpUrl(sub.demo_url ?? "");
                const deckUrl = safeHttpUrl(sub.deck_url ?? "");
                const shots = Array.isArray(sub.screenshots)
                  ? (sub.screenshots as unknown[])
                      .map((u) => (typeof u === "string" ? safeHttpUrl(u) : null))
                      .filter((u): u is string => Boolean(u))
                  : [];
                return (
                  <article
                    key={sub.id}
                    className="rounded-2xl border border-line bg-surface p-6 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                        {sub.team_name}
                      </span>
                      {isOwner && (
                        <form action={deleteSubmission.bind(null, sub.id, event.id)}>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-bg px-2 py-1 text-[11px] text-muted hover:border-danger hover:text-danger"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </form>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold text-ink">
                      {sub.title}
                    </h3>
                    <p className="text-sm text-muted">{sub.summary}</p>
                    {shots.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                        {shots.map((shotUrl) => (
                          <a
                            key={shotUrl}
                            href={shotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block overflow-hidden rounded-lg border border-line bg-bg aspect-video"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={shotUrl}
                              alt={`${sub.title} screenshot`}
                              className="h-full w-full object-cover transition-transform hover:scale-105"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
                      {repoUrl && (
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-ink hover:text-accent"
                        >
                          <Code2 className="h-3.5 w-3.5" /> Code
                        </a>
                      )}
                      {demoUrl && (
                        <a
                          href={demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-accent hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                        </a>
                      )}
                      {deckUrl && (
                        <a
                          href={deckUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-ink hover:text-accent"
                        >
                          <FileText className="h-3.5 w-3.5" /> Pitch Deck
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

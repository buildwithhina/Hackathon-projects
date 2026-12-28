import Link from "next/link";
import { ArrowUpRight, Code2, ExternalLink, FileText, Rocket } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { requireStudent, eventDate } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function MySubmissionsPage() {
  const { supabase, user } = await requireStudent("/my-submissions");

  const { data: submissions, error } = await supabase
    .from("project_submissions")
    .select(
      "id,event_id,team_name,title,summary,repo_url,demo_url,deck_url,submitted_at,events(title),submission_scores(total_score)"
    )
    .eq("user_id", user.id)
    .order("submitted_at", { ascending: false });

  return (
    <EventShell signedIn>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Hackathon Tracker"
          title="My"
          accent="submissions"
          description="Track every project you've submitted, along with judging status and scores."
          action={
            <Link
              href="/dashboard?type=hackathons"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
            >
              Browse Hackathons
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />

        {error ? (
          <div className="rounded-2xl border border-warning/35 bg-warning/10 p-6 text-sm text-warning">
            Submissions table is not initialized yet. Run{" "}
            <code className="font-mono text-xs">
              supabase/migrations/10_hackathon_engine.sql
            </code>{" "}
            in Supabase SQL Editor to activate.
          </div>
        ) : !submissions?.length ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
              <Rocket className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              No project submissions yet
            </h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Open any hackathon event page and click Submissions to upload your project.
            </p>
            <Link
              href="/dashboard?type=hackathons"
              className="mt-6 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              Explore Hackathons
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {submissions.map((sub) => {
              const ev = sub.events as unknown as
                | { title: string }
                | { title: string }[]
                | null;
              const eventTitle = Array.isArray(ev) ? ev[0]?.title : ev?.title;
              const scores = (sub.submission_scores ?? []) as Array<{
                total_score: number;
              }>;
              const avgScore =
                scores.length > 0
                  ? scores.reduce((s, x) => s + (x.total_score ?? 0), 0) /
                    scores.length
                  : null;
              const repoUrl = safeHttpUrl(sub.repo_url ?? "");
              const demoUrl = safeHttpUrl(sub.demo_url ?? "");
              const deckUrl = safeHttpUrl(sub.deck_url ?? "");

              return (
                <article
                  key={sub.id}
                  className="flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                        {eventTitle ?? "Hackathon"} · {sub.team_name}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                          avgScore !== null
                            ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                            : "border-warning/35 bg-warning/10 text-warning"
                        }`}
                      >
                        {avgScore !== null
                          ? `${avgScore.toFixed(1)}/40`
                          : "Pending Review"}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-ink">
                      {sub.title}
                    </h2>
                    <p className="text-sm text-muted">{sub.summary}</p>
                    <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                      {repoUrl && (
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-ink hover:text-accent"
                        >
                          <Code2 className="h-3.5 w-3.5" /> Code
                        </a>
                      )}
                      {demoUrl && (
                        <a
                          href={demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Demo
                        </a>
                      )}
                      {deckUrl && (
                        <a
                          href={deckUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-ink hover:text-accent"
                        >
                          <FileText className="h-3.5 w-3.5" /> Deck
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <span>Submitted {eventDate(sub.submitted_at)}</span>
                    <Link
                      href={`/events/${sub.event_id}/submissions`}
                      className="font-semibold text-accent hover:underline"
                    >
                      Manage
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

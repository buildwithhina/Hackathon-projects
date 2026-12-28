import { Trophy } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { normalizeRelation, requireStaff } from "@/lib/events";
import { toggleEventWinnersPublished } from "./actions";
import { ScoreForm } from "./ScoreForm";

export const dynamic = "force-dynamic";

export default async function JudgingDashboardPage() {
  const { supabase, role, user } = await requireStaff(true);

  const query = supabase
    .from("project_submissions")
    .select(
      "id,event_id,team_name,title,summary,repo_url,demo_url,events!inner(title,created_by,winners_published),submission_scores(total_score)"
    );

  // Organizers only evaluate submissions for their own events.
  if (role === "organizer") {
    query.eq("events.created_by", user.id);
  }

  const { data: submissions, error } = await query.order("submitted_at", {
    ascending: false,
  });

  const ranked = (submissions ?? [])
    .map((sub) => {
      const scores = (sub.submission_scores ?? []) as Array<{
        total_score: number;
      }>;
      const avg =
        scores.length > 0
          ? scores.reduce((s, x) => s + (x.total_score ?? 0), 0) / scores.length
          : 0;
      return { ...sub, avgScore: avg, judgeCount: scores.length };
    })
    .sort((a, b) => b.avgScore - a.avgScore);

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Judging & Scoring"
          title="Evaluate"
          accent="submissions"
          description="Score projects on Innovation, Design, Technical Execution, and Impact (1–10 each, out of 40)."
        />

        {(() => {
          const eventMap = new Map<string, { title: string; published: boolean }>();
          for (const sub of ranked) {
            const ev = normalizeRelation(
              sub.events as unknown as
                | { title: string; winners_published?: boolean }
                | { title: string; winners_published?: boolean }[]
                | null
            );
            if (ev && !eventMap.has(sub.event_id)) {
              eventMap.set(sub.event_id, {
                title: ev.title,
                published: Boolean(ev.winners_published),
              });
            }
          }
          if (!eventMap.size) return null;
          return (
            <div className="flex flex-wrap gap-3">
              {[...eventMap.entries()].map(([evId, info]) => (
                <form
                  key={evId}
                  action={toggleEventWinnersPublished.bind(null, evId, !info.published)}
                >
                  <button
                    type="submit"
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                      info.published
                        ? "border border-emerald-600/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "bg-accent text-white hover:bg-accent-hover"
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    {info.published
                      ? `Winners Live: ${info.title} (Hide)`
                      : `Publish Winners: ${info.title}`}
                  </button>
                </form>
              ))}
            </div>
          );
        })()}

        {error ? (
          <p className="rounded-2xl border border-warning/35 bg-warning/10 p-6 text-sm text-warning">
            Judging tables not yet initialized. Run{" "}
            <code className="font-mono text-xs">
              supabase/migrations/10_hackathon_engine.sql
            </code>{" "}
            in Supabase SQL Editor to activate.
          </p>
        ) : ranked.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line-strong p-14 text-center">
            <Trophy className="mx-auto h-8 w-8 text-accent" />
            <p className="mt-3 text-sm text-muted">
              No submissions to judge for your events yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {ranked.map((sub, idx) => {
              const event = sub.events as unknown as { title: string } | null;
              return (
                <article
                  key={sub.id}
                  className="rounded-3xl border border-line bg-surface p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                        #{idx + 1} · {sub.team_name} · {event?.title ?? "Event"}
                      </span>
                      <h2 className="mt-1 font-display text-xl font-bold text-ink">
                        {sub.title}
                      </h2>
                    </div>
                    <span className="rounded-xl border border-accent/35 bg-accent/10 px-3 py-1.5 font-mono text-sm font-bold text-accent">
                      {sub.avgScore.toFixed(1)}/40
                    </span>
                  </div>
                  <p className="text-sm text-muted">{sub.summary}</p>
                  <ScoreForm submissionId={sub.id} />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

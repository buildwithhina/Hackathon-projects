import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2, Users } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { uuid } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { TeamFinderForm } from "./TeamFinderForm";
import { deleteTeamPost } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeamFinderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: event }, { data: authData }, { data: posts, error }] =
    await Promise.all([
      supabase.from("events").select("id,title").eq("id", id).maybeSingle(),
      supabase.auth.getUser(),
      supabase
        .from("team_finder_posts")
        .select("id,user_id,display_name,role_needed,skills,message,created_at")
        .eq("event_id", id)
        .order("created_at", { ascending: false }),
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
          eyebrow="Team Finder Board"
          title="Find your"
          accent="squad"
          description={`Connect with solo builders and teams looking for members for ${event.title}.`}
        />

        {authData.user ? (
          <TeamFinderForm eventId={event.id} />
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <Link
              href={`/login?next=/events/${event.id}/team-finder`}
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>{" "}
            to post on the Team Finder board.
          </div>
        )}

        {error ? (
          <p className="rounded-2xl border border-warning/35 bg-warning/10 p-5 text-sm text-warning">
            Team Finder table not yet initialized. Run{" "}
            <code className="font-mono text-xs">
              supabase/migrations/10_hackathon_engine.sql
            </code>{" "}
            in Supabase SQL Editor to activate.
          </p>
        ) : !posts?.length ? (
          <div className="rounded-3xl border border-dashed border-line-strong p-12 text-center">
            <Users className="mx-auto h-7 w-7 text-accent" />
            <p className="mt-3 text-sm text-muted">
              No posts yet. Start the board and recruit your dream team!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((post) => {
              const isOwner = authData.user?.id === post.user_id;
              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-line bg-surface p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="font-display text-lg font-bold text-ink">
                      {post.display_name}
                    </strong>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                        {post.role_needed}
                      </span>
                      {isOwner && (
                        <form action={deleteTeamPost.bind(null, post.id, event.id)}>
                          <button
                            type="submit"
                            aria-label="Delete post"
                            className="rounded-lg border border-line-strong bg-bg p-1.5 text-muted hover:border-danger hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted">{post.message}</p>
                  {post.skills && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.skills
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter(Boolean)
                        .map((skill: string) => (
                          <span
                            key={skill}
                            className="rounded-full border border-line-strong bg-bg px-2.5 py-0.5 text-[11px] text-ink/90"
                          >
                            {skill}
                          </span>
                        ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

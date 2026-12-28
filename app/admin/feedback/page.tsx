import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  MessageSquare,
  Star,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";
import { updateFeedbackVisibility } from "./actions";

export const dynamic = "force-dynamic";

type FeedbackRow = {
  id: string;
  event_id: string;
  registration_id: string;
  user_id: string;
  rating: number;
  review: string;
  status: string;
  created_at: string;
  show_name: boolean;
  display_name: string | null;
  events: {
    title: string;
  } | null;
};

type SearchParams = {
  updated?: string;
  error?: string;
  q?: string;
  event?: string;
  status?: string;
  rating?: string;
};

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export default async function AdminFeedbackPage({
  searchParams,
}: PageProps<"/admin/feedback">) {
  const { role } = await requireStaff();

  if (role !== "admin") {
    redirect("/organizer");
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("event_feedback")
    .select(
      "id,event_id,registration_id,user_id,rating,review,status,created_at,show_name,display_name,events(title)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin feedback loading failed:", error);
  }

  const feedback = (data ?? []) as unknown as FeedbackRow[];
  const visible = feedback.filter((item) => item.status === "visible");
  const hidden = feedback.filter((item) => item.status === "hidden");

  const totalRating = visible.reduce((sum, item) => sum + item.rating, 0);
  const averageRating = visible.length
    ? (totalRating / visible.length).toFixed(1)
    : "—";

  const eventStats = new Map<
    string,
    { title: string; total: number; rating: number }
  >();

  for (const item of visible) {
    const title = item.events?.title ?? "Unknown event";
    const current = eventStats.get(item.event_id) ?? {
      title,
      total: 0,
      rating: 0,
    };

    current.total += 1;
    current.rating += item.rating;
    eventStats.set(item.event_id, current);
  }

  const params = (await searchParams) as SearchParams;

  const query = (params.q ?? "").trim().toLowerCase();
  const selectedEvent = params.event ?? "all";
  const selectedStatus = params.status ?? "all";
  const selectedRating = params.rating ?? "all";

  const filteredFeedback = feedback.filter((item) => {
    const reviewer = item.display_name ?? "";
    const eventTitle = item.events?.title ?? "";

    const matchesSearch =
      !query ||
      item.review.toLowerCase().includes(query) ||
      eventTitle.toLowerCase().includes(query) ||
      reviewer.toLowerCase().includes(query) ||
      item.user_id.toLowerCase().includes(query);

    const matchesEvent =
      selectedEvent === "all" || item.event_id === selectedEvent;

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    const matchesRating =
      selectedRating === "all" || item.rating === Number(selectedRating);

    return matchesSearch && matchesEvent && matchesStatus && matchesRating;
  });

  const eventOptions = [
    ...new Map(
      feedback.map((item) => [
        item.event_id,
        item.events?.title ?? "Unknown event",
      ])
    ).entries(),
  ];

  return (
    <EventShell staff="admin">
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Feedback &"
          accent="reviews"
          description="Monitor student experiences, event ratings, and review visibility."
          action={
            <Link
              href="/admin/events"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
            >
              Event management
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />

        {params.updated === "1" && (
          <p
            role="status"
            className="rounded-2xl border border-emerald-600/25 bg-emerald-50 px-5 py-4 text-sm text-emerald-800"
          >
            Feedback visibility updated successfully.
          </p>
        )}

        {params.error === "invalid" && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            Invalid feedback moderation request.
          </p>
        )}

        {params.error === "failed" && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            Feedback could not be updated. Please try again.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            Feedback could not be loaded.
          </p>
        )}

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<MessageSquare className="h-5 w-5" />}
            label="Total reviews"
            value={feedback.length}
            caption="All time"
            tone="accent"
          />
          <StatCard
            icon={<Star className="h-5 w-5" />}
            label="Average visible rating"
            value={`${averageRating} / 5`}
            caption="Satisfaction"
            tone="amber"
          />
          <StatCard
            icon={<Eye className="h-5 w-5" />}
            label="Visible reviews"
            value={visible.length}
            caption="Public"
            tone="emerald"
          />
          <StatCard
            icon={<EyeOff className="h-5 w-5" />}
            label="Hidden reviews"
            value={hidden.length}
            caption="Moderated"
            tone="accent"
          />
        </section>

        {/* Event-wise Ratings */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            Event-wise ratings
          </h2>

          {eventStats.size === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              No visible reviews are available yet.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[...eventStats.entries()].map(([eventId, stats]) => (
                <article
                  key={eventId}
                  className="rounded-2xl border border-line bg-surface p-6 space-y-2"
                >
                  <h3 className="font-display text-lg font-bold text-ink">
                    {stats.title}
                  </h3>
                  <p className="flex items-center gap-2 font-display text-2xl font-bold text-warning">
                    <Star className="h-5 w-5 fill-warning" />
                    {(stats.rating / stats.total).toFixed(1)} / 5
                  </p>
                  <p className="text-xs text-muted">
                    {stats.total} visible reviews
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Moderation Filters & List */}
        <section className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              All student reviews
            </h2>
            <p className="mt-1 text-xs text-muted">
              Showing {filteredFeedback.length} of {feedback.length} reviews
            </p>
          </div>

          <form
            method="GET"
            action="/admin/feedback"
            className="grid gap-4 rounded-3xl border border-line bg-surface p-6 sm:grid-cols-2 lg:grid-cols-5 items-end"
          >
            <label className="block space-y-1.5">
              <span className="text-xs text-muted">Search reviews</span>
              <input
                type="search"
                name="q"
                defaultValue={params.q ?? ""}
                placeholder="Review, event, reviewer..."
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs text-muted">Event</span>
              <select
                name="event"
                defaultValue={selectedEvent}
                className={inputClass}
              >
                <option value="all">All events</option>
                {eventOptions.map(([eventId, title]) => (
                  <option key={eventId} value={eventId}>
                    {title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs text-muted">Visibility</span>
              <select
                name="status"
                defaultValue={selectedStatus}
                className={inputClass}
              >
                <option value="all">All reviews</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs text-muted">Rating</span>
              <select
                name="rating"
                defaultValue={selectedRating}
                className={inputClass}
              >
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} stars
                  </option>
                ))}
              </select>
            </label>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white hover:bg-accent-hover"
              >
                Apply
              </button>
              <Link
                href="/admin/feedback"
                className="rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-accent/50"
              >
                Reset
              </Link>
            </div>
          </form>

          {!filteredFeedback.length ? (
            <div className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-sm text-muted">
              No matching reviews. Try adjusting your filters.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredFeedback.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                        {item.events?.title ?? "Unknown event"}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          item.status === "visible"
                            ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                            : "border-warning/35 bg-warning/10 text-warning"
                        }`}
                      >
                        {item.status === "visible" ? "Visible" : "Hidden"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-warning">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < item.rating
                              ? "fill-warning text-warning"
                              : "text-line-strong"
                          }`}
                        />
                      ))}
                      <span className="ml-2 text-xs font-semibold text-ink">
                        {item.rating}/5
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-ink/90">
                      {item.review}
                    </p>

                    <div className="rounded-xl border border-line bg-bg/50 p-3.5 text-xs space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                        Reviewer identity · Admin only
                      </p>
                      <strong className="block text-ink">
                        {item.show_name && item.display_name
                          ? item.display_name
                          : "Anonymous reviewer"}
                      </strong>
                      <p className="text-muted">
                        {item.show_name
                          ? "Public name consented"
                          : "Publicly anonymous"}{" "}
                        · ID: {item.user_id.slice(0, 8)}…
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="text-[11px] text-muted">
                      {new Date(item.created_at).toLocaleString("en-IN")}
                    </span>

                    <form action={updateFeedbackVisibility}>
                      <input type="hidden" name="feedbackId" value={item.id} />
                      <input
                        type="hidden"
                        name="status"
                        value={item.status === "visible" ? "hidden" : "visible"}
                      />
                      <button
                        type="submit"
                        className="rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
                      >
                        {item.status === "visible"
                          ? "Hide review"
                          : "Restore review"}
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

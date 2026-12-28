import { Suspense } from "react";
import {
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Star,
  Trash2,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { eventDate, requireStudent } from "@/lib/events";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import {
  submitEventFeedback,
  updateEventFeedback,
  deleteEventFeedback,
} from "./actions";

export const dynamic = "force-dynamic";

function getCurrentTimestamp() {
  return Date.now();
}

type RegistrationRow = {
  id: string;
  event_id: string;
  team_name: string;
  status: string;
  events: {
    title: string;
    starts_at: string;
    ends_at: string;
    venue: string;
  }[] | null;
  team_members: {
    checked_in_at: string | null;
  }[];
};

type FeedbackRow = {
  id: string;
  registration_id: string;
  rating: number;
  review: string;
  status: string;
  created_at: string;
  show_name: boolean;
  display_name: string | null;
};

type SearchParams = {
  error?: string;
  submitted?: string;
};

async function MyFeedbackContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { user, supabase } = await requireStudent();
  const params = await searchParams;

  const [registrationsResult, feedbackResult] = await Promise.all([
    supabase
      .from("registrations")
      .select(`
        id,
        event_id,
        team_name,
        status,
        events (
          title,
          starts_at,
          ends_at,
          venue
        ),
        team_members (
          checked_in_at
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),

    supabase
      .from("event_feedback")
      .select(
        "id, registration_id, rating, review, status, created_at, show_name, display_name"
      )
      .eq("user_id", user.id),
  ]);

  const registrationRows = (
    registrationsResult.data ?? []
  ) as unknown as RegistrationRow[];

  const feedbackRows = (
    feedbackResult.data ?? []
  ) as FeedbackRow[];

  const existingFeedback = new Map(
    feedbackRows.map((item) => [item.registration_id, item])
  );

  const now = getCurrentTimestamp();

  const eligibleRegistrations = registrationRows.filter(
    (registration) => {
      const event = registration.events?.[0] ?? null;

      if (!event) return false;

      return (
        registration.status === "active" &&
        new Date(event.ends_at).getTime() <= now &&
        registration.team_members.some((member) =>
          Boolean(member.checked_in_at)
        )
      );
    }
  );

  const errorMessages: Record<string, string> = {
    invalid: "Invalid feedback request.",
    rating: "Please select a valid rating between 1 and 5.",
    review: "Review must contain between 10 and 1000 characters.",
    publicname: "Your profile name is missing or invalid.",
    notfound: "Feedback or registration could not be found.",
    ineligible: "You are not eligible to modify this feedback.",
    notcompleted: "Feedback is available only after the event ends.",
    attendance: "Your attendance must be recorded before feedback.",
    duplicate: "Feedback has already been submitted for this registration.",
    failed: "Something went wrong. Please try again.",
  };

  return (
    <EventShell signedIn>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Student"
          title="My"
          accent="feedback"
          description="Share your honest experience and help organizers craft even better campus events."
        />

        {params.submitted === "1" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-600/25 bg-emerald-50 px-5 py-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            Feedback submitted successfully!
          </div>
        )}

        {params.error && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            {errorMessages[params.error] ??
              "Unable to process your feedback request."}
          </div>
        )}

        {registrationsResult.error || feedbackResult.error ? (
          <div className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger">
            Unable to load feedback. Please refresh and try again.
          </div>
        ) : eligibleRegistrations.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
              <MessageSquare className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              No feedback available yet
            </h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Feedback unlocks after an event ends and your attendance is recorded.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {eligibleRegistrations.map((registration) => {
              const event = registration.events?.[0] ?? null;

              if (!event) return null;

              const existing = existingFeedback.get(registration.id);

              return (
                <section
                  key={registration.id}
                  className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink">
                        {event.title}
                      </h2>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-accent/80" />
                          {eventDate(event.starts_at)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-accent/80" />
                          {event.venue}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        Team: <span className="text-ink">{registration.team_name || "Individual"}</span>
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit items-center rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                        existing
                          ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                          : "border-warning/35 bg-warning/10 text-warning"
                      }`}
                    >
                      {existing ? "Submitted" : "Pending"}
                    </span>
                  </div>

                  {existing ? (
                    <div className="space-y-5 border-t border-line pt-5">
                      <div className="flex items-center gap-1 text-warning">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4.5 w-4.5 ${
                              i < existing.rating
                                ? "fill-warning text-warning"
                                : "text-line-strong"
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-sm font-semibold text-ink">
                          {existing.rating}/5
                        </span>
                      </div>

                      <p className="rounded-xl border border-line bg-bg/60 p-4 text-sm leading-relaxed text-ink/90">
                        {existing.review}
                      </p>

                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
                        <span>Submitted: {eventDate(existing.created_at)}</span>
                        <span>
                          Status:{" "}
                          <strong className="text-ink">
                            {existing.status === "visible"
                              ? "Public"
                              : "Hidden by admin"}
                          </strong>
                        </span>
                        <span>
                          Identity:{" "}
                          <strong className="text-ink">
                            {existing.show_name && existing.display_name
                              ? existing.display_name
                              : "Anonymous"}
                          </strong>
                        </span>
                      </div>

                      <details className="rounded-2xl border border-line bg-surface-elevated/60 p-4">
                        <summary className="cursor-pointer text-sm font-semibold text-accent hover:underline">
                          Edit your review
                        </summary>

                        <form
                          action={updateEventFeedback.bind(null, existing.id)}
                          className="mt-4 space-y-4"
                        >
                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-muted">
                              Rating
                            </span>
                            <select
                              name="rating"
                              required
                              defaultValue={String(existing.rating)}
                              className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                            >
                              {[5, 4, 3, 2, 1].map((rating) => (
                                <option key={rating} value={rating}>
                                  {rating} star{rating > 1 ? "s" : ""}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-muted">
                              Your review
                            </span>
                            <textarea
                              name="review"
                              required
                              minLength={10}
                              maxLength={1000}
                              rows={4}
                              defaultValue={existing.review}
                              className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </label>

                          <label className="flex items-center gap-2.5 text-xs text-ink/90">
                            <input
                              type="checkbox"
                              name="show_name"
                              value="on"
                              defaultChecked={existing.show_name}
                              className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
                            />
                            <span>Show my name with this public review</span>
                          </label>

                          <button
                            type="submit"
                            className="inline-flex items-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-bg hover:bg-accent-hover"
                          >
                            Save changes
                          </button>
                        </form>
                      </details>

                      <form
                        action={deleteEventFeedback.bind(null, existing.id)}
                        className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
                      >
                        <p className="text-xs text-muted">
                          Deleting your review is permanent. You can submit again after deletion.
                        </p>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-muted transition-colors hover:border-danger/50 hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete review
                        </button>
                      </form>
                    </div>
                  ) : (
                    <form
                      action={submitEventFeedback.bind(null, registration.id)}
                      className="space-y-4 border-t border-line pt-5"
                    >
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-muted">
                          Rating
                        </span>
                        <select
                          name="rating"
                          required
                          defaultValue=""
                          className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                        >
                          <option value="" disabled>
                            Select rating
                          </option>
                          <option value="5">5 - Excellent</option>
                          <option value="4">4 - Very good</option>
                          <option value="3">3 - Good</option>
                          <option value="2">2 - Fair</option>
                          <option value="1">1 - Poor</option>
                        </select>
                      </label>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-muted">
                          Your review
                        </span>
                        <textarea
                          name="review"
                          required
                          minLength={10}
                          maxLength={1000}
                          rows={4}
                          className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                          placeholder="Share your experience (10-1000 characters)"
                        />
                      </label>

                      <label className="flex items-center gap-2.5 text-xs text-ink/90">
                        <input
                          type="checkbox"
                          name="show_name"
                          value="on"
                          className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
                        />
                        <span>Show my name with this public review</span>
                      </label>

                      <p className="text-xs text-muted">
                        Your review is anonymous by default unless you choose to display your name.
                      </p>

                      <button
                        type="submit"
                        className="inline-flex items-center rounded-xl bg-accent px-5 py-3 text-sm font-bold text-bg hover:bg-accent-hover"
                      >
                        Submit feedback
                      </button>
                    </form>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

export default function MyFeedbackPage({
  searchParams,
}: PageProps<"/my-feedback">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface" />
        </EventShell>
      }
    >
      <MyFeedbackContent searchParams={searchParams} />
    </Suspense>
  );
}

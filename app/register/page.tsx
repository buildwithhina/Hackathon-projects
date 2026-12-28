import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { TeamForm } from "@/app/register/TeamForm";
import { eventDate, eventFields, eventRichFields, uuid, type EventRichData } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export default function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
        </EventShell>
      }
    >
      <Registration searchParams={searchParams} />
    </Suspense>
  );
}

async function Registration({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { event: id } = await searchParams;

  if (typeof id !== "string" || !uuid.test(id)) {
    return (
      <EventShell>
        <div className="rounded-3xl border border-line bg-surface p-10 text-center">
          <h1 className="font-display text-3xl font-bold text-ink">
            Choose an event
          </h1>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
          >
            Explore events
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </EventShell>
    );
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  const [event, auth, seats, queue, reviews] = await Promise.all([
    supabase
      .from("events")
      .select(eventFields)
      .eq("id", id)
      .eq("published", true)
      .maybeSingle(),

    supabase.auth.getUser(),

    supabase.rpc("event_seats", {
      p_event: id,
    }),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("event_id", id)
      .eq("status", "waiting"),

    admin
      .from("event_feedback")
      .select(
        "id,rating,review,created_at,show_name,display_name"
      )
      .eq("event_id", id)
      .eq("status", "visible")
      .order("created_at", { ascending: false }),
  ]);

  if (!event.data) {
    return (
      <EventShell>
        <div className="rounded-3xl border border-line bg-surface p-10 text-center">
          <h1 className="font-display text-3xl font-bold text-ink">
            {event.error
              ? "Could not load this event"
              : "Event unavailable"}
          </h1>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to events
          </Link>
        </div>
      </EventShell>
    );
  }

  const info = event.data;
  const user = auth.data.user;

  // Fetch optional team-size rules safely
  const { data: richData } = await supabase
    .from("events")
    .select(eventRichFields)
    .eq("id", id)
    .maybeSingle();
  const rich = (richData ?? {}) as EventRichData;
  const ruleMin =
    rich.participation_type === "solo" ? 1 : Math.max(1, rich.min_team_size ?? 1);
  const ruleMax =
    rich.participation_type === "solo"
      ? 1
      : Math.min(20, Math.max(ruleMin, rich.max_team_size ?? 20));

  const availableSeats =
    typeof seats.data === "number" ? seats.data : 0;

  const [registration, waitlist] = user
    ? await Promise.all([
        supabase
          .from("registrations")
          .select("id")
          .eq("event_id", id)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle(),

        supabase
          .from("event_waitlist")
          .select("id")
          .eq("event_id", id)
          .eq("user_id", user.id)
          .eq("status", "waiting")
          .maybeSingle(),
      ])
    : [null, null];

  // eslint-disable-next-line react-hooks/purity
  const currentTime = Date.now();
  const closed = Date.parse(info.registration_deadline) <= currentTime;

  const waitingCount = queue.count ?? 0;
  const queueCheckFailed = Boolean(queue.error);
  const waitlistMode =
    availableSeats === 0 || waitingCount > 0 || queueCheckFailed;

  const allReviews = reviews.data ?? [];
  const reviewCount = allReviews.length;
  const displayedReviews = allReviews.slice(0, 10);
  const average =
    reviewCount > 0
      ? allReviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount
      : 0;

  return (
    <EventShell signedIn={Boolean(user)}>
      <div className="space-y-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Explore events
        </Link>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Event Info */}
          <section className="rounded-3xl border border-line bg-surface p-7 sm:p-9 lg:col-span-7 space-y-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                {info.category}
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {info.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {info.description}
              </p>
            </div>

            <dl className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-bg/50 p-4">
                <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  <Calendar className="h-3.5 w-3.5 text-accent" /> Starts
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {eventDate(info.starts_at)}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-bg/50 p-4">
                <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  <Calendar className="h-3.5 w-3.5 text-accent" /> Ends
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {eventDate(info.ends_at)}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-bg/50 p-4">
                <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  <MapPin className="h-3.5 w-3.5 text-accent" /> Venue
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {info.venue}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-bg/50 p-4">
                <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  <Clock className="h-3.5 w-3.5 text-accent" /> Deadline
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {eventDate(info.registration_deadline)}
                </dd>
              </div>
              {!closed && (
                <div className="rounded-xl border border-accent/30 bg-accent/10 p-4 sm:col-span-2">
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <Users className="h-3.5 w-3.5" /> Available seats
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-ink">
                    {availableSeats}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Reviews */}
          <section className="rounded-3xl border border-line bg-surface p-7 lg:col-span-5 space-y-5">
            <h2 className="font-display text-2xl font-bold text-ink">
              Event Reviews
            </h2>

            {reviews.error ? (
              <p className="text-sm text-muted">
                Reviews are temporarily unavailable.
              </p>
            ) : reviewCount > 0 ? (
              <>
                <div className="flex items-center gap-2.5 rounded-xl border border-line bg-bg/50 px-4 py-3">
                  <div className="flex items-center gap-0.5 text-warning">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < Math.round(average)
                            ? "fill-warning text-warning"
                            : "text-line-strong"
                        }`}
                      />
                    ))}
                  </div>
                  <strong className="text-sm text-ink">
                    {average.toFixed(1)}/5
                  </strong>
                  <span className="text-xs text-muted">
                    ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </div>

                <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                  {displayedReviews.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-line bg-bg/40 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5 text-warning">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < item.rating
                                  ? "fill-warning text-warning"
                                  : "text-line-strong"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[10px] text-muted">
                          {new Date(item.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink/90">
                        {item.review}
                      </p>
                      <p className="text-[11px] text-muted">
                        {item.show_name && item.display_name
                          ? item.display_name
                          : "Verified attendee"}
                      </p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-line-strong p-6 text-center text-sm text-muted">
                No reviews yet. Be the first to share your experience after attending!
              </p>
            )}
          </section>
        </div>

        {/* Registration Action */}
        {registration?.data ? (
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-600/25 bg-emerald-50 p-7 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  You&apos;re registered!
                </h2>
                <p className="text-sm text-emerald-800">
                  Your QR passes are ready to view and download.
                </p>
              </div>
            </div>
            <Link
              href={`/my-registrations?registration=${registration.data.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              View passes
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </section>
        ) : closed ? (
          <section className="rounded-3xl border border-line bg-surface p-7">
            <h2 className="font-display text-2xl font-bold text-ink">
              Registration is closed
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              The registration deadline for this event has passed.
            </p>
          </section>
        ) : waitlist?.data ? (
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-warning/35 bg-warning/10 p-7 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                You&apos;re on the waitlist
              </h2>
              <p className="mt-1 text-sm text-warning/90">
                We&apos;ll notify you if seats open up. Track your position in My Registrations.
              </p>
            </div>
            <Link
              href="/my-registrations"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              My registrations
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </section>
        ) : user ? (
          <TeamForm
            eventId={id}
            email={user.email ?? ""}
            name={
              typeof user.user_metadata.full_name === "string"
                ? user.user_metadata.full_name
                : ""
            }
            minMembers={ruleMin}
            maxMembers={
              waitlistMode
                ? ruleMax
                : Math.min(ruleMax, Math.max(1, availableSeats))
            }
            waitlist={waitlistMode}
          />
        ) : (
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-line bg-surface p-7 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Sign in to continue
              </h2>
              <p className="mt-1 text-sm text-muted">
                Use your EventHub account to register or join the waitlist.
              </p>
            </div>
            <Link
              href={`/login?next=${encodeURIComponent(`/register?event=${id}`)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              Sign in
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </section>
        )}
      </div>
    </EventShell>
  );
}

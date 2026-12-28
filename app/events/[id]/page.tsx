import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { eventDate, eventFields, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { EventDetailActions } from "./EventDetailActions";
import { CountdownTimer } from "@/app/components/ui/CountdownTimer";
import { CalendarButton } from "@/app/components/ui/CalendarButton";

export const dynamic = "force-dynamic";

function getEventImage(category: string, title: string) {
  const value = `${category} ${title}`.toLowerCase();
  if (/tech|ai|coding|hackathon|software|computer|program/.test(value)) {
    return "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1400&q=85";
  }
  if (/music|concert|singing|dance|dj|cultural/.test(value)) {
    return "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1400&q=85";
  }
  if (/workshop|seminar|learning|education|training/.test(value)) {
    return "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1400&q=85";
  }
  if (/business|startup|entrepreneur|network|pitch/.test(value)) {
    return "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1400&q=85";
  }
  return "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=85";
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();

  const supabase = await createClient();
  const admin = createAdminClient();

  const [eventRes, authRes, seatsRes, reviewsRes, roundsRes] = await Promise.all([
    supabase
      .from("events")
      .select(eventFields)
      .eq("id", id)
      .eq("published", true)
      .maybeSingle(),
    supabase.auth.getUser(),
    supabase.rpc("event_seats", { p_event: id }),
    admin
      .from("event_feedback")
      .select("id,rating,review,created_at,show_name,display_name")
      .eq("event_id", id)
      .eq("status", "visible")
      .order("created_at", { ascending: false }),
    supabase
      .from("event_rounds")
      .select("id,round_number,title,description,deadline,status")
      .eq("event_id", id)
      .order("round_number", { ascending: true }),
  ]);

  if (!eventRes.data) notFound();

  const event = eventRes.data;
  const user = authRes.data.user;
  const availableSeats = typeof seatsRes.data === "number" ? seatsRes.data : 0;
  const bookedSeats = Math.max(0, event.capacity - availableSeats);
  const fillPct =
    event.capacity > 0
      ? Math.min(100, Math.round((bookedSeats / event.capacity) * 100))
      : 0;

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const closed = Date.parse(event.registration_deadline) <= now;
  const closingSoon =
    !closed && Date.parse(event.registration_deadline) - now < 72 * 60 * 60 * 1000;

  const reviews = reviewsRes.data ?? [];
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  let staffRole: string | undefined;
  let alreadyRegistered = false;
  if (user) {
    const [staffRes, regRes] = await Promise.all([
      supabase
        .from("eventhub_staff")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("registrations")
        .select("id")
        .eq("event_id", id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle(),
    ]);
    staffRole = staffRes.data?.role;
    alreadyRegistered = Boolean(regRes.data);
  }

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={user ? "/dashboard" : "/explore"}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to opportunities
          </Link>
          <EventDetailActions eventId={event.id} title={event.title} />
        </div>

        {/* Hero Cover */}
        <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="relative aspect-[21/9] min-h-[240px] w-full overflow-hidden">
            <Image
              src={getEventImage(event.category, event.title)}
              alt={event.title}
              fill
              unoptimized
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-transparent" />
            <div className="absolute inset-x-6 bottom-6 sm:inset-x-10 sm:bottom-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/20 bg-bg/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink backdrop-blur-md">
                  {event.category}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${
                    closed
                      ? "border-line-strong bg-bg/80 text-muted"
                      : closingSoon
                        ? "border-warning/40 bg-warning/20 text-warning"
                        : "border-accent/40 bg-accent/20 text-accent"
                  }`}
                >
                  {closed
                    ? "Registration Closed"
                    : closingSoon
                      ? "Closing Soon"
                      : "Registration Open"}
                </span>
              </div>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
                {event.title}
              </h1>
            </div>
          </div>
        </section>

        {/* Main Content + Sticky Register Sidebar */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            {/* Overview */}
            <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-4">
              <h2 className="font-display text-2xl font-bold text-ink">
                Overview
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90 sm:text-base">
                {event.description}
              </p>
            </section>

            {/* Multi-Round Timeline */}
            {Boolean(roundsRes.data?.length) && (
              <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-5">
                <h2 className="font-display text-2xl font-bold text-ink">
                  Rounds &amp; Stages
                </h2>
                <div className="space-y-3">
                  {(roundsRes.data ?? []).map((round) => (
                    <div
                      key={round.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg p-4"
                    >
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                          Round {round.round_number}
                        </span>
                        <h3 className="font-display text-lg font-bold text-ink">
                          {round.title}
                        </h3>
                        {round.description && (
                          <p className="text-xs text-muted">{round.description}</p>
                        )}
                      </div>
                      <span className="font-mono text-xs text-muted">
                        Due {eventDate(round.deadline)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Key Details & Timeline */}
            <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-bold text-ink">
                Timeline &amp; Venue
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-line bg-bg/50 p-4">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <Clock className="h-3.5 w-3.5" /> Registration Deadline
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {eventDate(event.registration_deadline)}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-bg/50 p-4">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <Calendar className="h-3.5 w-3.5" /> Event Starts
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {eventDate(event.starts_at)}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-bg/50 p-4">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <Calendar className="h-3.5 w-3.5" /> Event Ends
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {eventDate(event.ends_at)}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-bg/50 p-4">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <MapPin className="h-3.5 w-3.5" /> Venue
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {event.venue}
                  </p>
                </div>
              </div>
            </section>

            {/* Perks / Rules */}
            <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-4">
              <h2 className="font-display text-2xl font-bold text-ink">
                What&apos;s Included
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-bg/50 p-4 text-xs text-ink">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-accent" />
                  <span>Instant QR Entry Pass</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-bg/50 p-4 text-xs text-ink">
                  <Award className="h-5 w-5 shrink-0 text-warning" />
                  <span>Verified Certificate</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-bg/50 p-4 text-xs text-ink">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
                  <span>Leaderboard Points</span>
                </div>
              </div>
            </section>

            {/* Reviews */}
            <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-ink">
                  Participant Reviews
                </h2>
                {reviews.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/35 bg-warning/10 px-3 py-1 text-xs font-bold text-warning">
                    <Star className="h-3.5 w-3.5 fill-warning" />
                    {avgRating.toFixed(1)} ({reviews.length})
                  </span>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line-strong p-6 text-center text-sm text-muted">
                  No reviews yet. Be the first to rate this event after attending!
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.slice(0, 8).map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-line bg-bg/40 p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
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
                      <p className="text-sm text-ink/90">{item.review}</p>
                      <p className="text-xs text-muted">
                        {item.show_name && item.display_name
                          ? item.display_name
                          : "Verified attendee"}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-accent/35 bg-surface p-6 sm:p-7 shadow-2xl space-y-5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                  Registration Status
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                  {alreadyRegistered
                    ? "You're registered"
                    : closed
                      ? "Registration closed"
                      : availableSeats === 0
                        ? "Waitlist open"
                        : `${availableSeats} seats left`}
                </h3>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-accent" />
                    Capacity
                  </span>
                  <span className="font-mono text-ink">
                    {bookedSeats} / {event.capacity}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-bg">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              {alreadyRegistered ? (
                <Link
                  href="/my-registrations"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-bg hover:bg-accent-hover"
                >
                  View QR Pass
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : closed ? (
                <button
                  disabled
                  className="inline-flex w-full items-center justify-center rounded-xl border border-line-strong bg-surface-elevated px-5 py-3.5 text-sm font-semibold text-muted"
                >
                  Deadline Passed
                </button>
              ) : (
                <Link
                  href={`/register?event=${event.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-bg transition-all hover:bg-accent-hover hover:shadow-[0_12px_28px_-10px_rgba(10,10,10,0.08)]"
                >
                  {availableSeats === 0 ? "Join Waitlist" : "Register Now"}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}

              {!closed && (
                <CountdownTimer
                  targetIso={event.registration_deadline}
                  label="Registration closes in"
                />
              )}

              <CalendarButton
                title={event.title}
                description={event.description}
                venue={event.venue}
                startsAt={event.starts_at}
                endsAt={event.ends_at}
              />

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href={`/events/${event.id}/submissions`}
                  className="rounded-xl border border-line bg-bg/60 px-3 py-2 text-center text-[11px] font-semibold text-ink hover:border-accent/40 hover:text-accent"
                >
                  Submissions
                </Link>
                <Link
                  href={`/events/${event.id}/team-finder`}
                  className="rounded-xl border border-line bg-bg/60 px-3 py-2 text-center text-[11px] font-semibold text-ink hover:border-accent/40 hover:text-accent"
                >
                  Team Finder
                </Link>
              </div>

              <p className="text-center text-xs text-muted">
                Solo &amp; team registration supported · Free campus entry
              </p>
            </div>
          </aside>
        </div>
      </div>
    </EventShell>
  );
}

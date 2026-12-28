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
import { eventDate, eventFields, eventRichFields, uuid, type EventRichData } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { EventDetailActions } from "./EventDetailActions";
import { CountdownTimer } from "@/app/components/ui/CountdownTimer";
import { CalendarButton } from "@/app/components/ui/CalendarButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) return { title: "Event | EventHub" };
  const supabase = await createClient();
  const { data: ev } = await supabase
    .from("events")
    .select("title,description,category,venue")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (!ev) return { title: "Event Not Found | EventHub" };
  return {
    title: `${ev.title} | EventHub`,
    description: ev.description.slice(0, 160),
    openGraph: {
      title: ev.title,
      description: `${ev.category} · ${ev.venue} — ${ev.description.slice(0, 130)}`,
      type: "website",
    },
  };
}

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

  // Fetch optional extended fields safely (never crashes if 11_event_rich_fields.sql isn't run yet)
  const { data: richData } = await supabase
    .from("events")
    .select(eventRichFields)
    .eq("id", id)
    .maybeSingle();
  const rich = (richData ?? {}) as EventRichData;
  const coverImage =
    safeHttpUrl(rich.banner_url ?? "") || getEventImage(event.category, event.title);
  const meetingUrl = safeHttpUrl(rich.meeting_url ?? "");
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
  let registrationStatus: "active" | "pending" | null = null;
  let isSavedServer = false;
  if (user) {
    const [staffRes, regRes, savedRes] = await Promise.all([
      supabase
        .from("eventhub_staff")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("registrations")
        .select("id,status")
        .eq("event_id", id)
        .eq("user_id", user.id)
        .in("status", ["pending", "active"])
        .maybeSingle(),
      supabase
        .from("saved_events")
        .select("id")
        .eq("event_id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    staffRole = staffRes.data?.role;
    isSavedServer = Boolean(savedRes.data);
    registrationStatus =
      regRes.data?.status === "active"
        ? "active"
        : regRes.data?.status === "pending"
          ? "pending"
          : null;
  }

  // Safely check winners podium (requires 15_features_suite.sql)
  const { data: winnerFlag } = await supabase
    .from("events")
    .select("winners_published")
    .eq("id", id)
    .maybeSingle();

  let topWinners: Array<{ id: string; title: string; team_name: string; avg: number }> = [];
  if (winnerFlag?.winners_published) {
    const { data: rpcWinners, error: rpcErr } = await supabase.rpc("get_event_winners", {
      p_event: id,
    });
    if (!rpcErr && Array.isArray(rpcWinners)) {
      topWinners = (rpcWinners as Array<{ id: string; title: string; team_name: string; avg_score: number }>).map(
        (w) => ({
          id: w.id,
          title: w.title,
          team_name: w.team_name,
          avg: Number(w.avg_score) || 0,
        })
      );
    } else {
      // Safe fallback using admin client strictly gated on winners_published === true
      const { data: subs } = await admin
        .from("project_submissions")
        .select("id,title,team_name,submission_scores(total_score)")
        .eq("event_id", id);
      topWinners = (subs ?? [])
        .map((s) => {
          const scores = (s.submission_scores ?? []) as Array<{ total_score: number }>;
          const avg =
            scores.length > 0
              ? scores.reduce((a, b) => a + (b.total_score ?? 0), 0) / scores.length
              : 0;
          return { id: s.id, title: s.title, team_name: s.team_name, avg };
        })
        .sort((a, b) => b.avg - a.avg)
        .slice(0, 3);
    }
  }
  const alreadyRegistered = registrationStatus === "active";
  const pendingApproval = registrationStatus === "pending";
  const canViewMeetingUrl = Boolean(meetingUrl && (alreadyRegistered || staffRole));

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
          <EventDetailActions
            eventId={event.id}
            title={event.title}
            initialSaved={user ? isSavedServer : undefined}
          />
        </div>

        {/* Hero Cover */}
        <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="relative aspect-[21/9] min-h-[240px] w-full overflow-hidden">
            <Image
              src={coverImage}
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
                {rich.event_mode && (
                  <span className="rounded-full border border-white/20 bg-bg/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur-md">
                    {rich.event_mode}
                  </span>
                )}
                {rich.participation_type && (
                  <span className="rounded-full border border-white/20 bg-bg/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur-md">
                    {rich.participation_type === "solo"
                      ? "Solo"
                      : `Team ${rich.min_team_size ?? 1}–${rich.max_team_size ?? 4}`}
                  </span>
                )}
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
              {rich.organizer_name && (
                <p className="mt-2 inline-flex rounded-full border border-line-strong bg-bg/85 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink backdrop-blur-md">
                  Hosted by {rich.organizer_name}
                </p>
              )}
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

            {/* Winners Podium */}
            {topWinners.length > 0 && (
              <section className="rounded-3xl border border-accent/35 bg-surface p-7 sm:p-8 space-y-5">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-2xl font-bold text-ink">
                    Official Winners Podium
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  {topWinners.map((w, idx) => (
                    <div
                      key={w.id}
                      className={`rounded-2xl border p-5 ${
                        idx === 0
                          ? "border-accent bg-accent/10"
                          : "border-line bg-bg"
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-accent">
                        #{idx + 1} Place
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold text-ink">
                        {w.title}
                      </h3>
                      <p className="text-xs text-muted">{w.team_name}</p>
                      <p className="mt-2 font-mono text-sm font-bold text-ink">
                        {w.avg.toFixed(1)} / 40
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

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

            {/* Prizes, Eligibility & Rules */}
            {(rich.prize_pool || rich.eligibility || rich.rules || rich.contact_info || canViewMeetingUrl) && (
              <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-5">
                <h2 className="font-display text-2xl font-bold text-ink">
                  Event Information &amp; Rules
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {rich.prize_pool && (
                    <div className="rounded-2xl border border-accent/25 bg-accent/5 p-4">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                        Prize Pool &amp; Rewards
                      </span>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {rich.prize_pool}
                      </p>
                    </div>
                  )}
                  {rich.eligibility && (
                    <div className="rounded-2xl border border-line bg-bg/60 p-4">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                        Eligibility
                      </span>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {rich.eligibility}
                      </p>
                    </div>
                  )}
                  {rich.contact_info && (
                    <div className="rounded-2xl border border-line bg-bg/60 p-4">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                        Coordinator Contact
                      </span>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {rich.contact_info}
                      </p>
                    </div>
                  )}
                  {canViewMeetingUrl && meetingUrl && (
                    <div className="rounded-2xl border border-line bg-bg/60 p-4">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                        Meeting Link
                      </span>
                      <a
                        href={meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block truncate text-sm font-semibold text-accent hover:underline"
                      >
                        Join online session
                      </a>
                    </div>
                  )}
                </div>
                {rich.rules && (
                  <div className="rounded-2xl border border-line bg-bg/60 p-5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                      Rules &amp; Guidelines
                    </span>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {rich.rules}
                    </p>
                  </div>
                )}
              </section>
            )}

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
                    : pendingApproval
                      ? "Approval pending"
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
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              {alreadyRegistered ? (
                <Link
                  href="/my-registrations"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-white hover:bg-accent-hover"
                >
                  View QR Pass
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : pendingApproval ? (
                <Link
                  href="/my-registrations"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-5 py-3.5 text-sm font-bold text-warning hover:bg-warning/15"
                >
                  View Pending Status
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
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-white transition-all hover:bg-accent-hover hover:shadow-[0_12px_28px_-10px_rgba(10,10,10,0.08)]"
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
                {rich.participation_type === "solo"
                  ? "Individual registration"
                  : rich.participation_type === "team"
                    ? `Team of ${rich.min_team_size ?? 2}–${rich.max_team_size ?? 4}`
                    : "Solo & team registration"}{" "}
                · {Number(rich.registration_fee ?? 0) > 0 ? `₹${rich.registration_fee}` : "Free entry"}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </EventShell>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { eventDate, normalizeRelation, requireStudent } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";
import { Pass } from "@/app/my-registrations/Pass";
import { TeamInviteCard } from "@/app/my-registrations/TeamInviteCard";
import { JoinTeamByCode } from "@/app/my-registrations/JoinTeamByCode";
import {
  cancelRegistration,
  withdrawFromWaitlist,
} from "@/app/my-registrations/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

export default function MyRegistrations({
  searchParams,
}: PageProps<"/my-registrations">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="space-y-6 animate-pulse">
            <div className="h-24 rounded-2xl border border-line bg-surface" />
            <div className="h-56 rounded-2xl border border-line bg-surface" />
          </div>
        </EventShell>
      }
    >
      <Registrations searchParams={searchParams} />
    </Suspense>
  );
}

async function Registrations({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const selected = params.registration;
  const { supabase, user } = await requireStudent("/my-registrations");
  const admin = createAdminClient();

  const [
    { data, error },
    { data: waitlistEntries, error: waitlistError },
    { data: queueEntries, error: queueError },
  ] = await Promise.all([
    supabase
      .from("registrations")
      .select(
        "id,event_id,team_name,status,created_at,events(title,starts_at,venue),team_members(id,name,pass_token,checked_in_at,status)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),

    admin
      .from("event_waitlist")
      .select(
        "id,event_id,team_name,members,status,created_at,processed_at,events(title,starts_at,venue)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),

    admin
      .from("event_waitlist")
      .select("id,event_id,created_at")
      .eq("status", "waiting")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  const messages: Record<string, string> = {
    invalid: "Invalid registration.",
    notfound: "Registration not found.",
    inactive: "This registration is already cancelled.",
    started: "Registration cannot be cancelled after the event has started.",
    checkedin:
      "This registration cannot be cancelled because an attendee has checked in.",
    failed: "Cancellation failed. Please try again.",
  };

  const errorCode = typeof params.error === "string" ? params.error : "";

  const waitlistMessages: Record<string, string> = {
    invalid: "Invalid waitlist entry.",
    notfound: "Waitlist entry not found.",
    inactive: "This waitlist entry is no longer active.",
    failed: "Could not withdraw from the waitlist. Please try again.",
  };

  const waitlistErrorCode =
    typeof params.waitlistError === "string" ? params.waitlistError : "";

  const waitingQueue = queueEntries ?? [];

  // Safely load optional invite codes & shortlist badges (if 15_features_suite.sql is applied)
  const extraMap = new Map<string, { invite_code?: string | null; shortlist_status?: string | null }>();
  const regIds = (data ?? []).map((r) => r.id);
  if (regIds.length > 0) {
    const { data: extraRows } = await admin
      .from("registrations")
      .select("id,invite_code,shortlist_status")
      .in("id", regIds);
    for (const row of extraRows ?? []) {
      extraMap.set(row.id, {
        invite_code: row.invite_code,
        shortlist_status: row.shortlist_status,
      });
    }
  }

  // Safely look up optional online meeting links for registered events
  const regEventIds = [
    ...new Set((data ?? []).map((r) => r.event_id).filter(Boolean)),
  ];
  const meetingMap = new Map<string, string>();
  if (regEventIds.length > 0) {
    const { data: meetingRows } = await admin
      .from("events")
      .select("id,meeting_url")
      .in("id", regEventIds);
    for (const row of meetingRows ?? []) {
      const safe = safeHttpUrl(row.meeting_url ?? "");
      if (safe) meetingMap.set(row.id, safe);
    }
  }

  return (
    <EventShell signedIn>
      <div className="space-y-12">
        <SectionHeader
          eyebrow="EventHub / Your Activity"
          title="My"
          accent="registrations"
          description="Access your QR entry passes, monitor waitlist positions, and manage active registrations."
          action={
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
            >
              Explore events
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />

        {/* Status Banners */}
        {params.cancelled === "1" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-600/25 bg-emerald-50 px-5 py-4 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            Your registration has been cancelled successfully.
          </div>
        )}

        {params.waitlisted === "1" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-accent/35 bg-accent/10 px-5 py-4 text-sm text-accent"
          >
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            You have successfully joined the waitlist.
          </div>
        )}

        {params.waitlistCancelled === "1" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-line-strong bg-surface-elevated px-5 py-4 text-sm text-ink"
          >
            You have successfully withdrawn from the waitlist.
          </div>
        )}

        {messages[errorCode] && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            {messages[errorCode]}
          </div>
        )}

        {waitlistMessages[waitlistErrorCode] && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            {waitlistMessages[waitlistErrorCode]}
          </div>
        )}

        {/* Join Existing Team via Invite Code */}
        <JoinTeamByCode />

        {/* WAITLISTS */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-warning" />
            <h2 className="font-display text-2xl font-bold text-ink">
              My waitlists
            </h2>
          </div>

          {waitlistError || queueError ? (
            <div
              role="alert"
              className="rounded-2xl border border-danger/35 bg-danger/10 p-5 text-sm text-danger"
            >
              Waitlist entries couldn&apos;t be loaded. Please refresh to try again.
            </div>
          ) : !waitlistEntries?.length ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface/50 p-8 text-center">
              <h3 className="font-display text-lg font-bold text-ink">
                No active waitlists
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                When an event is at capacity, you can join its waitlist from the registration page.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {waitlistEntries.map((entry) => {
                const event = normalizeRelation(
                  entry.events as unknown as
                    | { title: string; starts_at: string; venue: string }
                    | { title: string; starts_at: string; venue: string }[]
                    | null
                );

                const members = Array.isArray(entry.members)
                  ? (entry.members as Array<{
                      name?: string;
                      email?: string;
                    }>)
                  : [];

                const waiting = entry.status === "waiting";
                const earlierEntries = waitingQueue.filter(
                  (queued) =>
                    queued.event_id === entry.event_id &&
                    (queued.created_at < entry.created_at ||
                      (queued.created_at === entry.created_at &&
                        queued.id < entry.id))
                );

                const position = waiting ? earlierEntries.length + 1 : null;

                return (
                  <article
                    key={entry.id}
                    className="rounded-2xl border border-line bg-surface p-6 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                          {entry.team_name}
                        </span>
                        <h3 className="mt-1 font-display text-xl font-bold text-ink">
                          {event?.title ?? "Event waitlist"}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          waiting
                            ? "border-warning/35 bg-warning/10 text-warning"
                            : entry.status === "promoted"
                              ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                              : "border-line-strong bg-surface-elevated text-muted"
                        }`}
                      >
                        {entry.status === "waiting"
                          ? "Waiting"
                          : entry.status === "promoted"
                            ? "Promoted"
                            : "Withdrawn"}
                      </span>
                    </div>

                    {event && (
                      <div className="space-y-1.5 text-xs text-muted">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-accent/80" />
                          <span>{eventDate(event.starts_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-accent/80" />
                          <span>{event.venue}</span>
                        </div>
                      </div>
                    )}

                    {waiting && (
                      <div
                        role="status"
                        className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs text-warning"
                      >
                        <strong className="block text-sm">
                          Queue position: #{position}
                        </strong>
                        <p className="mt-1 text-warning/85">
                          {earlierEntries.length === 0
                            ? "You are currently first in this event's waitlist."
                            : `${earlierEntries.length} waitlist ${earlierEntries.length === 1 ? "entry is" : "entries are"} ahead of you.`}
                        </p>
                      </div>
                    )}

                    {entry.status === "promoted" && (
                      <div
                        role="status"
                        className="rounded-xl border border-emerald-600/25 bg-emerald-50 p-4 text-xs text-emerald-800"
                      >
                        Your waitlist entry has been promoted. Check your registration passes below.
                      </div>
                    )}

                    {members.length > 0 && (
                      <div className="rounded-xl border border-line bg-bg/50 p-3.5">
                        <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                          <Users className="h-3 w-3" /> Attendees
                        </p>
                        <ul className="space-y-1 text-xs text-ink/90">
                          {members.map((member, index) => (
                            <li key={`${entry.id}-${index}`}>
                              {member.name ?? "Attendee"}
                              {member.email ? (
                                <span className="text-muted"> · {member.email}</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="text-[11px] text-muted">
                        Joined {new Date(entry.created_at).toLocaleString("en-IN")}
                      </span>
                      {waiting && (
                        <form action={withdrawFromWaitlist.bind(null, entry.id)}>
                          <button
                            type="submit"
                            className="rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-danger/50 hover:text-danger"
                          >
                            Withdraw
                          </button>
                        </form>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* REGISTRATIONS */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5 text-accent" />
            <h2 className="font-display text-2xl font-bold text-ink">
              Event passes
            </h2>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-2xl border border-danger/35 bg-danger/10 p-5 text-sm text-danger"
            >
              Registrations couldn&apos;t load. Refresh to try again.
            </div>
          ) : !data?.length ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                <Ticket className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-ink">
                No registrations yet
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                Explore events and register your team to unlock QR entry passes.
              </p>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
              >
                Explore events
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {[...data]
                .sort(
                  (a, b) =>
                    Number(b.id === selected) - Number(a.id === selected)
                )
                .map((registration) => {
                  const event = normalizeRelation(
                    registration.events as unknown as
                      | { title: string; starts_at: string; venue: string }
                      | { title: string; starts_at: string; venue: string }[]
                      | null
                  );

                  const members = registration.team_members ?? [];
                  const active = registration.status === "active";
                  const pending = registration.status === "pending";
                  const rejected = registration.status === "rejected";
                  const checkedIn = members.some((member) =>
                    Boolean(member.checked_in_at)
                  );
                  const isHighlighted = registration.id === selected;

                  return (
                    <section
                      key={registration.id}
                      className={`rounded-3xl border bg-surface p-6 sm:p-8 space-y-6 ${
                        isHighlighted
                          ? "border-accent/55 shadow-[0_0_40px_-15px_rgba(10,10,10,0.08)]"
                          : "border-line"
                      }`}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                            {registration.team_name}
                          </span>
                          <h3 className="mt-1 font-display text-2xl font-bold text-ink">
                            {event?.title ?? "Event registration"}
                          </h3>
                          {event && (
                            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5 text-accent/80" />
                                {eventDate(event.starts_at)}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-accent/80" />
                                {event.venue}
                              </span>
                            </div>
                          )}
                        </div>

                        <span
                          className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${
                            active
                              ? "border-accent/35 bg-accent/10 text-accent"
                              : pending
                                ? "border-warning/35 bg-warning/10 text-warning"
                                : rejected
                                  ? "border-danger/35 bg-danger/10 text-danger"
                                  : "border-line-strong bg-surface-elevated text-muted"
                          }`}
                        >
                          {active
                            ? "Approved & Active"
                            : pending
                              ? "Pending Approval"
                              : rejected
                                ? "Not Approved"
                                : "Cancelled"}
                        </span>
                      </div>

                      {pending && (
                        <div
                          role="status"
                          className="rounded-2xl border border-warning/35 bg-warning/10 px-5 py-4 text-xs text-warning"
                        >
                          <strong className="block text-sm">
                            Waiting for organizer/admin approval
                          </strong>
                          <p className="mt-1 opacity-90">
                            Your QR entry pass will unlock automatically once your registration is approved.
                          </p>
                        </div>
                      )}

                      {(active || pending) && (
                        <TeamInviteCard
                          registrationId={registration.id}
                          initialCode={extraMap.get(registration.id)?.invite_code}
                        />
                      )}

                      {extraMap.get(registration.id)?.shortlist_status === "shortlisted" && (
                        <span className="inline-flex w-fit rounded-full border border-accent/35 bg-accent/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                          Shortlisted for Next Round
                        </span>
                      )}

                      {extraMap.get(registration.id)?.shortlist_status === "finalist" && (
                        <span className="inline-flex w-fit rounded-full border border-emerald-600/35 bg-emerald-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                          Grand Finalist
                        </span>
                      )}

                      {active && meetingMap.get(registration.event_id) && (
                        <a
                          href={meetingMap.get(registration.event_id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-fit items-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
                        >
                          Join Online Meeting
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}

                      {active && (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {members.map((member) => (
                            <Pass
                              key={member.id}
                              token={member.pass_token}
                              name={member.name}
                              checkedIn={Boolean(member.checked_in_at)}
                            />
                          ))}
                        </div>
                      )}

                      {(active || pending) && !checkedIn && (
                        <div className="border-t border-line pt-4">
                          <form
                            action={cancelRegistration.bind(
                              null,
                              registration.id
                            )}
                          >
                            <button
                              type="submit"
                              className="rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-muted transition-colors hover:border-danger/50 hover:text-danger"
                            >
                              {pending ? "Withdraw request" : "Cancel registration"}
                            </button>
                          </form>
                        </div>
                      )}

                      {active && checkedIn && (
                        <p className="border-t border-line pt-4 text-xs text-muted">
                          This registration cannot be cancelled because an attendee has already checked in.
                        </p>
                      )}
                    </section>
                  );
                })}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

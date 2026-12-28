import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Copy,
  Download,
  Layers,
  Megaphone,
  Plus,
  Users,
} from "lucide-react";
import { AnnouncementForm } from "@/app/organizer/AnnouncementForm";
import { RoundsManager } from "@/app/organizer/RoundsManager";
import { cloneEvent } from "@/app/organizer/actions";
import { EventShell } from "@/app/components/EventShell";
import {
  eventDate,
  eventFields,
  requireStaff,
  uuid,
} from "@/lib/events";
import { EventForm } from "@/app/organizer/EventForm";
import { CertificateControls } from "@/app/organizer/CertificateControls";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

export default function OrganizerPage({
  searchParams,
}: PageProps<"/organizer">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
        </EventShell>
      }
    >
      <Organizer searchParams={searchParams} />
    </Suspense>
  );
}

async function Organizer({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase, role, user } = await requireStaff(true);
  const { event: id, page } = await searchParams;

  const pageNumber =
    typeof page === "string" && /^\d{1,6}$/.test(page)
      ? Math.max(1, Number(page))
      : 1;

  const eventsQuery = supabase.from("events").select(eventFields);

  if (role === "organizer") {
    eventsQuery.eq("created_by", user.id);
  }

  const [events, attendance, roundsResult] = await Promise.all([
    eventsQuery.order("starts_at", { ascending: false }),

    typeof id === "string" && uuid.test(id)
      ? supabase
          .from("team_members")
          .select("id,name,email,checked_in_at,registrations(team_name)", {
            count: "exact",
          })
          .eq("event_id", id)
          .order("name")
          .order("id")
          .range((pageNumber - 1) * 50, pageNumber * 50 - 1)
      : null,

    typeof id === "string" && uuid.test(id)
      ? supabase
          .from("event_rounds")
          .select("id,round_number,title,description,deadline,status")
          .eq("event_id", id)
          .order("round_number", { ascending: true })
      : null,
  ]);

  const selected = events.data?.find((event) => event.id === id);

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Organizer Studio"
          title="Manage"
          accent="events"
          description="Create and publish events, monitor registrations, verify attendance, and issue certificates."
          action={
            <div className="flex flex-wrap gap-2">
              <Link
                href="/organizer/judging"
                className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
              >
                <Award className="h-4 w-4" />
                Judging
              </Link>
              <Link
                href="/check-in/live"
                className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
              >
                Live Check-in
              </Link>
              <Link
                href="/organizer"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-bg hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                New event
              </Link>
            </div>
          }
        />

        {/* Event Schedule Selector */}
        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-7 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
            <Calendar className="h-5 w-5 text-accent" />
            Your event schedule
          </h2>

          {events.error ? (
            <p role="alert" className="text-sm text-danger">
              Events couldn&apos;t load.
            </p>
          ) : !events.data?.length ? (
            <p className="text-sm text-muted">
              No events yet. Use the form below to create your first event.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {events.data.map((event) => {
                const isSelected = selected?.id === event.id;
                return (
                  <Link
                    key={event.id}
                    href={`/organizer?event=${event.id}`}
                    aria-current={isSelected ? "page" : undefined}
                    className={`rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? "border-accent bg-accent/10"
                        : "border-line bg-bg/50 hover:border-line-strong hover:bg-surface-elevated"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                          event.published
                            ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                            : "border-line-strong bg-surface text-muted"
                        }`}
                      >
                        {event.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <strong className="mt-2.5 block truncate font-display text-base font-bold text-ink">
                      {event.title}
                    </strong>
                    <span className="mt-1 block text-xs text-muted">
                      {eventDate(event.starts_at)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Event Form */}
        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-ink">
              {selected ? "Edit event" : "Create an event"}
            </h2>
            {selected && (
              <form action={cloneEvent.bind(null, selected.id)}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Duplicate Event
                </button>
              </form>
            )}
          </div>
          <EventForm
            key={selected ? JSON.stringify(selected) : "new"}
            event={selected}
          />
        </section>

        {/* Multi-Round Timeline */}
        {selected && (
          <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
              <Layers className="h-5 w-5 text-accent" />
              Event Rounds &amp; Timeline
            </h2>
            <RoundsManager
              eventId={selected.id}
              rounds={roundsResult?.data ?? []}
            />
          </section>
        )}

        {/* Certificates */}
        {selected && (
          <section className="rounded-3xl border border-accent/30 bg-surface p-6 sm:p-8 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
              <Award className="h-5 w-5 text-accent" />
              Certificates &amp; Achievements
            </h2>
            <p className="text-sm text-muted">
              Issue certificates to participants after the event has ended and their attendance is verified.
            </p>
            <CertificateControls eventId={selected.id} />
          </section>
        )}

        {/* Announcements */}
        {selected && (
          <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
              <Megaphone className="h-5 w-5 text-accent" />
              Event Announcements
            </h2>
            <AnnouncementForm eventId={selected.id} />
          </section>
        )}

        {/* Attendance */}
        {selected && attendance && (
          <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
                <Users className="h-5 w-5 text-accent" />
                Attendance
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {!!attendance.data?.length && (
                  <a
                    href={`data:text/csv;charset=utf-8,${encodeURIComponent(
                      [
                        "Attendee,Email,Team,Checked In At",
                        ...attendance.data.map((m) => {
                          const reg = m.registrations as unknown as {
                            team_name: string;
                          } | null;
                          return [
                            `"${(m.name ?? "").replaceAll('"', '""')}"`,
                            `"${(m.email ?? "").replaceAll('"', '""')}"`,
                            `"${(reg?.team_name ?? "").replaceAll('"', '""')}"`,
                            `"${m.checked_in_at ? eventDate(m.checked_in_at) : "Pending"}"`,
                          ].join(",");
                        }),
                      ].join("\r\n")
                    )}`}
                    download={`${selected.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendance.csv`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-bg px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </a>
                )}
                <span className="rounded-full border border-line-strong bg-bg px-3 py-1 font-mono text-xs text-muted">
                  {attendance.count ?? 0} registered
                </span>
              </div>
            </div>

            {attendance.error ? (
              <p role="alert" className="text-sm text-danger">
                Attendance couldn&apos;t load.
              </p>
            ) : !attendance.data.length ? (
              <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
                No attendees registered for this event yet.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-line">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="border-b border-line bg-bg/70 font-mono text-[11px] uppercase tracking-wider text-muted">
                      <tr>
                        <th className="px-5 py-3.5">Attendee</th>
                        <th className="px-5 py-3.5">Team</th>
                        <th className="px-5 py-3.5">Check-in time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {attendance.data.map((member) => {
                        const registration = member.registrations as unknown as {
                          team_name: string;
                        } | null;

                        return (
                          <tr
                            key={member.id}
                            className="transition-colors hover:bg-surface-elevated/60"
                          >
                            <td className="px-5 py-4">
                              <div className="font-medium text-ink">
                                {member.name}
                              </div>
                              <div className="text-xs text-muted">
                                {member.email}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-muted">
                              {registration?.team_name}
                            </td>
                            <td className="px-5 py-4">
                              {member.checked_in_at ? (
                                <span className="inline-flex rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                  {eventDate(member.checked_in_at)}
                                </span>
                              ) : (
                                <span className="text-xs text-muted">
                                  Pending
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between pt-2">
                  {pageNumber > 1 ? (
                    <Link
                      href={`/organizer?event=${selected.id}&page=${pageNumber - 1}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Previous
                    </Link>
                  ) : (
                    <span />
                  )}

                  {pageNumber * 50 < (attendance.count ?? 0) && (
                    <Link
                      href={`/organizer?event=${selected.id}&page=${pageNumber + 1}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </EventShell>
  );
}

import { Clock, CheckCircle2, XCircle, ListChecks } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { normalizeRelation, requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";

export default async function AdminWaitlistPage() {
  const { user } = await requireStaff();
  const admin = createAdminClient();

  const { data: staff } = await admin
    .from("eventhub_staff")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (staff?.role !== "admin") {
    return (
      <EventShell signedIn>
        <section className="rounded-3xl border border-danger/35 bg-danger/10 p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-danger">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-danger/85">
            Only administrators can view the waitlist.
          </p>
        </section>
      </EventShell>
    );
  }

  const { data: entries, error } = await admin
    .from("event_waitlist")
    .select(
      "id,event_id,user_id,team_name,is_team,members,status,created_at,processed_at,events(title)"
    )
    .order("created_at", { ascending: true });

  const waiting = entries?.filter((entry) => entry.status === "waiting") ?? [];
  const promoted = entries?.filter((entry) => entry.status === "promoted") ?? [];
  const cancelled = entries?.filter((entry) => entry.status === "cancelled") ?? [];

  return (
    <EventShell staff="admin">
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Waitlist"
          accent="management"
          description="Monitor waiting entries and automatically promoted registrations across all events."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<Clock className="h-5 w-5" />}
            label="Waiting"
            value={waiting.length}
            caption="In queue"
            tone="amber"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Promoted"
            value={promoted.length}
            caption="Registered"
            tone="emerald"
          />
          <StatCard
            icon={<XCircle className="h-5 w-5" />}
            label="Cancelled"
            value={cancelled.length}
            caption="Withdrawn"
            tone="accent"
          />
          <StatCard
            icon={<ListChecks className="h-5 w-5" />}
            label="Total entries"
            value={entries?.length ?? 0}
            caption="All time"
            tone="accent"
          />
        </div>

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            Waitlist entries
          </h2>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm text-danger"
            >
              Waitlist entries couldn&apos;t be loaded.
            </p>
          ) : !entries?.length ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              No waitlist entries yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-line bg-bg/70 font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Team</th>
                    <th className="px-5 py-3.5">Attendees</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {entries.map((entry) => {
                    const event = normalizeRelation(
                      entry.events as unknown as
                        | { title: string }
                        | { title: string }[]
                        | null
                    );

                    const members = Array.isArray(entry.members)
                      ? (entry.members as Array<{
                          name?: string;
                          email?: string;
                        }>)
                      : [];

                    return (
                      <tr
                        key={entry.id}
                        className="transition-colors hover:bg-surface-elevated/60"
                      >
                        <td className="px-5 py-4 font-medium text-ink">
                          {event?.title ?? "Event"}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {entry.team_name}
                        </td>
                        <td className="px-5 py-4 text-xs text-muted">
                          {members.map((member, index) => (
                            <div key={`${entry.id}-${index}`}>
                              <span className="text-ink/90">
                                {member.name ?? "Attendee"}
                              </span>
                              {member.email ? ` (${member.email})` : ""}
                            </div>
                          ))}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                              entry.status === "waiting"
                                ? "border-warning/35 bg-warning/10 text-warning"
                                : entry.status === "promoted"
                                  ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                                  : "border-line-strong bg-bg text-muted"
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-muted">
                          {new Date(entry.created_at).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

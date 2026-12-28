import Link from "next/link";
import { Activity, ArrowLeft, CheckCircle2, Clock, Users } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";
import { requireStaff } from "@/lib/events";
import { AutoRefresh } from "./AutoRefresh";

export const dynamic = "force-dynamic";

export default async function LiveCheckInPage() {
  const { supabase, role, user } = await requireStaff();

  const eventsQuery = supabase
    .from("events")
    .select("id,title,capacity,starts_at")
    .eq("published", true);

  if (role === "organizer") {
    eventsQuery.eq("created_by", user.id);
  } else if (role === "volunteer") {
    const { data: assignments, error: assignErr } = await supabase
      .from("event_volunteers")
      .select("event_id")
      .eq("user_id", user.id);
    if (!assignErr) {
      const assignedIds = (assignments ?? []).map((a) => a.event_id);
      if (assignedIds.length === 0) {
        eventsQuery.in("id", ["00000000-0000-0000-0000-000000000000"]);
      } else {
        eventsQuery.in("id", assignedIds);
      }
    }
  }

  const { data: events } = await eventsQuery.order("starts_at", {
    ascending: false,
  });

  const visibleEventIds = (events ?? []).map((e) => e.id);
  const { data: members } =
    visibleEventIds.length > 0
      ? await supabase
          .from("team_members")
          .select("event_id,checked_in_at,status")
          .eq("status", "active")
          .in("event_id", visibleEventIds)
      : { data: [] };

  const rows = (events ?? []).map((event) => {
    const eventMembers = (members ?? []).filter((m) => m.event_id === event.id);
    const checkedIn = eventMembers.filter((m) =>
      Boolean(m.checked_in_at)
    ).length;
    const total = eventMembers.length;
    const rate = total > 0 ? Math.round((checkedIn / total) * 100) : 0;
    return {
      ...event,
      total,
      checkedIn,
      remaining: Math.max(0, total - checkedIn),
      rate,
    };
  });

  const grandTotal = rows.reduce((s, r) => s + r.total, 0);
  const grandCheckedIn = rows.reduce((s, r) => s + r.checkedIn, 0);
  const grandRate =
    grandTotal > 0 ? Math.round((grandCheckedIn / grandTotal) * 100) : 0;

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Real-time Operations"
          title="Live Check-in"
          accent="analytics"
          description="Monitor live venue arrivals, check-in rates, and remaining attendees across events."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <AutoRefresh />
              <Link
                href="/check-in"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
              >
                <ArrowLeft className="h-4 w-4" />
                Open Scanner
              </Link>
            </div>
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<Users className="h-5 w-5" />}
            label="Total Registered"
            value={grandTotal}
            caption="Attendees"
            tone="accent"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Checked In"
            value={grandCheckedIn}
            caption="Verified"
            tone="emerald"
          />
          <StatCard
            icon={<Clock className="h-5 w-5" />}
            label="Remaining"
            value={Math.max(0, grandTotal - grandCheckedIn)}
            caption="Pending"
            tone="amber"
          />
          <StatCard
            icon={<Activity className="h-5 w-5" />}
            label="Arrival Rate"
            value={`${grandRate}%`}
            caption="Live ratio"
            tone="accent"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((event) => (
            <article
              key={event.id}
              className="rounded-3xl border border-line bg-surface p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-ink">
                  {event.title}
                </h2>
                <span className="rounded-full border border-accent/35 bg-accent/10 px-3 py-1 font-mono text-xs font-bold text-accent">
                  {event.rate}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-bg">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-500"
                  style={{ width: `${event.rate}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-xl border border-line bg-bg/50 p-3">
                  <span className="text-muted">Checked in</span>
                  <strong className="mt-1 block font-mono text-lg text-emerald-700">
                    {event.checkedIn}
                  </strong>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-3">
                  <span className="text-muted">Remaining</span>
                  <strong className="mt-1 block font-mono text-lg text-warning">
                    {event.remaining}
                  </strong>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-3">
                  <span className="text-muted">Capacity</span>
                  <strong className="mt-1 block font-mono text-lg text-ink">
                    {event.capacity}
                  </strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </EventShell>
  );
}

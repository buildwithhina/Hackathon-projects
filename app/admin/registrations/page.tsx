import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Percent,
  Ticket,
  Users,
  XCircle,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";
import { AdminRegistrationList } from "./AdminRegistrationList";

export const dynamic = "force-dynamic";

type Member = {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  is_leader: boolean;
  status: string;
  manual_absence: boolean;
  checked_in_at: string | null;
  created_at: string;
};

type Registration = {
  id: string;
  event_id: string;
  user_id: string | null;
  team_name: string;
  is_team: boolean;
  leader_name: string | null;
  leader_email: string | null;
  leader_phone: string | null;
  status: string;
  cancelled_at: string | null;
  created_at: string;
  events: {
    title: string;
    capacity: number;
    starts_at: string;
  } | null;
  team_members: Member[];
};

export default async function AdminRegistrationsPage() {
  const { role } = await requireStaff();

  if (role !== "admin") redirect("/organizer");

  const admin = createAdminClient();

  const registrations: Registration[] = [];
  const pageSize = 500;
  let offset = 0;

  while (true) {
    const { data, error } = await admin
      .from("registrations")
      .select(`
        id,
        event_id,
        user_id,
        team_name,
        is_team,
        leader_name,
        leader_email,
        leader_phone,
        status,
        cancelled_at,
        created_at,
        events (
          title,
          capacity,
          starts_at
        ),
        team_members (
          id,
          name,
          email,
          department,
          year,
          is_leader,
          status,
          manual_absence,
          checked_in_at,
          created_at
        )
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error("ADMIN REGISTRATIONS ERROR:", error);
      throw new Error("Unable to load registration records.");
    }

    const batch = (data ?? []) as unknown as Registration[];
    registrations.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  const { data: eventData, error: eventError } = await admin
    .from("events")
    .select("id,title,capacity,starts_at")
    .order("starts_at", { ascending: false });

  if (eventError) {
    console.error("ADMIN REGISTRATION EVENTS ERROR:", eventError);
  }

  const events = eventData ?? [];

  const activeRegistrations = registrations.filter(
    (item) => item.status === "active" && !item.cancelled_at
  );
  const cancelledRegistrations = registrations.filter(
    (item) => item.status !== "active" || item.cancelled_at
  );
  const activeMembers = registrations
    .filter((item) => item.status === "active" && !item.cancelled_at)
    .flatMap((item) => item.team_members ?? [])
    .filter((member) => member.status === "active");
  const checkedInMembers = activeMembers.filter((member) =>
    Boolean(member.checked_in_at)
  );
  const attendanceRate = activeMembers.length
    ? Math.round((checkedInMembers.length / activeMembers.length) * 100)
    : 0;

  const analytics = events.map((event) => {
    const eventRegistrations = registrations.filter(
      (item) =>
        item.event_id === event.id &&
        item.status === "active" &&
        !item.cancelled_at
    );
    const participants = eventRegistrations
      .flatMap((item) => item.team_members ?? [])
      .filter((member) => member.status === "active");
    const checkedIn = participants.filter((member) =>
      Boolean(member.checked_in_at)
    ).length;

    return {
      id: event.id,
      title: event.title,
      capacity: event.capacity,
      registrations: eventRegistrations.length,
      participants: participants.length,
      checkedIn,
    };
  });

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Registration"
          accent="management"
          description="Monitor student registrations, team details, and verified event attendance from one place."
          action={
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
            >
              <ArrowLeft className="h-4 w-4" />
              Admin Dashboard
            </Link>
          }
        />

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={<Ticket className="h-5 w-5" />}
            label="Total Registrations"
            value={registrations.length}
            caption="All records"
            tone="accent"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Active Registrations"
            value={activeRegistrations.length}
            caption="Teams"
            tone="emerald"
          />
          <StatCard
            icon={<XCircle className="h-5 w-5" />}
            label="Cancelled"
            value={cancelledRegistrations.length}
            caption="Inactive"
            tone="amber"
          />
          <StatCard
            icon={<Users className="h-5 w-5" />}
            label="Active Participants"
            value={activeMembers.length}
            caption="Attendees"
            tone="accent"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Checked-in"
            value={checkedInMembers.length}
            caption="Verified"
            tone="emerald"
          />
          <StatCard
            icon={<Percent className="h-5 w-5" />}
            label="Attendance Rate"
            value={`${attendanceRate}%`}
            caption="Check-in ratio"
            tone="amber"
          />
        </section>

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              All Registrations
            </h2>
            <p className="mt-1 text-sm text-muted">
              Search students, teams, and events. Filter by status and attendance.
            </p>
          </div>
          <AdminRegistrationList registrations={registrations} />
        </section>

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Event-wise Capacity Analytics
            </h2>
            <p className="mt-1 text-sm text-muted">
              Compare active registrations, participants, and attendance against capacity.
            </p>
          </div>

          {analytics.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              Create an event to view its registration analytics.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {analytics.map((event) => {
                const percentage =
                  event.capacity > 0
                    ? Math.min(
                        100,
                        Math.round((event.participants / event.capacity) * 100)
                      )
                    : 0;

                return (
                  <article
                    key={event.id}
                    className="rounded-2xl border border-line bg-bg/50 p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <strong className="font-display text-lg font-bold text-ink">
                        {event.title}
                      </strong>
                      <span className="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                        {percentage}% full
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-muted">Teams</span>
                        <strong className="mt-0.5 block text-ink">
                          {event.registrations}
                        </strong>
                      </div>
                      <div>
                        <span className="text-muted">Participants</span>
                        <strong className="mt-0.5 block text-ink">
                          {event.participants}/{event.capacity}
                        </strong>
                      </div>
                      <div>
                        <span className="text-muted">Checked-in</span>
                        <strong className="mt-0.5 block text-emerald-700">
                          {event.checkedIn}
                        </strong>
                      </div>
                      <div>
                        <span className="text-muted">Seats left</span>
                        <strong className="mt-0.5 block text-accent">
                          {Math.max(0, event.capacity - event.participants)}
                        </strong>
                      </div>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

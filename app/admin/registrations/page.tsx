
import Link from "next/link";
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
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

  const allMembers = registrations.flatMap(
    (item) => item.team_members ?? []
  );

  const activeMembers = registrations
    .filter((item) => item.status === "active" && !item.cancelled_at)
    .flatMap((item) => item.team_members ?? [])
    .filter((member) => member.status === "active");

  const checkedInMembers = activeMembers.filter(
    (member) => Boolean(member.checked_in_at)
  );

  const analytics = events.map((event) => {
    const eventRegistrations = registrations.filter(
      (item) =>
        item.event_id === event.id &&
        item.status === "active" &&
        !item.cancelled_at
    );

    const participants = eventRegistrations.flatMap(
      (item) => item.team_members ?? []
    ).filter((member) => member.status === "active");

    const checkedIn = participants.filter(
      (member) => Boolean(member.checked_in_at)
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
      <section className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">
            EVENTHUB / ADMINISTRATION
          </p>
          <h1>Registration Management</h1>
          <p>
            Monitor student registrations, team details and
            verified event attendance from one place.
          </p>
        </div>

        <Link href="/admin" className="eh-button secondary">
          ← Admin Dashboard
        </Link>
      </section>

      <section className="admin-stats-grid">
        <div className="eh-panel admin-stat-card">
          <p>Total Registrations</p>
          <h2>{registrations.length}</h2>
          <small>All registration records</small>
        </div>

        <div className="eh-panel admin-stat-card">
          <p>Active Registrations</p>
          <h2>{activeRegistrations.length}</h2>
          <small>Currently registered teams</small>
        </div>

        <div className="eh-panel admin-stat-card">
          <p>Cancelled Registrations</p>
          <h2>{cancelledRegistrations.length}</h2>
          <small>Cancelled or inactive records</small>
        </div>

        <div className="eh-panel admin-stat-card">
          <p>Active Participants</p>
          <h2>{activeMembers.length}</h2>
          <small>Individual attendee records</small>
        </div>

        <div className="eh-panel admin-stat-card">
          <p>Checked-in Participants</p>
          <h2>{checkedInMembers.length}</h2>
          <small>Verified attendance timestamps</small>
        </div>

        <div className="eh-panel admin-stat-card">
          <p>Attendance Rate</p>
          <h2>
            {activeMembers.length
              ? Math.round(
                  (checkedInMembers.length / activeMembers.length) * 100
                )
              : 0}%
          </h2>
          <small>Against active participants</small>
        </div>
      </section>

      <section className="eh-panel admin-events-panel">
        <div className="admin-section-heading">
          <div>
            <h2>All Registrations</h2>
            <p>
              Search students, teams and events. Filter by
              registration status and attendance.
            </p>
          </div>
        </div>

        <AdminRegistrationList registrations={registrations} />
      </section>

      <section className="eh-panel admin-events-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Event-wise Registration Analytics</h2>
            <p>
              Compare active registrations, participants and
              attendance against event capacity.
            </p>
          </div>
        </div>

        {analytics.length === 0 ? (
          <div className="admin-empty-state">
            <h3>No events available</h3>
            <p>Create an event to view its registration analytics.</p>
          </div>
        ) : (
          <div className="admin-registration-analytics">
            {analytics.map((event) => {
              const percentage = event.capacity > 0
                ? Math.min(
                    100,
                    Math.round(
                      (event.participants / event.capacity) * 100
                    )
                  )
                : 0;

              return (
                <article key={event.id}>
                  <div className="admin-registration-analytics-top">
                    <strong>{event.title}</strong>
                    <span>{percentage}% capacity used</span>
                  </div>

                  <div className="admin-event-details">
                    <div>
                      <span>Registrations</span>
                      <strong>{event.registrations}</strong>
                    </div>
                    <div>
                      <span>Participants</span>
                      <strong>{event.participants} / {event.capacity}</strong>
                    </div>
                    <div>
                      <span>Checked-in</span>
                      <strong>{event.checkedIn}</strong>
                    </div>
                    <div>
                      <span>Available seats</span>
                      <strong>
                        {Math.max(0, event.capacity - event.participants)}
                      </strong>
                    </div>
                  </div>

                  <div className="admin-capacity-track">
                    <div
                      className="admin-capacity-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </EventShell>
  );
}

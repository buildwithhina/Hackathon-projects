
import Link from "next/link";
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

function getCurrentTimestamp() {
  return Date.now();
}
export const dynamic = "force-dynamic";

function StatCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="eh-panel admin-stat-card">
      <p>{title}</p>
      <h2>{value}</h2>
      <small>{description}</small>
    </div>
  );
}

function readableAction(action: string) {
  const labels: Record<string, string> = {
    event_created: "Event created",
    event_updated: "Event updated",
    event_published: "Event published",
    event_unpublished: "Event unpublished",
    event_deleted: "Event deleted",
    role_updated: "User role updated",
    user_role_updated: "User role updated",
    registration_created: "New registration received",
    registration_cancelled: "Registration cancelled",
    waitlist_joined: "Student joined waitlist",
    waitlist_promoted: "Waitlist entry promoted",
    waitlist_cancelled: "Waitlist entry cancelled",
  };

  return (
    labels[action] ??
    action
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export default async function AdminDashboard() {
  const { role } = await requireStaff();

  if (role !== "admin") redirect("/organizer");

  const admin = createAdminClient();

  const [
    eventResult,
    publishedResult,
    registrationsResult,
    attendanceResult,
    activeMembersResult,
    usersResult,
    activityResult,
    waitingResult,
    promotedResult,
    cancelledWaitlistResult,
  ] = await Promise.all([
    admin
      .from("events")
      .select("id,starts_at,ends_at,published"),

    admin
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("published", true),

    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),

    admin
      .from("team_members")
      .select("id", { count: "exact", head: true })
      .not("checked_in_at", "is", null)
      .eq("status", "active"),

    admin
      .from("team_members")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),

    admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    }),

    admin
      .from("audit_logs")
      .select("id,action,target_type,target_id,actor_email,created_at,details")
      .order("created_at", { ascending: false })
      .limit(10),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "waiting"),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "promoted"),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "cancelled"),
  ]);

  const events = eventResult.data ?? [];
  const now = getCurrentTimestamp();

  const upcomingEvents = events.filter(
    (event) =>
      event.published &&
      new Date(event.starts_at).getTime() > now
  ).length;

  const ongoingEvents = events.filter(
    (event) =>
      event.published &&
      new Date(event.starts_at).getTime() <= now &&
      new Date(event.ends_at).getTime() >= now
  ).length;

  const totalRegistrations = registrationsResult.count ?? 0;
  const checkedInMembers = attendanceResult.count ?? 0;
  const activeMembers = activeMembersResult.count ?? 0;

  const attendanceRate =
    activeMembers > 0
      ? Math.min(
          100,
          Math.round((checkedInMembers / activeMembers) * 100)
        )
      : 0;

  const waitingCount = waitingResult.count ?? 0;
  const promotedCount = promotedResult.count ?? 0;
  const cancelledWaitlistCount = cancelledWaitlistResult.count ?? 0;

  const stats = [
    {
      title: "Total Users",
      value: usersResult.error
        ? "—"
        : String(usersResult.data.users.length),
      description: "Registered platform accounts",
    },
    {
      title: "Total Events",
      value: eventResult.error ? "—" : String(events.length),
      description: "All created events",
    },
    {
      title: "Published Events",
      value: publishedResult.error
        ? "—"
        : String(publishedResult.count ?? 0),
      description: "Visible to students",
    },
    {
      title: "Upcoming Events",
      value: eventResult.error ? "—" : String(upcomingEvents),
      description: "Scheduled for the future",
    },
    {
      title: "Ongoing Events",
      value: eventResult.error ? "—" : String(ongoingEvents),
      description: "Currently in progress",
    },
    {
      title: "Registrations",
      value: registrationsResult.error
        ? "—"
        : String(totalRegistrations),
      description: "Active registrations",
    },
    {
      title: "Checked-in Members",
      value: attendanceResult.error
        ? "—"
        : String(checkedInMembers),
      description: `${attendanceRate}% attendance against active attendees`,
    },
    {
      title: "Waiting List",
      value: waitingResult.error ? "—" : String(waitingCount),
      description: "Students waiting for available seats",
    },
    {
      title: "Waitlist Promoted",
      value: promotedResult.error ? "—" : String(promotedCount),
      description: "Successfully promoted entries",
    },
    {
      title: "Waitlist Cancelled",
      value: cancelledWaitlistResult.error
        ? "—"
        : String(cancelledWaitlistCount),
      description: "Cancelled or withdrawn entries",
    },
  ];

  return (
    <EventShell staff={role}>
      <section className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">EVENTHUB / ADMINISTRATION</p>
          <h1>Admin Dashboard</h1>
          <p>
            Monitor your platform, manage events and track
            registrations, waitlists and attendance from one place.
          </p>
        </div>
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading">
          <div>
            <h2>Platform Overview</h2>
            <p>Your platform statistics at a glance.</p>
          </div>
        </div>

        <div className="admin-stats-grid">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      <section className="eh-panel admin-analytics-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Attendance Overview</h2>
            <p>
              Checked-in attendees compared with active attendees.
            </p>
          </div>

          <strong className="admin-attendance-percentage">
            {attendanceRate}%
          </strong>
        </div>

        <div
          className="admin-attendance-track"
          role="progressbar"
          aria-valuenow={attendanceRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Attendance rate"
        >
          <div
            className="admin-attendance-fill"
            style={{ width: `${attendanceRate}%` }}
          />
        </div>

        <div className="admin-attendance-legend">
          <span>
            <i className="admin-legend-dot checked" />
            Checked-in: {checkedInMembers}
          </span>
          <span>
            <i className="admin-legend-dot registered" />
            Active attendees: {activeMembers}
          </span>
        </div>
      </section>

      <section className="eh-panel admin-quick-actions">
        <div className="admin-section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Manage the major activities of your club.</p>
          </div>
        </div>

        <div className="admin-action-grid">
          <Link href="/admin/events" className="admin-action-card">
            <span>01</span>
            <strong>Manage Events</strong>
            <small>Create, edit, publish and monitor events</small>
            <b>Open Management →</b>
          </Link>

          <Link href="/admin/registrations" className="admin-action-card">
            <span>02</span>
            <strong>Registration Management</strong>
            <small>Monitor registrations, teams and attendance</small>
            <b>View Registrations →</b>
          </Link>

          <Link href="/admin/users" className="admin-action-card">
            <span>03</span>
            <strong>User Management</strong>
            <small>View users and manage platform roles</small>
            <b>Manage Users →</b>
          </Link>

          <Link href="/admin/waitlist" className="admin-action-card">
            <span>04</span>
            <strong>Waitlist Management</strong>
            <small>
              Monitor waiting entries and promoted registrations
            </small>
            <b>Manage Waitlist →</b>
          </Link>

          <Link href="/check-in" className="admin-action-card">
            <span>05</span>
            <strong>Venue Check-in</strong>
            <small>Verify attendee passes and attendance</small>
            <b>Open Check-in →</b>
          </Link>

          <Link href="/dashboard" className="admin-action-card">
            <span>06</span>
            <strong>Explore Events</strong>
            <small>View the student event experience</small>
            <b>View Events →</b>
          </Link>

          <Link href="/organizer" className="admin-action-card">
            <span>07</span>
            <strong>Create Event</strong>
            <small>Add a new event to EventHub</small>
            <b>Create Now →</b>
          </Link>
        </div>
      </section>

      <section className="eh-panel admin-activity-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Recent Activity</h2>
            <p>Latest recorded administrative actions.</p>
          </div>
        </div>

        {activityResult.error ? (
          <p className="admin-muted">
            Activity history is currently unavailable.
          </p>
        ) : !activityResult.data?.length ? (
          <p className="admin-muted">
            No recent activity has been recorded yet.
          </p>
        ) : (
          <div className="admin-activity-list">
            {activityResult.data.map((item) => {
              const details =
                item.details &&
                typeof item.details === "object" &&
                !Array.isArray(item.details)
                  ? (item.details as Record<string, unknown>)
                  : {};

              const eventTitle =
                typeof details.event_title === "string"
                  ? details.event_title
                  : null;

              return (
                <div className="admin-activity-item" key={item.id}>
                  <div className="admin-activity-dot" />

                  <div className="admin-activity-description">
                    <strong>{readableAction(item.action)}</strong>
                    <p>
                      {eventTitle ? `${eventTitle} · ` : ""}
                      {item.actor_email || "System"}
                    </p>
                  </div>

                  <time>
                    {new Date(item.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Kolkata",
                    })}
                  </time>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </EventShell>
  );
}

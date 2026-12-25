import Link from "next/link";
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminEventList } from "./AdminEventList";

export const dynamic = "force-dynamic";

type EventRow = {
  id: string;
  title: string;
  category: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  published: boolean;
  status: string | null;
  created_by: string | null;
};

export default async function AdminEventsPage() {
  const { role } = await requireStaff();

  if (role !== "admin") redirect("/organizer");

  const admin = createAdminClient();

  const [eventResult, registrationResult, memberResult, staffResult] =
    await Promise.all([
      admin
        .from("events")
        .select(
          "id,title,category,venue,starts_at,ends_at,registration_deadline,capacity,published,status,created_by"
        )
        .order("created_at", { ascending: false }),

      admin
        .from("registrations")
        .select("event_id,cancelled_at"),

      admin
        .from("team_members")
        .select("event_id,checked_in_at"),

      admin
        .from("eventhub_staff")
        .select("user_id,role"),
    ]);

  if (eventResult.error) {
    console.error("ADMIN EVENTS DATABASE ERROR:", eventResult.error);
    throw new Error(
      `Unable to load events: ${eventResult.error.message}`
    );
  }

  if (registrationResult.error || memberResult.error || staffResult.error) {
    console.error(
      "ADMIN EVENT METRICS ERROR:",
      registrationResult.error ||
        memberResult.error ||
        staffResult.error
    );
  }

  const events = (eventResult.data ?? []) as EventRow[];
  const registrations = registrationResult.data ?? [];
  const members = memberResult.data ?? [];
  const staff = staffResult.data ?? [];

  const userIds = [
    ...new Set(events.map((event) => event.created_by).filter(Boolean)),
  ] as string[];

  const userEmails = new Map<string, string>();

  if (userIds.length > 0) {
    const { data: users, error } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });

    if (!error) {
      for (const user of users.users) {
        if (userIds.includes(user.id)) {
          userEmails.set(
            user.id,
            user.email ?? "Email unavailable"
          );
        }
      }
    }
  }

  const staffRoles = new Map(
    staff.map((item) => [item.user_id, item.role])
  );

  const adminEvents = events.map((event) => ({
    ...event,

    registrationsCount: registrations.filter(
      (item) =>
        item.event_id === event.id &&
        item.cancelled_at === null
    ).length,

    checkedIn: members.filter(
      (item) =>
        item.event_id === event.id &&
        item.checked_in_at !== null
    ).length,

    organizer: event.created_by
      ? userEmails.get(event.created_by) ?? "Unknown organizer"
      : "Unassigned",

    organizerRole: event.created_by
      ? staffRoles.get(event.created_by) ?? "Student"
      : "—",
  }));

  const publishedCount = events.filter(
    (event) => event.published
  ).length;

  const draftCount = events.length - publishedCount;

  return (
    <EventShell staff={role}>
      <section className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">EVENTHUB / ADMINISTRATION</p>
          <h1>Event Management</h1>
          <p>
            View, monitor and manage every event on your platform.
          </p>
        </div>

        <Link href="/organizer" className="eh-button">
          + Create New Event
        </Link>
      </section>

      <section className="admin-event-summary">
        <div className="eh-panel">
          <span>Total Events</span>
          <h2>{events.length}</h2>
        </div>

        <div className="eh-panel">
          <span>Published</span>
          <h2>{publishedCount}</h2>
        </div>

        <div className="eh-panel">
          <span>Drafts</span>
          <h2>{draftCount}</h2>
        </div>
      </section>

      <section className="eh-panel admin-events-panel">
        <div className="admin-section-heading">
          <div>
            <h2>All Events</h2>
            <p>
              Search events, apply filters and monitor registrations,
              attendance and available seats.
            </p>
          </div>
        </div>

        <AdminEventList events={adminEvents} />
      </section>
    </EventShell>
  );
}
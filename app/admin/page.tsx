
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";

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
    <div className="eh-panel">
      <p>{title}</p>
      <h2 style={{ fontSize: "2rem", margin: "12px 0" }}>
        {value}
      </h2>
      <small>{description}</small>
    </div>
  );
}

export default async function AdminDashboard() {
  const { supabase, role } = await requireStaff();

  if (role !== "admin") {
    redirect("/organizer");
  }

  const [events, published, registrations, attendance] =
    await Promise.all([
      supabase
        .from("events")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("published", true),

      supabase
        .from("registrations")
        .select("id", { count: "exact", head: true }),

      supabase
        .from("team_members")
        .select("id", { count: "exact", head: true })
        .not("checked_in_at", "is", null),
    ]);

  return (
    <EventShell staff={role}>
      <section>
        <p>EVENTHUB / ADMINISTRATION</p>

        <h1>Admin Dashboard</h1>

        <p>
          Welcome to your club management dashboard.
          Monitor events, registrations and attendance
          from one place.
        </p>
      </section>

      <section style={{ marginTop: 32 }}>
        <h2>Platform Overview</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 16,
            marginTop: 20,
          }}
        >
          <StatCard
            title="Total Events"
            value={
              events.error
                ? "—"
                : String(events.count ?? 0)
            }
            description="All created events"
          />

          <StatCard
            title="Published Events"
            value={
              published.error
                ? "—"
                : String(published.count ?? 0)
            }
            description="Visible on the student dashboard"
          />

          <StatCard
            title="Registrations"
            value={
              registrations.error
                ? "—"
                : String(registrations.count ?? 0)
            }
            description="Total event registrations"
          />

          <StatCard
            title="Checked-in Members"
            value={
              attendance.error
                ? "—"
                : String(attendance.count ?? 0)
            }
            description="Members with verified attendance"
          />
        </div>
      </section>

      <section className="eh-panel" style={{ marginTop: 28 }}>
        <h2>Quick Actions</h2>

        <p>
          Manage the major activities of your club.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 18,
          }}
        >
          <a className="eh-button" href="/organizer">
            Manage Events →
          </a>

          <a className="eh-button secondary" href="/check-in">
            Venue Check-in →
          </a>

          <a
            className="eh-button secondary"
            href="/dashboard"
          >
            Explore Events →
          </a>
        </div>
      </section>
    </EventShell>
  );
}

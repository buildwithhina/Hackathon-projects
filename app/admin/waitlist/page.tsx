
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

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
        <section className="eh-panel">
          <h1>Access denied</h1>
          <p>Only administrators can view the waitlist.</p>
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
    <EventShell signedIn>
      <div className="eh-page-heading">
        <p className="eh-category">EVENTHUB / ADMINISTRATION</p>
        <h1>Waitlist Management</h1>
        <p>Monitor waiting entries and automatically promoted registrations.</p>
      </div>

      <div className="eh-stats-grid">
        <section className="eh-panel">
          <p>Waiting</p>
          <h2>{waiting.length}</h2>
        </section>
        <section className="eh-panel">
          <p>Promoted</p>
          <h2>{promoted.length}</h2>
        </section>
        <section className="eh-panel">
          <p>Cancelled</p>
          <h2>{cancelled.length}</h2>
        </section>
        <section className="eh-panel">
          <p>Total entries</p>
          <h2>{entries?.length ?? 0}</h2>
        </section>
      </div>

      <section className="eh-panel">
        <h2>Waitlist entries</h2>

        {error ? (
          <p className="eh-notice" role="alert">
            Waitlist entries couldn&apos;t be loaded.
          </p>
        ) : !entries?.length ? (
          <p>No waitlist entries yet.</p>
        ) : (
          <div className="eh-table-wrap">
            <table className="eh-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Team</th>
                  <th>Attendees</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const event = entry.events as unknown as {
                    title: string;
                  } | null;

                  const members = Array.isArray(entry.members)
                    ? (entry.members as Array<{
                        name?: string;
                        email?: string;
                      }>)
                    : [];

                  return (
                    <tr key={entry.id}>
                      <td>{event?.title ?? "Event"}</td>
                      <td>{entry.team_name}</td>
                      <td>
                        {members.map((member, index) => (
                          <div key={`${entry.id}-${index}`}>
                            {member.name ?? "Attendee"}
                            {member.email ? ` (${member.email})` : ""}
                          </div>
                        ))}
                      </td>
                      <td>{entry.status}</td>
                      <td>{new Date(entry.created_at).toLocaleString("en-IN")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </EventShell>
  );
}

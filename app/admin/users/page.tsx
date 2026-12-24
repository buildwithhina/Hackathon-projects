
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminUsersPage() {
  const { role } = await requireStaff();

  if (role !== "admin") {
    redirect("/dashboard");
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 100,
  });

  if (error) {
  console.error("User Management Error:", error.message);
  throw new Error(`Unable to load users: ${error.message}`);
}
  const users = data.users;

  return (
    <EventShell staff={role}>
      <section>
        <p>EVENTHUB / ADMINISTRATION</p>
        <h1>User Management</h1>
        <p>View and monitor registered EventHub users.</p>
      </section>

      <section className="eh-panel" style={{ marginTop: 28 }}>
        <h2>Registered Users</h2>
        <p>Total users fetched: {users.length}</p>

        <div style={{ overflowX: "auto", marginTop: 20 }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">Email</th>
                <th align="left">Name</th>
                <th align="left">Account Status</th>
                <th align="left">Joined</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td style={{ padding: "14px 8px" }}>
                    {user.email ?? "No email"}
                  </td>

                  <td style={{ padding: "14px 8px" }}>
                    {user.user_metadata?.full_name ??
                      user.user_metadata?.name ??
                      "Not provided"}
                  </td>

                  <td style={{ padding: "14px 8px" }}>
                    {user.email_confirmed_at
                      ? "Verified"
                      : "Unverified"}
                  </td>

                  <td style={{ padding: "14px 8px" }}>
                    {new Date(user.created_at).toLocaleDateString(
                      "en-IN"
                    )}
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 20 }}>
                    No registered users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div style={{ marginTop: 20 }}>
        <a className="eh-button secondary" href="/admin">
          ← Back to Admin Dashboard
        </a>
      </div>
    </EventShell>
  );
}

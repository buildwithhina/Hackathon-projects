
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateUserRole } from "./actions";

type UserRole = "student" | "organizer" | "volunteer" | "admin";

const roleLabels: Record<UserRole, string> = {
  student: "Student",
  organizer: "Organizer",
  volunteer: "Volunteer",
  admin: "Admin",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  const { role, user: loggedInUser } = await requireStaff();

  if (role !== "admin") {
    redirect("/dashboard");
  }

  const adminClient = createAdminClient();

  const [{ data, error }, { data: staffData, error: staffError }] =
    await Promise.all([
      adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 100,
      }),
      adminClient
        .from("eventhub_staff")
        .select("user_id, role"),
    ]);

  if (error) {
    console.error("User Management Error:", error.message);
    throw new Error("Unable to load registered users.");
  }

  if (staffError) {
    console.error("Staff Role Error:", staffError.message);
    throw new Error("Unable to load user roles.");
  }

  const params = await searchParams;

  const roleMap = new Map<string, UserRole>(
    (staffData ?? []).map((staff) => [
      staff.user_id,
      staff.role as UserRole,
    ])
  );

  const users = [...data.users].sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  );

  const roleCounts: Record<UserRole, number> = {
    student: 0,
    organizer: 0,
    volunteer: 0,
    admin: 0,
  };

  users.forEach((user) => {
    const userRole = roleMap.get(user.id) ?? "student";
    roleCounts[userRole]++;
  });

  const errorMessages: Record<string, string> = {
    invalid: "Invalid user or role selection.",
    "last-admin": "The last Admin cannot be demoted.",
    "self-role": "You cannot change your own role.",
    unauthorized: "You are not authorized to perform this action.",
    failed: "Role update failed. Please try again.",
  };

  return (
    <EventShell staff={role}>
      <section>
        <p>EVENTHUB / ADMINISTRATION</p>
        <h1>User Management</h1>
        <p>
          View registered accounts and manage platform access
          from one place.
        </p>
      </section>

      {params.updated === "1" && (
        <p className="eh-notice" role="status" style={{ marginTop: 20 }}>
          User role updated successfully.
        </p>
      )}

      {params.error && (
        <p className="eh-notice" role="alert" style={{ marginTop: 20 }}>
          {errorMessages[params.error] ?? "Something went wrong."}
        </p>
      )}

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 14,
          marginTop: 28,
        }}
      >
        {(Object.entries(roleCounts) as [UserRole, number][]).map(
          ([userRole, count]) => (
            <div className="eh-panel" key={userRole}>
              <p>{roleLabels[userRole]}s</p>
              <h2 style={{ fontSize: "2rem", margin: "10px 0" }}>
                {count}
              </h2>
              <small>Registered accounts</small>
            </div>
          )
        )}
      </section>

      <section className="eh-panel" style={{ marginTop: 28 }}>
        <h2>Registered Users</h2>
        <p>Total users fetched: {users.length}</p>

        <div style={{ overflowX: "auto", marginTop: 20 }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: 850,
            }}
          >
            <thead>
              <tr>
                <th align="left">Email</th>
                <th align="left">Name</th>
                <th align="left">Account Status</th>
                <th align="left">Current Role</th>
                <th align="left">Joined</th>
                <th align="left">Manage Role</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => {
                const currentRole =
                  roleMap.get(user.id) ?? "student";

                const isCurrentUser =
                  user.id === loggedInUser.id;

                return (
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
                      <strong>{roleLabels[currentRole]}</strong>
                    </td>

                    <td style={{ padding: "14px 8px" }}>
                      {new Date(user.created_at).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>

                    <td style={{ padding: "14px 8px" }}>
                      {isCurrentUser ? (
                        <small>Your account</small>
                      ) : (
                        <form
                          action={updateUserRole}
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <input
                            type="hidden"
                            name="userId"
                            value={user.id}
                          />

                          <select
                            name="role"
                            defaultValue={currentRole}
                            aria-label={`Role for ${user.email ?? "user"}`}
                          >
                            {Object.entries(roleLabels).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              )
                            )}
                          </select>

                          <button
                            className="eh-button"
                            type="submit"
                          >
                            Save
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}

              {users.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: 20 }}>
                    No registered users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p style={{ marginTop: 16 }}>
          You cannot change your own role. Student accounts do not
          require a staff-role entry.
        </p>
      </section>

      <div style={{ marginTop: 20 }}>
        <a className="eh-button secondary" href="/admin">
          ← Back to Admin Dashboard
        </a>
      </div>
    </EventShell>
  );
}

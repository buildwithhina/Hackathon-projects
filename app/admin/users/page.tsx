import Link from "next/link";
import { redirect } from "next/navigation";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { UserManagementTable } from "./UserManagementTable";

type UserRole = "student" | "organizer" | "volunteer" | "admin";

const roleLabels: Record<UserRole, string> = {
  student: "Student",
  organizer: "Organizer",
  volunteer: "Volunteer",
  admin: "Admin",
};

export const dynamic = "force-dynamic";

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

  const userItems = users.map((user) => ({
    id: user.id,
    email: user.email ?? "No email",
    name:
      user.user_metadata?.full_name ??
      user.user_metadata?.name ??
      "Not provided",
    role: roleMap.get(user.id) ?? ("student" as UserRole),
    verified: Boolean(user.email_confirmed_at),
    joined: user.created_at,
    isCurrentUser: user.id === loggedInUser.id,
  }));

  const errorMessages: Record<string, string> = {
    invalid: "Invalid user or role selection.",
    "last-admin": "The last Admin cannot be demoted.",
    "self-role": "You cannot change your own role.",
    unauthorized: "You are not authorized to perform this action.",
    failed: "Role update failed. Please try again.",
  };

  return (
    <EventShell staff={role}>
      <section className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">EVENTHUB / ADMINISTRATION</p>
          <h1>User Management</h1>
          <p>
            View registered accounts, monitor account status and
            manage platform access from one place.
          </p>
        </div>
      </section>

      {params.updated === "1" && (
        <p className="eh-notice admin-user-notice" role="status">
          User role updated successfully.
        </p>
      )}

      {params.error && (
        <p className="eh-notice admin-user-notice" role="alert">
          {errorMessages[params.error] ?? "Something went wrong."}
        </p>
      )}

      <section className="admin-user-summary">
        <div className="eh-panel admin-user-total">
          <span>Total Registered Users</span>
          <h2>{users.length}</h2>
          <small>All platform accounts</small>
        </div>

        {(Object.entries(roleCounts) as [UserRole, number][]).map(
          ([userRole, count]) => (
            <div className="eh-panel" key={userRole}>
              <span>{roleLabels[userRole]}s</span>
              <h2>{count}</h2>
              <small>Registered accounts</small>
            </div>
          )
        )}
      </section>

      <section className="eh-panel admin-users-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Registered Users</h2>
            <p>
              Search accounts, filter by role and manage platform access.
            </p>
          </div>
        </div>

        <UserManagementTable users={userItems} />
      </section>

      <div className="admin-users-back">
        <Link className="eh-button secondary" href="/admin">
          ← Back to Admin Dashboard
        </Link>
      </div>
    </EventShell>
  );
}
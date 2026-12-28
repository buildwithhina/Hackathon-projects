import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Shield, Users } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { listAllAuthUsers } from "@/lib/supabase/users";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { UserManagementTable } from "./UserManagementTable";
import { CreateStaffForm } from "./CreateStaffForm";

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

  const [{ users: rawUsers, error }, { data: staffData, error: staffError }] =
    await Promise.all([
      listAllAuthUsers(adminClient),
      adminClient.from("eventhub_staff").select("user_id, role"),
    ]);

  if (error) {
    console.error("User Management Error:", error);
    throw new Error("Unable to load registered users.");
  }

  if (staffError) {
    console.error("Staff Role Error:", staffError.message);
    throw new Error("Unable to load user roles.");
  }

  const params = await searchParams;

  const roleMap = new Map<string, UserRole>(
    (staffData ?? []).map((staff) => [staff.user_id, staff.role as UserRole])
  );

  const users = [...rawUsers].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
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
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="User"
          accent="management"
          description="View accounts, manage platform roles, and create Volunteer, Organizer, or Admin accounts."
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

        {params.updated === "1" && (
          <p
            role="status"
            className="rounded-2xl border border-emerald-600/25 bg-emerald-50 px-5 py-4 text-sm text-emerald-800"
          >
            User role updated successfully.
          </p>
        )}

        {params.error && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 px-5 py-4 text-sm text-danger"
          >
            {errorMessages[params.error] ?? "Something went wrong."}
          </p>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-accent/35 bg-accent/10 p-5">
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
              <Users className="h-3.5 w-3.5" />
              Total Users
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              {users.length}
            </h2>
          </div>

          {(Object.entries(roleCounts) as [UserRole, number][]).map(
            ([userRole, count]) => (
              <div
                key={userRole}
                className="rounded-2xl border border-line bg-surface p-5"
              >
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  <Shield className="h-3.5 w-3.5 text-accent/80" />
                  {roleLabels[userRole]}s
                </div>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
                  {count}
                </h2>
              </div>
            )
          )}
        </section>

        <CreateStaffForm />

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Registered Users
            </h2>
            <p className="mt-1 text-sm text-muted">
              Search accounts, filter by role, and update platform access.
            </p>
          </div>
          <UserManagementTable users={userItems} />
        </section>
      </div>
    </EventShell>
  );
}

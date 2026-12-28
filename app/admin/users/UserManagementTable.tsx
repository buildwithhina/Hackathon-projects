"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SwissSelect } from "@/app/components/ui/SwissSelect";
import { updateUserRole } from "./actions";

type UserRole = "student" | "organizer" | "volunteer" | "admin";

type UserItem = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  verified: boolean;
  joined: string;
  isCurrentUser: boolean;
};

const roleLabels: Record<UserRole, string> = {
  student: "Student",
  organizer: "Organizer",
  volunteer: "Volunteer",
  admin: "Admin",
};

const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "student", label: "Students" },
  { value: "organizer", label: "Organizers" },
  { value: "volunteer", label: "Volunteers" },
  { value: "admin", label: "Admins" },
];

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All accounts" },
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Unverified" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const ROLE_EDIT_OPTIONS = Object.entries(roleLabels).map(([value, label]) => ({
  value,
  label,
}));

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  admin: "border-accent/35 bg-accent/10 text-accent",
  organizer: "border-ink/25 bg-ink/5 text-ink",
  volunteer: "border-emerald-600/25 bg-emerald-50 text-emerald-700",
  student: "border-line-strong bg-bg text-muted",
};

type Props = {
  users: UserItem[];
};

function RoleEditorForm({ userId, email, initialRole }: { userId: string; email: string; initialRole: UserRole }) {
  const [selectedRole, setSelectedRole] = useState<string>(initialRole);

  return (
    <form action={updateUserRole} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <SwissSelect
        name="role"
        value={selectedRole}
        onChange={setSelectedRole}
        options={ROLE_EDIT_OPTIONS}
        ariaLabel={`Role for ${email}`}
        className="w-32"
      />
      <button
        className="h-[42px] rounded-xl bg-accent px-4 text-xs font-bold text-white transition-colors hover:bg-accent-hover"
        type="submit"
      >
        Save
      </button>
    </form>
  );
}

export function UserManagementTable({ users }: Props) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...users]
      .filter((user) => {
        const matchesSearch =
          !query ||
          user.name.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query);
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "verified" && user.verified) ||
          (statusFilter === "unverified" && !user.verified);

        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => {
        const first = new Date(a.joined).getTime();
        const second = new Date(b.joined).getTime();
        return sort === "oldest" ? first - second : second - first;
      });
  }, [users, search, roleFilter, statusFilter, sort]);

  const hasFilters = Boolean(
    search || roleFilter !== "all" || statusFilter !== "all" || sort !== "newest"
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search users"
            className="h-[42px] w-full rounded-xl border border-line-strong bg-bg pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <SwissSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            ariaLabel="Filter by role"
            className="sm:w-36"
          />
          <SwissSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
            ariaLabel="Filter by account status"
            className="sm:w-36"
          />
          <SwissSelect
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            ariaLabel="Sort users"
            className="col-span-2 sm:col-span-1 sm:w-36"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          Showing <strong className="text-ink">{filteredUsers.length}</strong> of{" "}
          <strong className="text-ink">{users.length}</strong> users
        </span>

        {hasFilters && (
          <button
            type="button"
            className="font-semibold text-accent hover:underline"
            onClick={() => {
              setSearch("");
              setRoleFilter("all");
              setStatusFilter("all");
              setSort("newest");
            }}
          >
            Reset filters
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-bg">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Account Status</th>
              <th className="px-5 py-3.5">Current Role</th>
              <th className="px-5 py-3.5">Joined</th>
              <th className="px-5 py-3.5">Manage Role</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-surface/50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface font-display text-sm font-bold text-ink">
                      {user.name.charAt(0).toUpperCase() || "U"}
                    </div>
                    <div className="min-w-0">
                      <strong className="block truncate font-semibold text-ink">
                        {user.name}
                      </strong>
                      <span className="block truncate text-xs text-muted">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      user.verified
                        ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                        : "border-warning/35 bg-warning/10 text-warning"
                    }`}
                  >
                    {user.verified ? "Verified" : "Unverified"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${ROLE_BADGE_STYLES[user.role]}`}
                  >
                    {roleLabels[user.role]}
                  </span>
                </td>

                <td className="px-5 py-4 text-xs text-muted">
                  {new Date(user.joined).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>

                <td className="px-5 py-4">
                  {user.isCurrentUser ? (
                    <span className="font-mono text-xs text-muted">
                      Your account
                    </span>
                  ) : (
                    <RoleEditorForm
                      userId={user.id}
                      email={user.email}
                      initialRole={user.role}
                    />
                  )}
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="p-10 text-center">
                  <h3 className="font-display text-base font-bold text-ink">
                    No users found
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Try changing your search or selected filters.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted">
        You cannot change your own role. Student accounts do not require a staff-role entry.
      </p>
    </div>
  );
}

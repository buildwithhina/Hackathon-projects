"use client";

import { useMemo, useState } from "react";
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

type Props = {
  users: UserItem[];
};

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

        const matchesRole =
          roleFilter === "all" || user.role === roleFilter;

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

  return (
    <>
      <div className="admin-user-toolbar">
        <div className="admin-user-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search users"
          />
        </div>

        <div className="admin-user-filters">
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            <option value="student">Students</option>
            <option value="organizer">Organizers</option>
            <option value="volunteer">Volunteers</option>
            <option value="admin">Admins</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by account status"
          >
            <option value="all">All accounts</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort users"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>

      <div className="admin-user-results">
        <span>
          Showing <strong>{filteredUsers.length}</strong> of{" "}
          <strong>{users.length}</strong> users
        </span>

        {(search ||
          roleFilter !== "all" ||
          statusFilter !== "all" ||
          sort !== "newest") && (
          <button
            type="button"
            className="admin-clear-filters"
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

      <div className="admin-users-table-wrap">
        <table className="admin-users-table">
          <thead>
            <tr>
              <th align="left">User</th>
              <th align="left">Account Status</th>
              <th align="left">Current Role</th>
              <th align="left">Joined</th>
              <th align="left">Manage Role</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="admin-user-identity">
                    <div className="admin-user-avatar">
                      {user.name.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="admin-user-info">
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                    </div>
                  </div>
                </td>

                <td>
                  <span
                    className={`admin-user-status ${
                      user.verified ? "verified" : "unverified"
                    }`}
                  >
                    <i />
                    {user.verified ? "Verified" : "Unverified"}
                  </span>
                </td>

                <td>
                  <span className={`admin-role-badge ${user.role}`}>
                    {roleLabels[user.role]}
                  </span>
                </td>

                <td>
                  {new Date(user.joined).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>

                <td>
                  {user.isCurrentUser ? (
                    <span className="admin-current-user">
                      Your account
                    </span>
                  ) : (
                    <form
                      action={updateUserRole}
                      className="admin-role-form"
                    >
                      <input
                        type="hidden"
                        name="userId"
                        value={user.id}
                      />

                      <select
                        name="role"
                        defaultValue={user.role}
                        aria-label={`Role for ${user.email}`}
                      >
                        {Object.entries(roleLabels).map(
                          ([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          )
                        )}
                      </select>

                      <button className="eh-button" type="submit">
                        Save
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <div className="admin-user-empty">
                    <h3>No users found</h3>
                    <p>
                      Try changing your search or selected filters.
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="admin-user-footnote">
        You cannot change your own role. Student accounts do not
        require a staff-role entry.
      </p>
    </>
  );
}
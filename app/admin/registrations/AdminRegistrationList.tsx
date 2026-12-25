
"use client";

import { useMemo, useState } from "react";

type Member = {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  is_leader: boolean;
  status: string;
  manual_absence: boolean;
  checked_in_at: string | null;
  created_at: string;
};

type Registration = {
  id: string;
  event_id: string;
  user_id: string | null;
  team_name: string;
  is_team: boolean;
  leader_name: string | null;
  leader_email: string | null;
  leader_phone: string | null;
  status: string;
  cancelled_at: string | null;
  created_at: string;
  events: {
    title: string;
    capacity: number;
    starts_at: string;
  } | null;
  team_members: Member[];
};

type Props = {
  registrations: Registration[];
};

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value)) + " IST";
}

function isCancelled(registration: Registration) {
  return registration.status !== "active" ||
    Boolean(registration.cancelled_at);
}

function attendanceStatus(registration: Registration) {
  const members = registration.team_members ?? [];
  const active = members.filter((member) => member.status === "active");

  if (!active.length) return "pending";

  return active.some((member) => member.checked_in_at)
    ? "checked_in"
    : "pending";
}

export function AdminRegistrationList({ registrations }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const [attendance, setAttendance] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [expanded, setExpanded] = useState<string | null>(null);

  const eventOptions = useMemo(() => {
    const map = new Map<string, string>();

    registrations.forEach((registration) => {
      if (registration.events) {
        map.set(registration.event_id, registration.events.title);
      }
    });

    return Array.from(map.entries());
  }, [registrations]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...registrations]
      .filter((registration) => {
        const members = registration.team_members ?? [];

        const searchable = [
          registration.team_name,
          registration.leader_name ?? "",
          registration.leader_email ?? "",
          registration.leader_phone ?? "",
          registration.events?.title ?? "",
          ...members.flatMap((member) => [
            member.name,
            member.email,
            member.department,
          ]),
        ].join(" ").toLowerCase();

        const cancelled = isCancelled(registration);
        const attendanceValue = attendanceStatus(registration);

        const matchesSearch = !query || searchable.includes(query);

        const matchesStatus =
          status === "all" ||
          (status === "active" && !cancelled) ||
          (status === "cancelled" && cancelled);

        const matchesEvent =
          eventFilter === "all" ||
          registration.event_id === eventFilter;

        const matchesAttendance =
          attendance === "all" ||
          (attendance === "checked_in" &&
            attendanceValue === "checked_in") ||
          (attendance === "pending" &&
            attendanceValue === "pending");

        const created = new Date(registration.created_at)
          .getTime();

        const matchesFrom =
          !fromDate ||
          created >= new Date(`${fromDate}T00:00:00`).getTime();

        const matchesTo =
          !toDate ||
          created <= new Date(`${toDate}T23:59:59.999`).getTime();

        return matchesSearch &&
          matchesStatus &&
          matchesEvent &&
          matchesAttendance &&
          matchesFrom &&
          matchesTo;
      })
      .sort((a, b) => {
        const first = new Date(a.created_at).getTime();
        const second = new Date(b.created_at).getTime();

        return sort === "oldest" ? first - second : second - first;
      });
  }, [
    registrations,
    search,
    status,
    eventFilter,
    attendance,
    fromDate,
    toDate,
    sort,
  ]);

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setEventFilter("all");
    setAttendance("all");
    setFromDate("");
    setToDate("");
    setSort("newest");
  }

  return (
    <div className="admin-registration-list">
      <div className="admin-registration-toolbar">
        <div className="admin-event-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student, email, team or event..."
            aria-label="Search registrations"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Registration status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={eventFilter}
          onChange={(event) => setEventFilter(event.target.value)}
          aria-label="Filter by event"
        >
          <option value="all">All events</option>
          {eventOptions.map(([id, title]) => (
            <option value={id} key={id}>{title}</option>
          ))}
        </select>

        <select
          value={attendance}
          onChange={(event) => setAttendance(event.target.value)}
          aria-label="Attendance filter"
        >
          <option value="all">All attendance</option>
          <option value="checked_in">Checked-in</option>
          <option value="pending">Not checked-in</option>
        </select>

        <select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="Sort registrations"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className="admin-registration-date-filters">
        <label>
          From date
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
          />
        </label>

        <label>
          To date
          <input
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => setToDate(event.target.value)}
          />
        </label>
      </div>

      <div className="admin-event-results">
        <span>
          Showing <strong>{filtered.length}</strong> of{" "}
          <strong>{registrations.length}</strong> registrations
        </span>

        {(search || status !== "all" ||
          eventFilter !== "all" || attendance !== "all" ||
          fromDate || toDate || sort !== "newest") && (
          <button
            type="button"
            className="admin-clear-filters"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="admin-empty-state">
          <h3>No matching registrations</h3>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        <div className="admin-registration-cards">
          {filtered.map((registration) => {
            const members = registration.team_members ?? [];
            const cancelled = isCancelled(registration);
            const checkedIn = members.filter(
              (member) => member.status === "active" &&
                Boolean(member.checked_in_at)
            ).length;

            const expandedRow = expanded === registration.id;

            return (
              <article
                className="admin-registration-card"
                key={registration.id}
              >
                <div className="admin-registration-card-top">
                  <div>
                    <div className="admin-event-badges">
                      <span className={`admin-status ${
                        cancelled ? "draft" : "published"
                      }`}>
                        {cancelled ? "Cancelled" : "Active"}
                      </span>

                      <span className={`admin-status ${
                        checkedIn > 0 ? "live" : "upcoming"
                      }`}>
                        {checkedIn > 0
                          ? `${checkedIn}/${members.length} Checked-in`
                          : "Attendance pending"}
                      </span>
                    </div>

                    <h3>{registration.team_name}</h3>
                    <p>{registration.events?.title ?? "Event unavailable"}</p>
                  </div>

                  <div className="admin-registration-created">
                    <span>Registered on</span>
                    <strong>{formatDate(registration.created_at)}</strong>
                  </div>
                </div>

                <div className="admin-registration-details">
                  <div>
                    <span>Team leader</span>
                    <strong>{registration.leader_name || "—"}</strong>
                    <small>{registration.leader_email || "—"}</small>
                  </div>

                  <div>
                    <span>Participants</span>
                    <strong>{members.length}</strong>
                  </div>

                  <div>
                    <span>Event date</span>
                    <strong>
                      {formatDate(registration.events?.starts_at ?? null)}
                    </strong>
                  </div>

                  <div>
                    <span>Registration ID</span>
                    <strong>{registration.id.slice(0, 8)}…</strong>
                  </div>
                </div>

                {cancelled && registration.cancelled_at && (
                  <p className="admin-registration-cancelled">
                    Cancelled on: {formatDate(registration.cancelled_at)}
                  </p>
                )}

                <button
                  type="button"
                  className="admin-registration-expand"
                  aria-expanded={expandedRow}
                  onClick={() =>
                    setExpanded(expandedRow ? null : registration.id)
                  }
                >
                  {expandedRow ? "Hide team details ↑" : "View team details ↓"}
                </button>

                {expandedRow && (
                  <div className="admin-registration-members">
                    <div className="admin-section-heading">
                      <div>
                        <h4>Team members</h4>
                        <p>
                          {members.length} individual participant records
                        </p>
                      </div>
                    </div>

                    {members.length === 0 ? (
                      <p className="admin-muted">No team members found.</p>
                    ) : (
                      <div className="eh-table admin-registration-table">
                        <table>
                          <thead>
                            <tr>
                              <th>Participant</th>
                              <th>Department</th>
                              <th>Year</th>
                              <th>Attendance</th>
                            </tr>
                          </thead>

                          <tbody>
                            {members.map((member) => (
                              <tr key={member.id}>
                                <td>
                                  <strong>{member.name}</strong>
                                  <small>{member.email}</small>
                                  {member.is_leader && (
                                    <span className="admin-registration-leader">
                                      Team Leader
                                    </span>
                                  )}
                                </td>

                                <td>{member.department || "—"}</td>
                                <td>{member.year || "—"}</td>

                                <td>
                                  {member.checked_in_at ? (
                                    <span className="admin-status published">
                                      Checked-in
                                      <small>
                                        {formatDate(member.checked_in_at)}
                                      </small>
                                    </span>
                                  ) : (
                                    <span className="admin-status upcoming">
                                      Pending
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

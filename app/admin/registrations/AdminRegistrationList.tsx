"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { SwissSelect } from "@/app/components/ui/SwissSelect";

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

  return (
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value)) + " IST"
  );
}

function getRegistrationStatus(registration: Registration) {
  if (registration.status === "pending") return "pending";
  if (registration.status === "rejected") return "rejected";
  if (registration.status === "active" && !registration.cancelled_at) {
    return "active";
  }
  return "cancelled";
}

function toIstDateKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function attendanceStatus(registration: Registration) {
  const members = registration.team_members ?? [];
  const eligible = members.filter((member) => member.status === "active");

  if (!eligible.length) return "pending";

  return eligible.some((member) => member.checked_in_at)
    ? "checked_in"
    : "pending";
}

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending approval" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const ATTENDANCE_OPTIONS = [
  { value: "all", label: "All attendance" },
  { value: "checked_in", label: "Checked-in" },
  { value: "pending", label: "Not checked-in" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active: {
    label: "Active",
    className: "border-emerald-600/25 bg-emerald-50 text-emerald-700",
  },
  pending: {
    label: "Pending",
    className: "border-warning/35 bg-warning/10 text-warning",
  },
  rejected: {
    label: "Rejected",
    className: "border-danger/35 bg-danger/10 text-danger",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-line-strong bg-surface text-muted",
  },
};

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

    return [
      { value: "all", label: "All events" },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label })),
    ];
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
        ]
          .join(" ")
          .toLowerCase();

        const regStatus = getRegistrationStatus(registration);
        const attendanceValue = attendanceStatus(registration);

        const matchesSearch = !query || searchable.includes(query);
        const matchesStatus = status === "all" || regStatus === status;
        const matchesEvent =
          eventFilter === "all" || registration.event_id === eventFilter;
        const matchesAttendance =
          attendance === "all" ||
          (attendance === "checked_in" && attendanceValue === "checked_in") ||
          (attendance === "pending" && attendanceValue === "pending");

        const dateKey = toIstDateKey(registration.created_at);
        const matchesFrom = !fromDate || dateKey >= fromDate;
        const matchesTo = !toDate || dateKey <= toDate;

        return (
          matchesSearch &&
          matchesStatus &&
          matchesEvent &&
          matchesAttendance &&
          matchesFrom &&
          matchesTo
        );
      })
      .sort((a, b) => {
        const first = new Date(a.created_at).getTime();
        const second = new Date(b.created_at).getTime();
        return sort === "oldest" ? first - second : second - first;
      });
  }, [registrations, search, status, eventFilter, attendance, fromDate, toDate, sort]);

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setEventFilter("all");
    setAttendance("all");
    setFromDate("");
    setToDate("");
    setSort("newest");
  }

  const hasFilters = Boolean(
    search ||
      status !== "all" ||
      eventFilter !== "all" ||
      attendance !== "all" ||
      fromDate ||
      toDate ||
      sort !== "newest"
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        <div className="relative md:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student, team, event..."
            aria-label="Search registrations"
            className="h-[42px] w-full rounded-xl border border-line-strong bg-bg pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <SwissSelect
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          ariaLabel="Registration status"
        />

        <SwissSelect
          value={eventFilter}
          onChange={setEventFilter}
          options={eventOptions}
          ariaLabel="Filter by event"
        />

        <SwissSelect
          value={attendance}
          onChange={setAttendance}
          options={ATTENDANCE_OPTIONS}
          ariaLabel="Attendance filter"
        />

        <SwissSelect
          value={sort}
          onChange={setSort}
          options={SORT_OPTIONS}
          ariaLabel="Sort registrations"
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-1 text-xs font-medium text-muted">
          <span className="block">From date (IST)</span>
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            className="h-[40px] rounded-xl border border-line-strong bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-muted">
          <span className="block">To date (IST)</span>
          <input
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => setToDate(event.target.value)}
            className="h-[40px] rounded-xl border border-line-strong bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          Showing <strong className="text-ink">{filtered.length}</strong> of{" "}
          <strong className="text-ink">{registrations.length}</strong> registrations
        </span>

        {hasFilters && (
          <button
            type="button"
            className="font-semibold text-accent hover:underline"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-bg p-10 text-center">
          <h3 className="font-display text-lg font-bold text-ink">
            No matching registrations
          </h3>
          <p className="mt-1 text-sm text-muted">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((registration) => {
            const members = registration.team_members ?? [];
            const regStatus = getRegistrationStatus(registration);
            const badge = STATUS_BADGE[regStatus] ?? STATUS_BADGE.cancelled;
            const checkedIn = members.filter(
              (member) => member.status === "active" && Boolean(member.checked_in_at)
            ).length;
            const expandedRow = expanded === registration.id;

            return (
              <article
                key={registration.id}
                className="rounded-2xl border border-line bg-bg p-6 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${badge.className}`}
                      >
                        {badge.label}
                      </span>

                      {regStatus === "active" && (
                        <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                          {checkedIn > 0
                            ? `${checkedIn}/${members.length} Checked-in`
                            : "Attendance pending"}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-xl font-bold text-ink">
                      {registration.team_name}
                    </h3>
                    <p className="text-xs font-medium text-muted">
                      {registration.events?.title ?? "Event unavailable"}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Registered on
                    </span>
                    <strong className="text-xs font-semibold text-ink">
                      {formatDate(registration.created_at)}
                    </strong>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Team leader
                    </span>
                    <strong className="mt-0.5 block font-semibold text-ink">
                      {registration.leader_name || "—"}
                    </strong>
                    <span className="block truncate text-[11px] text-muted">
                      {registration.leader_email || "—"}
                    </span>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Participants
                    </span>
                    <strong className="mt-0.5 block font-mono text-sm font-bold text-ink">
                      {members.length}
                    </strong>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Event date
                    </span>
                    <strong className="mt-0.5 block font-semibold text-ink">
                      {formatDate(registration.events?.starts_at ?? null)}
                    </strong>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Registration ID
                    </span>
                    <strong className="mt-0.5 block font-mono text-ink">
                      {registration.id.slice(0, 8)}…
                    </strong>
                  </div>
                </div>

                {registration.cancelled_at && (
                  <p className="text-xs text-muted">
                    {regStatus === "rejected" ? "Rejected on: " : "Cancelled on: "}
                    {formatDate(registration.cancelled_at)}
                  </p>
                )}

                <button
                  type="button"
                  aria-expanded={expandedRow}
                  onClick={() => setExpanded(expandedRow ? null : registration.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink"
                >
                  {expandedRow ? (
                    <>
                      Hide team details <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      View team details <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

                {expandedRow && (
                  <div className="space-y-3 border-t border-line pt-4">
                    <div>
                      <h4 className="font-display text-sm font-bold text-ink">
                        Team members
                      </h4>
                      <p className="text-xs text-muted">
                        {members.length} individual participant records
                      </p>
                    </div>

                    {members.length === 0 ? (
                      <p className="text-xs text-muted">No team members found.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-line">
                        <table className="w-full min-w-[520px] text-left text-xs">
                          <thead className="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-muted">
                            <tr>
                              <th className="px-4 py-3">Participant</th>
                              <th className="px-4 py-3">Department</th>
                              <th className="px-4 py-3">Year</th>
                              <th className="px-4 py-3">Attendance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {members.map((member) => (
                              <tr key={member.id}>
                                <td className="px-4 py-3">
                                  <strong className="block font-semibold text-ink">
                                    {member.name}
                                  </strong>
                                  <span className="text-muted">{member.email}</span>
                                  {member.is_leader && (
                                    <span className="ml-2 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-accent">
                                      Leader
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-muted">
                                  {member.department || "—"}
                                </td>
                                <td className="px-4 py-3 text-muted">
                                  {member.year || "—"}
                                </td>
                                <td className="px-4 py-3">
                                  {member.checked_in_at ? (
                                    <span className="inline-flex flex-col rounded-lg border border-emerald-600/25 bg-emerald-50 px-2.5 py-1 text-emerald-700">
                                      <strong className="font-semibold">Checked-in</strong>
                                      <span className="text-[10px]">
                                        {formatDate(member.checked_in_at)}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase text-muted">
                                      {member.status === "pending"
                                        ? "Awaiting approval"
                                        : member.status === "cancelled"
                                          ? "Cancelled"
                                          : "Pending"}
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

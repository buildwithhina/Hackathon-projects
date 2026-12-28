"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { csvSafeCell } from "@/lib/security";
import { SwissSelect } from "@/app/components/ui/SwissSelect";
import { ReportsCharts } from "./ReportsCharts";

type ReportMember = {
  id: string;
  name: string;
  email: string;
  department: string | null;
  year: string | null;
  is_leader: boolean;
  status: string;
  manual_absence: boolean;
  checked_in_at: string | null;
  created_at: string;
};

type ReportRegistration = {
  id: string;
  event_id: string;
  team_name: string;
  is_team: boolean;
  leader_name: string | null;
  leader_email: string | null;
  leader_phone: string | null;
  status: string;
  cancelled_at: string | null;
  created_at: string;
  events: { title: string } | null;
  team_members: ReportMember[];
};

type ReportFeedback = {
  id: string;
  event_id: string;
  rating: number;
  review: string;
  status: string;
  show_name: boolean;
  display_name: string | null;
  created_at: string;
  events: { title: string } | null;
};

type ReportEvent = {
  id: string;
  title: string;
  capacity: number;
  starts_at: string;
};

type Props = {
  registrations: ReportRegistration[];
  feedback: ReportFeedback[];
  events: ReportEvent[];
};

type ReportType =
  | "registrations"
  | "participants"
  | "attendance"
  | "feedback";

type TableRow = Record<string, string | number>;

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

function toIstDateKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function getRegistrationLabel(registration: ReportRegistration) {
  if (registration.status === "pending") return "Pending";
  if (registration.status === "rejected") return "Rejected";
  if (registration.status === "active" && !registration.cancelled_at) {
    return "Active";
  }
  return "Cancelled";
}

function isActive(registration: ReportRegistration) {
  return registration.status === "active" && !registration.cancelled_at;
}

function getAttendanceStatus(member: ReportMember) {
  if (member.status !== "active") return "Inactive";
  if (member.checked_in_at) return "Checked-in";
  if (member.manual_absence) return "Absent";
  return "Pending";
}

function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const csv = [
    headers.map(csvSafeCell).join(","),
    ...rows.map((row) => row.map(csvSafeCell).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function ReportsDashboard({ registrations, feedback, events }: Props) {
  const [report, setReport] = useState<ReportType>("registrations");
  const [eventFilter, setEventFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const activeRegistrations = useMemo(
    () => registrations.filter(isActive),
    [registrations]
  );

  const activeMembers = useMemo(
    () =>
      activeRegistrations.flatMap((registration) =>
        (registration.team_members ?? [])
          .filter((member) => member.status === "active")
          .map((member) => ({
            ...member,
            event_id: registration.event_id,
            event_title: registration.events?.title ?? "Unknown event",
            team_name: registration.team_name,
            registration_id: registration.id,
            registered_at: registration.created_at,
          }))
      ),
    [activeRegistrations]
  );

  const filteredRegistrations = useMemo(
    () =>
      registrations.filter((registration) => {
        const matchesEvent =
          eventFilter === "all" || registration.event_id === eventFilter;
        const date = toIstDateKey(registration.created_at);
        return (
          matchesEvent &&
          (!fromDate || date >= fromDate) &&
          (!toDate || date <= toDate)
        );
      }),
    [registrations, eventFilter, fromDate, toDate]
  );

  const filteredMembers = useMemo(
    () =>
      activeMembers.filter((member) => {
        const matchesEvent =
          eventFilter === "all" || member.event_id === eventFilter;
        const date = toIstDateKey(member.registered_at);
        return (
          matchesEvent &&
          (!fromDate || date >= fromDate) &&
          (!toDate || date <= toDate)
        );
      }),
    [activeMembers, eventFilter, fromDate, toDate]
  );

  const filteredFeedback = useMemo(
    () =>
      feedback.filter((item) => {
        const matchesEvent =
          eventFilter === "all" || item.event_id === eventFilter;
        const date = toIstDateKey(item.created_at);
        return (
          matchesEvent &&
          (!fromDate || date >= fromDate) &&
          (!toDate || date <= toDate)
        );
      }),
    [feedback, eventFilter, fromDate, toDate]
  );

  const attendanceStats = useMemo(() => {
    return events
      .filter((event) => eventFilter === "all" || event.id === eventFilter)
      .map((event) => {
        const members = filteredMembers.filter(
          (member) => member.event_id === event.id
        );
        const checkedIn = members.filter((member) =>
          Boolean(member.checked_in_at)
        ).length;
        const absent = members.filter(
          (member) => member.manual_absence && !member.checked_in_at
        ).length;
        const pending = members.length - checkedIn - absent;

        return {
          id: event.id,
          title: event.title,
          participants: members.length,
          checkedIn,
          absent,
          pending,
          percentage: members.length
            ? Math.round((checkedIn / members.length) * 100)
            : 0,
        };
      })
      .filter((event) => event.participants > 0);
  }, [events, filteredMembers, eventFilter]);

  const summary = useMemo(() => {
    const checkedIn = filteredMembers.filter((member) =>
      Boolean(member.checked_in_at)
    ).length;
    const absent = filteredMembers.filter(
      (member) => member.manual_absence && !member.checked_in_at
    ).length;
    const visibleFeedback = filteredFeedback.filter(
      (item) => item.status === "visible"
    );
    const averageRating = visibleFeedback.length
      ? (
          visibleFeedback.reduce((sum, item) => sum + item.rating, 0) /
          visibleFeedback.length
        ).toFixed(1)
      : "—";

    return {
      registrations: filteredRegistrations.length,
      active: filteredRegistrations.filter(isActive).length,
      participants: filteredMembers.length,
      checkedIn,
      pending: filteredMembers.length - checkedIn - absent,
      averageRating,
    };
  }, [filteredRegistrations, filteredMembers, filteredFeedback]);

  const registrationRows: TableRow[] = filteredRegistrations.map((item) => ({
    team: item.team_name,
    event: item.events?.title ?? "Unknown event",
    leader: item.leader_name ?? "—",
    email: item.leader_email ?? "—",
    phone: item.leader_phone ?? "—",
    participants: (item.team_members ?? []).filter(
      (member) => member.status !== "cancelled"
    ).length,
    status: getRegistrationLabel(item),
    registered: formatDate(item.created_at),
  }));

  const participantRows: TableRow[] = filteredMembers.map((member) => ({
    name: member.name,
    email: member.email,
    event: member.event_title,
    team: member.team_name,
    department: member.department ?? "—",
    year: member.year ?? "—",
    role: member.is_leader ? "Team Leader" : "Member",
    attendance: getAttendanceStatus(member),
    registered: formatDate(member.registered_at),
  }));

  const attendanceRows: TableRow[] = attendanceStats.map((item) => ({
    event: item.title,
    participants: item.participants,
    checkedIn: item.checkedIn,
    absent: item.absent,
    pending: item.pending,
    percentage: `${item.percentage}%`,
  }));

  const feedbackRows: TableRow[] = filteredFeedback.map((item) => ({
    event: item.events?.title ?? "Unknown event",
    rating: `${item.rating}/5`,
    review: item.review,
    reviewer:
      item.show_name && item.display_name ? item.display_name : "Anonymous",
    visibility: item.status,
    submitted: formatDate(item.created_at),
  }));

  const registrationTrend = useMemo(() => {
    const counts = new Map<string, number>();
    const days: { key: string; label: string }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
      const label = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
      }).format(d);
      days.push({ key, label });
      counts.set(key, 0);
    }
    for (const r of filteredRegistrations) {
      const k = toIstDateKey(r.created_at);
      if (counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return days.map((d) => ({ label: d.label, count: counts.get(d.key) ?? 0 }));
  }, [filteredRegistrations]);

  const attendanceBars = useMemo(
    () =>
      [...attendanceStats]
        .sort((a, b) => b.percentage - a.percentage)
        .map((e) => ({
          label: e.title,
          value: e.checkedIn,
          pct: e.percentage,
        })),
    [attendanceStats]
  );

  const reportData: Record<
    ReportType,
    { title: string; rows: TableRow[]; filename: string }
  > = {
    registrations: {
      title: "Registration Report",
      rows: registrationRows,
      filename: "eventhub-registrations.csv",
    },
    participants: {
      title: "Participant Report",
      rows: participantRows,
      filename: "eventhub-participants.csv",
    },
    attendance: {
      title: "Attendance Report",
      rows: attendanceRows,
      filename: "eventhub-attendance.csv",
    },
    feedback: {
      title: "Feedback Report",
      rows: feedbackRows,
      filename: "eventhub-feedback.csv",
    },
  };

  const currentReport = reportData[report];
  const columns = currentReport.rows.length
    ? Object.keys(currentReport.rows[0])
    : [];

  function exportReport() {
    const headers = columns.map(
      (column) => column.charAt(0).toUpperCase() + column.slice(1)
    );
    const rows = currentReport.rows.map((row) =>
      columns.map((column) => row[column] ?? "")
    );
    downloadCsv(currentReport.filename, headers, rows);
  }

  const eventOptions = useMemo(
    () => [
      { value: "all", label: "All events" },
      ...events.map((event) => ({ value: event.id, label: event.title })),
    ],
    [events]
  );

  return (
    <div className="space-y-10">
      <div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          EventHub / Administration
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Reports &amp; <span className="text-accent">Data Export</span>
        </h1>
        <p className="mt-2 text-sm text-muted">
          Review event registrations, individual participants, attendance, and student feedback.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Total registrations", value: summary.registrations },
          { label: "Active registrations", value: summary.active },
          { label: "Total participants", value: summary.participants },
          { label: "Checked-in participants", value: summary.checkedIn },
          { label: "Pending attendance", value: summary.pending },
          {
            label: "Visible feedback average",
            value: `${summary.averageRating}/5`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-line bg-surface p-5"
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              {stat.label}
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              {stat.value}
            </h2>
          </div>
        ))}
      </section>

      <ReportsCharts
        registrationTrend={registrationTrend}
        attendanceBars={attendanceBars}
      />

      <section className="rounded-3xl border border-line bg-surface p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-ink">
          Report Filters
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-muted">Event</span>
            <SwissSelect
              value={eventFilter}
              onChange={setEventFilter}
              options={eventOptions}
              ariaLabel="Filter report by event"
            />
          </div>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-muted">
              From date (IST)
            </span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-[42px] w-full rounded-xl border border-line-strong bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-muted">
              To date (IST)
            </span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
              className="h-[42px] w-full rounded-xl border border-line-strong bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setEventFilter("all");
              setFromDate("");
              setToDate("");
            }}
            className="h-[42px] rounded-xl border border-line-strong bg-bg px-4 text-xs font-semibold text-ink hover:border-ink"
          >
            Reset filters
          </button>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["registrations", "Registrations"],
                ["participants", "Participant list"],
                ["attendance", "Attendance"],
                ["feedback", "Feedback"],
              ] as [ReportType, string][]
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={report === value}
                onClick={() => setReport(value)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  report === value
                    ? "bg-ink text-white"
                    : "border border-line-strong bg-bg text-ink hover:border-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportReport}
            disabled={currentReport.rows.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white hover:bg-accent-hover disabled:opacity-45"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              {currentReport.title}
            </h2>
            <p className="text-xs text-muted">
              {currentReport.rows.length} records found
            </p>
          </div>

          {currentReport.rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-bg p-10 text-center">
              <h3 className="font-display text-base font-bold text-ink">
                No report data found
              </h3>
              <p className="mt-1 text-xs text-muted">
                Try changing the selected event or date range.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line bg-bg">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-muted">
                  <tr>
                    {columns.map((column) => (
                      <th key={column} className="px-4 py-3.5">
                        {column.charAt(0).toUpperCase() + column.slice(1)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {currentReport.rows.map((row, index) => (
                    <tr key={index} className="hover:bg-surface/60">
                      {columns.map((column) => (
                        <td key={column} className="px-4 py-3 text-ink">
                          {String(row[column] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {report === "attendance" && attendanceStats.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-ink">
            Event-wise attendance
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {attendanceStats.map((event) => (
              <div
                key={event.id}
                className="rounded-2xl border border-line bg-surface p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink">
                    {event.title}
                  </h3>
                  <span className="font-mono text-lg font-extrabold text-accent">
                    {event.percentage}%
                  </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-bg border border-line">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${event.percentage}%` }}
                  />
                </div>

                <p className="text-xs text-muted">
                  {event.checkedIn} checked-in · {event.absent} absent ·{" "}
                  {event.pending} pending
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

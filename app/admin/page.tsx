import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileBarChart,
  MessageSquare,
  Plus,
  QrCode,
  Shield,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

export const dynamic = "force-dynamic";

type EventRow = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  published: boolean;
};

type RegistrationAnalyticsRow = {
  id: string;
  event_id: string;
  status: string;
  team_members: {
    id: string;
    checked_in_at: string | null;
    status: string;
  }[];
};

type FeedbackDashboardRow = {
  id: string;
  event_id: string;
  rating: number;
  status: string;
  created_at: string;
};

type PageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

type ActivityRow = {
  id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  actor_email: string | null;
  created_at: string;
  details: unknown;
};

async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult<T>>
) {
  const pageSize = 500;
  const allRows: T[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);

    if (error) {
      return { data: allRows, error };
    }

    const rows = data ?? [];
    allRows.push(...rows);

    if (rows.length < pageSize) {
      break;
    }
  }

  return { data: allRows, error: null };
}

function MetricCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-surface-elevated">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
        {title}
      </p>
      <h3 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
        {value}
      </h3>
      <p className="mt-1 text-xs text-muted">{description}</p>
    </article>
  );
}

function readableAction(action: string) {
  const labels: Record<string, string> = {
    event_created: "Event created",
    event_updated: "Event updated",
    event_published: "Event published",
    event_unpublished: "Event unpublished",
    event_deleted: "Event deleted",
    role_updated: "User role updated",
    user_role_updated: "User role updated",
    registration_created: "New registration received",
    registration_cancelled: "Registration cancelled",
    waitlist_joined: "Student joined waitlist",
    waitlist_promoted: "Waitlist entry promoted",
    waitlist_cancelled: "Waitlist entry cancelled",
    event_feedback_submitted: "New event feedback submitted",
    event_feedback_hidden: "Feedback review hidden",
    event_feedback_restored: "Feedback review restored",
  };

  return (
    labels[action] ??
    action
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function csvValue(value: string | number) {
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replaceAll('"', '""')}"`;
}

export default async function AdminDashboard() {
  const { role } = await requireStaff();

  if (role !== "admin") redirect("/organizer");

  const admin = createAdminClient();

  const [
    eventResult,
    publishedResult,
    registrationsResult,
    registrationDetailsResult,
    usersResult,
    activityResult,
    waitingResult,
    promotedResult,
    cancelledWaitlistResult,
    feedbackResult,
  ] = await Promise.all([
    fetchAllRows<EventRow>((from, to) =>
      admin
        .from("events")
        .select("id,title,starts_at,ends_at,published")
        .order("starts_at", { ascending: false })
        .range(from, to)
    ),

    admin
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("published", true),

    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),

    fetchAllRows<RegistrationAnalyticsRow>((from, to) =>
      admin
        .from("registrations")
        .select(`
          id,
          event_id,
          status,
          team_members (
            id,
            checked_in_at,
            status
          )
        `)
        .range(from, to)
    ),

    (async () => {
      const allUsers: User[] = [];

      for (let page = 1; ; page += 1) {
        const { data, error } = await admin.auth.admin.listUsers({
          page,
          perPage: 1000,
        });

        if (error) {
          return { data: { users: allUsers }, error };
        }

        allUsers.push(...data.users);

        if (data.users.length < 1000) {
          break;
        }
      }

      return { data: { users: allUsers }, error: null };
    })(),

    admin
      .from("audit_logs")
      .select(
        "id,action,target_type,target_id,actor_email,created_at,details"
      )
      .order("created_at", { ascending: false })
      .limit(10),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "waiting"),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "promoted"),

    admin
      .from("event_waitlist")
      .select("id", { count: "exact", head: true })
      .eq("status", "cancelled"),

    fetchAllRows<FeedbackDashboardRow>((from, to) =>
      admin
        .from("event_feedback")
        .select("id,event_id,rating,status,created_at")
        .order("created_at", { ascending: false })
        .range(from, to)
    ),
  ]);

  const events = eventResult.data ?? [];
  const registrations = registrationDetailsResult.data ?? [];
  const feedback = feedbackResult.data ?? [];

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const upcomingEvents = events.filter(
    (event) =>
      event.published && new Date(event.starts_at).getTime() > now
  ).length;

  const ongoingEvents = events.filter(
    (event) =>
      event.published &&
      new Date(event.starts_at).getTime() <= now &&
      new Date(event.ends_at).getTime() >= now
  ).length;

  const totalRegistrations = registrationsResult.count ?? 0;

  const activeRegistrations = registrations.filter(
    (registration) => registration.status === "active"
  );

  const activeAttendees = activeRegistrations.flatMap((registration) =>
    registration.team_members.filter((member) => member.status === "active")
  );

  const activeMembers = activeAttendees.length;
  const checkedInMembers = activeAttendees.filter((member) =>
    Boolean(member.checked_in_at)
  ).length;

  const attendanceRate =
    activeMembers > 0
      ? Math.round((checkedInMembers / activeMembers) * 100)
      : 0;

  const waitingCount = waitingResult.count ?? 0;
  const promotedCount = promotedResult.count ?? 0;
  const cancelledWaitlistCount = cancelledWaitlistResult.count ?? 0;

  const visibleFeedback = feedback.filter((item) => item.status === "visible");
  const hiddenFeedback = feedback.filter((item) => item.status === "hidden");

  const totalFeedbackRating = visibleFeedback.reduce(
    (sum, item) => sum + item.rating,
    0
  );

  const averageFeedbackRating = visibleFeedback.length
    ? (totalFeedbackRating / visibleFeedback.length).toFixed(1)
    : "—";

  const fiveStarCount = visibleFeedback.filter(
    (item) => item.rating === 5
  ).length;

  const fiveStarPercentage = visibleFeedback.length
    ? Math.round((fiveStarCount / visibleFeedback.length) * 100)
    : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: visibleFeedback.filter((item) => item.rating === rating).length,
  }));

  const eventAnalytics = events.map((event) => {
    const eventRegistrations = registrations.filter(
      (registration) =>
        registration.event_id === event.id &&
        registration.status === "active"
    );

    const activeEventMembers = eventRegistrations.flatMap((registration) =>
      registration.team_members.filter((member) => member.status === "active")
    );

    const checkedInEventMembers = activeEventMembers.filter((member) =>
      Boolean(member.checked_in_at)
    ).length;

    const eventReviews = visibleFeedback.filter(
      (item) => item.event_id === event.id
    );

    const eventAverageRating = eventReviews.length
      ? eventReviews.reduce((sum, item) => sum + item.rating, 0) /
        eventReviews.length
      : 0;

    const eventAttendance = activeEventMembers.length
      ? Math.round((checkedInEventMembers / activeEventMembers.length) * 100)
      : 0;

    return {
      id: event.id,
      title: event.title,
      starts_at: event.starts_at,
      published: event.published,
      registrations: eventRegistrations.length,
      activeMembers: activeEventMembers.length,
      checkedIn: checkedInEventMembers,
      attendance: eventAttendance,
      reviews: eventReviews.length,
      averageRating: eventAverageRating,
    };
  });

  const popularEvents = [...eventAnalytics]
    .sort((a, b) => b.registrations - a.registrations)
    .slice(0, 5);

  const topRatedEvents = [...eventAnalytics]
    .filter((event) => event.reviews > 0)
    .sort((a, b) => b.averageRating - a.averageRating)
    .slice(0, 4);

  const csvRows = [
    [
      "Event",
      "Status",
      "Event Date",
      "Active Registrations",
      "Active Members",
      "Checked-in Members",
      "Attendance Percentage",
      "Visible Reviews",
      "Average Rating",
    ]
      .map(csvValue)
      .join(","),

    ...eventAnalytics.map((event) =>
      [
        event.title,
        event.published ? "Published" : "Unpublished",
        formatDate(event.starts_at),
        event.registrations,
        event.activeMembers,
        event.checkedIn,
        `${event.attendance}%`,
        event.reviews,
        event.reviews ? event.averageRating.toFixed(1) : "No ratings",
      ]
        .map(csvValue)
        .join(",")
    ),
  ];

  const csvContent = encodeURIComponent("\uFEFF" + csvRows.join("\r\n"));

  const stats = [
    {
      title: "Total Users",
      value: usersResult.error ? "—" : String(usersResult.data.users.length),
      description: "Registered platform accounts",
    },
    {
      title: "Total Events",
      value: eventResult.error ? "—" : String(events.length),
      description: "All created events",
    },
    {
      title: "Published Events",
      value: publishedResult.error ? "—" : String(publishedResult.count ?? 0),
      description: "Visible to students",
    },
    {
      title: "Upcoming Events",
      value: eventResult.error ? "—" : String(upcomingEvents),
      description: "Scheduled for the future",
    },
    {
      title: "Ongoing Events",
      value: eventResult.error ? "—" : String(ongoingEvents),
      description: "Currently in progress",
    },
    {
      title: "Registrations",
      value: registrationsResult.error ? "—" : String(totalRegistrations),
      description: "Active registrations",
    },
    {
      title: "Checked-in Members",
      value: registrationDetailsResult.error ? "—" : String(checkedInMembers),
      description: `${attendanceRate}% of active attendees`,
    },
    {
      title: "Waiting List",
      value: waitingResult.error ? "—" : String(waitingCount),
      description: "Students waiting for seats",
    },
    {
      title: "Waitlist Promoted",
      value: promotedResult.error ? "—" : String(promotedCount),
      description: "Promoted entries",
    },
    {
      title: "Waitlist Cancelled",
      value: cancelledWaitlistResult.error
        ? "—"
        : String(cancelledWaitlistCount),
      description: "Withdrawn entries",
    },
  ];

  const quickActions = [
    {
      num: "01",
      href: "/admin/events",
      title: "Manage Events",
      desc: "Create, edit, publish and monitor events",
      icon: Calendar,
    },
    {
      num: "02",
      href: "/admin/registrations",
      title: "Registrations",
      desc: "Monitor registrations, teams and attendance",
      icon: Ticket,
    },
    {
      num: "03",
      href: "/admin/users",
      title: "User Management",
      desc: "View users and manage platform roles",
      icon: Shield,
    },
    {
      num: "04",
      href: "/admin/waitlist",
      title: "Waitlist Management",
      desc: "Monitor queues and promoted registrations",
      icon: Clock,
    },
    {
      num: "05",
      href: "/admin/feedback",
      title: "Feedback & Reviews",
      desc: "Moderate ratings and student satisfaction",
      icon: MessageSquare,
    },
    {
      num: "06",
      href: "/check-in",
      title: "Venue Check-in",
      desc: "Scan passes and verify attendance",
      icon: QrCode,
    },
    {
      num: "07",
      href: "/dashboard",
      title: "Explore Events",
      desc: "Preview the student experience",
      icon: Users,
    },
    {
      num: "08",
      href: "/organizer",
      title: "Create Event",
      desc: "Launch a new EventHub event",
      icon: Plus,
    },
    {
      num: "09",
      href: "/admin/reports",
      title: "Reports & Export",
      desc: "Download attendance & feedback datasets",
      icon: FileBarChart,
    },
    {
      num: "10",
      href: "/admin/audit",
      title: "Audit Log",
      desc: "Searchable history of platform actions",
      icon: Shield,
    },
  ];

  return (
    <EventShell staff={role}>
      <div className="space-y-12">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Admin"
          accent="Dashboard"
          description="Monitor platform health, track event performance, and manage registrations, waitlists, and feedback from one command center."
          action={
            <a
              href={`data:text/csv;charset=utf-8,${csvContent}`}
              download="eventhub-event-analytics.csv"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </a>
          }
        />

        {/* Platform Overview */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            Platform Overview
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stats.map((stat) => (
              <MetricCard key={stat.title} {...stat} />
            ))}
          </div>
        </section>

        {/* Attendance Overview */}
        <section className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Attendance Overview
              </h2>
              <p className="mt-1 text-sm text-muted">
                Checked-in attendees compared with total active attendees.
              </p>
            </div>
            <strong className="font-display text-4xl font-extrabold text-accent">
              {registrationDetailsResult.error ? "—" : `${attendanceRate}%`}
            </strong>
          </div>

          <div
            role="progressbar"
            aria-valuenow={attendanceRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Attendance rate"
            className="h-3 overflow-hidden rounded-full bg-bg"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400 transition-all duration-700"
              style={{
                width: `${registrationDetailsResult.error ? 0 : attendanceRate}%`,
              }}
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              Checked-in:{" "}
              <strong className="text-ink">
                {registrationDetailsResult.error ? "—" : checkedInMembers}
              </strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-700" />
              Active attendees:{" "}
              <strong className="text-ink">
                {registrationDetailsResult.error ? "—" : activeMembers}
              </strong>
            </span>
          </div>
        </section>

        {/* Event-wise Performance */}
        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Event-wise Performance
              </h2>
              <p className="mt-1 text-sm text-muted">
                Compare registrations, attendance, and ratings across events.
              </p>
            </div>
          </div>

          {eventResult.error || registrationDetailsResult.error ? (
            <p className="text-sm text-danger">
              Event performance data is currently unavailable.
            </p>
          ) : eventAnalytics.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              No events available for analytics yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-line bg-bg/70 font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Registrations</th>
                    <th className="px-5 py-3.5">Attendance</th>
                    <th className="px-5 py-3.5">Reviews</th>
                    <th className="px-5 py-3.5">Avg. Rating</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {eventAnalytics.map((event) => (
                    <tr
                      key={event.id}
                      className="transition-colors hover:bg-surface-elevated/60"
                    >
                      <td className="px-5 py-4">
                        <strong className="block font-medium text-ink">
                          {event.title}
                        </strong>
                        <span className="text-xs text-muted">
                          {formatDate(event.starts_at)}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-ink">
                        {event.registrations}
                      </td>
                      <td className="min-w-[160px] px-5 py-4">
                        <div className="flex items-center justify-between text-xs">
                          <strong className="text-ink">
                            {event.attendance}%
                          </strong>
                          <span className="text-muted">
                            {event.checkedIn}/{event.activeMembers}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400"
                            style={{ width: `${event.attendance}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted">{event.reviews}</td>
                      <td className="px-5 py-4">
                        {event.reviews ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-warning">
                            <Star className="h-3.5 w-3.5 fill-warning" />
                            {event.averageRating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            event.published
                              ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                              : "border-line-strong bg-bg text-muted"
                          }`}
                        >
                          {event.published ? "Published" : "Draft"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Popular Events & Feedback Analytics */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Most Popular Events
              </h2>
              <p className="mt-1 text-xs text-muted">
                Ranked by active registrations.
              </p>
            </div>
            {registrationDetailsResult.error ? (
              <p className="text-sm text-danger">Data unavailable.</p>
            ) : popularEvents.length === 0 ? (
              <p className="text-sm text-muted">No event data yet.</p>
            ) : (
              <div className="divide-y divide-line">
                {popularEvents.map((event, index) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <strong className="block truncate text-sm text-ink">
                        <span className="mr-2 font-mono text-accent">
                          0{index + 1}
                        </span>
                        {event.title}
                      </strong>
                      <p className="mt-0.5 text-xs text-muted">
                        {event.registrations} active registrations
                      </p>
                    </div>
                    <span className="rounded-lg border border-line-strong bg-bg px-3 py-1 font-mono text-xs font-bold text-accent">
                      {event.registrations}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Student Satisfaction
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Average {averageFeedbackRating}/5 · {fiveStarPercentage}% five-star
                </p>
              </div>
              <Link
                href="/admin/feedback"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Manage
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {feedbackResult.error ? (
              <p className="text-sm text-danger">
                Feedback analytics unavailable.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-line bg-bg/50 p-3">
                    <p className="font-mono text-[10px] uppercase text-muted">
                      Total
                    </p>
                    <p className="mt-1 font-display text-xl font-bold text-ink">
                      {feedback.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-bg/50 p-3">
                    <p className="font-mono text-[10px] uppercase text-muted">
                      Visible
                    </p>
                    <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                      {visibleFeedback.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-bg/50 p-3">
                    <p className="font-mono text-[10px] uppercase text-muted">
                      Hidden
                    </p>
                    <p className="mt-1 font-display text-xl font-bold text-warning">
                      {hiddenFeedback.length}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {ratingDistribution.map((item) => {
                    const pct = visibleFeedback.length
                      ? Math.round((item.count / visibleFeedback.length) * 100)
                      : 0;
                    return (
                      <div key={item.rating} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-mono text-ink">
                            {item.rating} ★
                          </span>
                          <span className="text-muted">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-bg">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-warning to-accent"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {topRatedEvents.length > 0 && (
                  <div className="border-t border-line pt-4">
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                      Top rated
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {topRatedEvents.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-bg px-3 py-1 text-xs text-ink"
                        >
                          {item.title}
                          <strong className="text-warning">
                            ★ {item.averageRating.toFixed(1)}
                          </strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-ink">
            Quick Actions
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.num}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-accent/45 hover:bg-surface-elevated"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs text-muted">
                        {item.num}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-ink group-hover:text-accent transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted">{item.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-accent" />
            <h2 className="font-display text-2xl font-bold text-ink">
              Recent Activity
            </h2>
          </div>

          {activityResult.error ? (
            <p className="text-sm text-muted">
              Activity history is currently unavailable.
            </p>
          ) : !activityResult.data?.length ? (
            <p className="text-sm text-muted">
              No recent activity has been recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {(activityResult.data as unknown as ActivityRow[]).map((item) => {
                const details =
                  item.details &&
                  typeof item.details === "object" &&
                  !Array.isArray(item.details)
                    ? (item.details as Record<string, unknown>)
                    : {};

                const eventTitle =
                  typeof details.event_title === "string"
                    ? details.event_title
                    : null;

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <div>
                        <strong className="block text-sm text-ink">
                          {readableAction(item.action)}
                        </strong>
                        <p className="text-xs text-muted">
                          {eventTitle ? `${eventTitle} · ` : ""}
                          {item.actor_email || "System"}
                        </p>
                      </div>
                    </div>
                    <time className="font-mono text-[11px] text-muted">
                      {new Date(item.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })}
                    </time>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

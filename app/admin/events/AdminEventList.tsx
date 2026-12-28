"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SwissSelect } from "@/app/components/ui/SwissSelect";
import { EventControls } from "./EventControls";

type AdminEvent = {
  id: string;
  title: string;
  category: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  published: boolean;
  status: string | null;
  created_by: string | null;
  organizer: string;
  organizerRole: string;
  registrationsCount: number;
  checkedIn: number;
};

type Props = {
  events: AdminEvent[];
};

type EventLifecycle =
  | "Upcoming"
  | "Ongoing"
  | "Completed"
  | "Registration closed";

function getLifecycle(event: AdminEvent, now: number): EventLifecycle {
  const start = new Date(event.starts_at).getTime();
  const end = new Date(event.ends_at).getTime();
  const deadline = new Date(event.registration_deadline).getTime();

  if (now > end) return "Completed";
  if (now >= start) return "Ongoing";
  if (now > deadline) return "Registration closed";

  return "Upcoming";
}

function formatDate(value: string) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value)) + " IST"
  );
}

const FILTER_OPTIONS = [
  { value: "all", label: "All events" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Registration closed" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Latest event first" },
  { value: "oldest", label: "Oldest event first" },
];

export function AdminEventList({ events }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...events]
      .filter((event) => {
        const matchesSearch =
          !query ||
          event.title.toLowerCase().includes(query) ||
          event.category.toLowerCase().includes(query) ||
          event.venue.toLowerCase().includes(query) ||
          event.organizer.toLowerCase().includes(query);

        const lifecycle = getLifecycle(event, now);

        const matchesFilter =
          filter === "all" ||
          (filter === "published" && event.published) ||
          (filter === "draft" && !event.published) ||
          (filter === "upcoming" &&
            event.published &&
            lifecycle === "Upcoming") ||
          (filter === "ongoing" &&
            event.published &&
            lifecycle === "Ongoing") ||
          (filter === "completed" &&
            event.published &&
            lifecycle === "Completed") ||
          (filter === "closed" &&
            event.published &&
            lifecycle === "Registration closed");

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        const first = new Date(a.starts_at).getTime();
        const second = new Date(b.starts_at).getTime();
        return sort === "oldest" ? first - second : second - first;
      });
  }, [events, search, filter, sort, now]);

  const hasFilters = Boolean(search || filter !== "all" || sort !== "newest");

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by event, category, venue or organizer..."
            aria-label="Search events"
            className="h-[42px] w-full rounded-xl border border-line-strong bg-bg pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <SwissSelect
            value={filter}
            onChange={setFilter}
            options={FILTER_OPTIONS}
            ariaLabel="Filter events"
            className="sm:w-48"
          />
          <SwissSelect
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            ariaLabel="Sort events"
            className="sm:w-48"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          Showing <strong className="text-ink">{filteredEvents.length}</strong> of{" "}
          <strong className="text-ink">{events.length}</strong> events
        </span>

        {hasFilters && (
          <button
            type="button"
            className="font-semibold text-accent hover:underline"
            onClick={() => {
              setSearch("");
              setFilter("all");
              setSort("newest");
            }}
          >
            Reset filters
          </button>
        )}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-bg p-10 text-center">
          <h3 className="font-display text-lg font-bold text-ink">
            No matching events
          </h3>
          <p className="mt-1 text-sm text-muted">
            Try another search term or change the selected filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((event) => {
            const capacity = Number(event.capacity) || 0;
            const remaining = Math.max(0, capacity - event.registrationsCount);
            const percentage =
              capacity > 0
                ? Math.min(100, Math.round((event.registrationsCount / capacity) * 100))
                : 0;
            const lifecycle = getLifecycle(event, now);
            const deadlinePassed =
              now > new Date(event.registration_deadline).getTime();

            return (
              <article
                key={event.id}
                className="rounded-2xl border border-line bg-bg p-6 space-y-5 transition-colors hover:border-line-strong"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          event.published
                            ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
                            : "border-warning/35 bg-warning/10 text-warning"
                        }`}
                      >
                        {event.published ? "Published" : "Draft"}
                      </span>

                      {event.published && (
                        <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                          {lifecycle}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-xl font-bold text-ink">
                      {event.title}
                    </h3>
                    <p className="text-xs font-medium text-muted">
                      {event.category}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Event date
                    </span>
                    <strong className="text-xs font-semibold text-ink">
                      {formatDate(event.starts_at)}
                    </strong>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Venue
                    </span>
                    <strong className="mt-0.5 block font-semibold text-ink">
                      {event.venue}
                    </strong>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Organizer
                    </span>
                    <strong className="mt-0.5 block truncate font-semibold text-ink">
                      {event.organizer}
                    </strong>
                    <span className="text-[11px] capitalize text-muted">
                      {event.organizerRole}
                    </span>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Registrations
                    </span>
                    <strong className="mt-0.5 block font-mono text-sm font-bold text-ink">
                      {event.registrationsCount} / {capacity}
                    </strong>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Checked-in
                    </span>
                    <strong className="mt-0.5 block font-mono text-sm font-bold text-accent">
                      {event.checkedIn}
                    </strong>
                  </div>
                </div>

                <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-3 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Registration deadline
                    </span>
                    <strong className="mt-0.5 block font-semibold text-ink">
                      {formatDate(event.registration_deadline)}
                    </strong>
                    <span
                      className={`text-[11px] ${
                        deadlinePassed ? "text-danger" : "text-emerald-700"
                      }`}
                    >
                      {deadlinePassed ? "Deadline passed" : "Window open"}
                    </span>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Available seats
                    </span>
                    <strong className="mt-0.5 block font-mono font-bold text-ink">
                      {remaining}
                    </strong>
                    <span className="text-[11px] text-muted">
                      {remaining === 0
                        ? "No seats remaining"
                        : `${remaining} seat${remaining === 1 ? "" : "s"} left`}
                    </span>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                      Event ends
                    </span>
                    <strong className="mt-0.5 block font-semibold text-ink">
                      {formatDate(event.ends_at)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">Capacity usage</span>
                    <strong className="font-mono text-ink">{percentage}%</strong>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                <EventControls
                  eventId={event.id}
                  eventTitle={event.title}
                  published={event.published}
                />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

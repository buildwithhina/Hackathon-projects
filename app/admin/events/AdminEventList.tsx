
"use client";

import { useEffect, useMemo, useState } from "react";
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

export function AdminEventList({ events }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const updateTime = () => setNow(Date.now());

    updateTime();

    const interval = window.setInterval(updateTime, 60_000);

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

  return (
    <>
      <div className="admin-event-toolbar">
        <div className="admin-event-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by event, category, venue or organizer..."
            aria-label="Search events"
          />
        </div>

        <div className="admin-event-filters">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter events"
          >
            <option value="all">All events</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="closed">Registration closed</option>
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort events"
          >
            <option value="newest">Latest event first</option>
            <option value="oldest">Oldest event first</option>
          </select>
        </div>
      </div>

      <div className="admin-event-results">
        <span>
          Showing <strong>{filteredEvents.length}</strong> of{" "}
          <strong>{events.length}</strong> events
        </span>

        {(search || filter !== "all" || sort !== "newest") && (
          <button
            type="button"
            className="admin-clear-filters"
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
        <div className="admin-empty-state">
          <h3>No matching events</h3>
          <p>Try another search term or change the selected filters.</p>
        </div>
      ) : (
        <div className="admin-events-list">
          {filteredEvents.map((event) => {
            const capacity = Number(event.capacity) || 0;
            const remaining = Math.max(
              0,
              capacity - event.registrationsCount
            );

            const percentage =
              capacity > 0
                ? Math.min(
                    100,
                    Math.round(
                      (event.registrationsCount / capacity) * 100
                    )
                  )
                : 0;

            const lifecycle = getLifecycle(event, now);
            const deadlinePassed =
              now > new Date(event.registration_deadline).getTime();

            return (
              <article className="admin-event-card" key={event.id}>
                <div className="admin-event-top">
                  <div>
                    <div className="admin-event-badges">
                      <span
                        className={`admin-status ${
                          event.published ? "published" : "draft"
                        }`}
                      >
                        {event.published ? "Published" : "Draft"}
                      </span>

                      {event.published && (
                        <span
                          className={`admin-lifecycle-status ${lifecycle
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {lifecycle}
                        </span>
                      )}
                    </div>

                    <h3>{event.title}</h3>
                    <p>{event.category}</p>
                  </div>

                  <div className="admin-event-date">
                    <span>Event date</span>
                    <strong>{formatDate(event.starts_at)}</strong>
                  </div>
                </div>

                <div className="admin-event-details">
                  <div>
                    <span>Venue</span>
                    <strong>{event.venue}</strong>
                  </div>

                  <div>
                    <span>Organizer</span>
                    <strong>{event.organizer}</strong>
                    <small>{event.organizerRole}</small>
                  </div>

                  <div>
                    <span>Registrations</span>
                    <strong>
                      {event.registrationsCount} / {capacity}
                    </strong>
                  </div>

                  <div>
                    <span>Checked-in</span>
                    <strong>{event.checkedIn}</strong>
                  </div>
                </div>

                <div className="admin-event-extra-details">
                  <div>
                    <span>Registration deadline</span>
                    <strong>{formatDate(event.registration_deadline)}</strong>
                    <small className={deadlinePassed ? "is-expired" : ""}>
                      {deadlinePassed
                        ? "Deadline passed"
                        : "Registration window open"}
                    </small>
                  </div>

                  <div>
                    <span>Available seats</span>
                    <strong>{remaining}</strong>
                    <small>
                      {remaining === 0
                        ? "No seats remaining"
                        : `${remaining} seat${remaining === 1 ? "" : "s"} left`}
                    </small>
                  </div>

                  <div>
                    <span>Event ends</span>
                    <strong>{formatDate(event.ends_at)}</strong>
                  </div>
                </div>

                <div className="admin-capacity">
                  <div>
                    <span>Capacity usage</span>
                    <strong>{percentage}%</strong>
                  </div>

                  <div className="admin-capacity-track">
                    <div
                      className="admin-capacity-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                <EventControls
                  eventId={event.id}
                  published={event.published}
                />
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

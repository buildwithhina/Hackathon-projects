"use client";

import { useMemo, useState } from "react";
import { EventControls } from "./EventControls";

type AdminEvent = {
  id: string;
  title: string;
  category: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  capacity: number;
  published: boolean;
  organizer: string;
  organizerRole: string;
  registrations: number;
  checkedIn: number;
  percentage: number;
};

type Props = {
  events: AdminEvent[];
};

type StatusFilter =
  | "all"
  | "published"
  | "draft"
  | "upcoming"
  | "live"
  | "completed";

type SortOption =
  | "newest"
  | "oldest"
  | "event-date"
  | "registrations";

function getEventStatus(event: AdminEvent, now: number) {
  if (!event.published) return "draft";

  const start = new Date(event.startsAt).getTime();
  const end = new Date(event.endsAt).getTime();

  if (end <= now) return "completed";
  if (start <= now && end > now) return "live";

  return "upcoming";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value)) + " IST";
}

export function EventList({ events }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");
  const [sortBy, setSortBy] =
    useState<SortOption>("newest");

  const [now] = useState(() => Date.now());

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = events.filter((event) => {
      const matchesSearch =
        !query ||
        event.title.toLowerCase().includes(query) ||
        event.category.toLowerCase().includes(query) ||
        event.venue.toLowerCase().includes(query) ||
        event.organizer.toLowerCase().includes(query);

      const status = getEventStatus(event, now);

      const matchesStatus =
        statusFilter === "all" ||
        statusFilter === status ||
        (statusFilter === "published" && event.published) ||
        (statusFilter === "draft" && !event.published);

      return matchesSearch && matchesStatus;
    });

    return result.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
          );

        case "event-date":
          return (
            new Date(a.startsAt).getTime() -
            new Date(b.startsAt).getTime()
          );

        case "registrations":
          return b.registrations - a.registrations;

        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
      }
    });
  }, [events, search, statusFilter, sortBy, now]);

  const publishedCount = events.filter(
    (event) => event.published
  ).length;

  const draftCount = events.length - publishedCount;

  return (
    <section className="eh-panel admin-events-panel">
      <div className="admin-section-heading">
        <div>
          <h2>All Events</h2>
          <p>
            Search, filter and manage every event on your platform.
          </p>
        </div>

        <span className="admin-results-count">
          {filteredEvents.length} of {events.length} events
        </span>
      </div>

      <div className="admin-event-overview">
        <div>
          <span>Total Events</span>
          <strong>{events.length}</strong>
        </div>

        <div>
          <span>Published</span>
          <strong>{publishedCount}</strong>
        </div>

        <div>
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </div>
      </div>

      <div className="admin-events-toolbar">
        <div className="admin-search-wrapper">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by event, category, venue or organizer..."
            aria-label="Search events"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          aria-label="Filter events by status"
        >
          <option value="all">All Events</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="upcoming">Upcoming</option>
          <option value="live">Live</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={sortBy}
          onChange={(event) =>
            setSortBy(event.target.value as SortOption)
          }
          aria-label="Sort events"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="event-date">Event Date</option>
          <option value="registrations">Most Registrations</option>
        </select>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="admin-empty-state">
          <h3>
            {events.length === 0
              ? "No events created yet"
              : "No matching events"}
          </h3>

          <p>
            {events.length === 0
              ? "Create your first event to get started."
              : "Try changing your search or selected filter."}
          </p>

          {events.length > 0 && (
            <button
              type="button"
              className="eh-button secondary"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setSortBy("newest");
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="admin-events-list">
          {filteredEvents.map((event) => {
            const status = getEventStatus(event, now);

            const statusLabel = {
              draft: "Draft",
              upcoming: "Upcoming",
              live: "Live",
              completed: "Completed",
            }[status];

            return (
              <article
                className="admin-event-card"
                key={event.id}
              >
                <div className="admin-event-top">
                  <div>
                    <span
                      className={`admin-status ${status}`}
                    >
                      {statusLabel}
                    </span>

                    <h3>{event.title}</h3>
                    <p>{event.category}</p>
                  </div>

                  <div className="admin-event-date">
                    <span>Event date</span>
                    <strong>{formatDate(event.startsAt)}</strong>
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
                      {event.registrations} / {event.capacity}
                    </strong>
                  </div>

                  <div>
                    <span>Checked-in</span>
                    <strong>{event.checkedIn}</strong>
                  </div>
                </div>

                <div className="admin-capacity">
                  <div>
                    <span>Capacity usage</span>
                    <strong>{event.percentage}%</strong>
                  </div>

                  <div className="admin-capacity-track">
                    <div
                      className="admin-capacity-fill"
                      style={{
                        width: `${event.percentage}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="admin-event-extra">
                  <span>
                    <strong>Ends:</strong>{" "}
                    {formatDate(event.endsAt)}
                  </span>

                  <span>
                    <strong>Created by:</strong>{" "}
                    {event.organizer}
                  </span>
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
    </section>
  );
}
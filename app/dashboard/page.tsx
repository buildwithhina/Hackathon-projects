
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { eventDate, eventFields } from "@/lib/events";
import { EventShell } from "@/app/components/EventShell";

export default function Dashboard({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <p>Loading events...</p>
        </EventShell>
      }
    >
      <Events searchParams={searchParams} />
    </Suspense>
  );
}

async function Events({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const params = await searchParams;
  const past = params.view === "past";

  const supabase = await createClient();
  const now = new Date();

  const query = supabase
    .from("events")
    .select(eventFields)
    .eq("published", true);

  const [result, staff, auth] = await Promise.all([
    (
      past
        ? query.lt("ends_at", now.toISOString())
        : query.gte("ends_at", now.toISOString())
    ).order("starts_at", { ascending: !past }),

    supabase
      .from("eventhub_staff")
      .select("role")
      .maybeSingle(),

    supabase.auth.getUser(),
  ]);

  const user = auth.data.user;
  const events = result.data ?? [];

  const name =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "there";

  const categories = new Set(
    events.map((event) => event.category)
  ).size;

  return (
    <EventShell
      staff={staff.data?.role}
      signedIn={Boolean(user)}
    >
      <section className="eh-dashboard-hero">
        <div className="eh-dashboard-hero-content">
          <span className="eh-eyebrow">
            YOUR CAMPUS. YOUR COMMUNITY.
          </span>

          <h1>
            Discover something
            <br />
            <span>worth showing up for.</span>
          </h1>

          <p>
            Welcome back, {name}! Explore campus events,
            connect with people and make every opportunity count.
          </p>

          <div className="eh-hero-actions">
            <a href="#events" className="eh-button">
              Explore events <span>↗</span>
            </a>

            <Link
              href="/my-registrations"
              className="eh-button secondary"
            >
              My registrations
            </Link>
          </div>
        </div>

        <div className="eh-dashboard-decoration" aria-hidden="true">
          <div className="eh-decoration-circle">
            <span>✳</span>
          </div>
          <div className="eh-decoration-label">
            DISCOVER · CONNECT · GROW
          </div>
        </div>
      </section>

      <section className="eh-dashboard-stats">
        <article className="eh-stat-card">
          <span className="eh-stat-icon">✳</span>
          <div>
            <p>Events available</p>
            <h2>{events.length}</h2>
          </div>
          <span className="eh-stat-caption">
            {past ? "Past events" : "Published events"}
          </span>
        </article>

        <article className="eh-stat-card">
          <span className="eh-stat-icon violet-icon">◈</span>
          <div>
            <p>Categories</p>
            <h2>{categories}</h2>
          </div>
          <span className="eh-stat-caption">
            Different interests
          </span>
        </article>

        <article className="eh-stat-card">
          <span className="eh-stat-icon peach-icon">↗</span>
          <div>
            <p>Schedule</p>
            <h2>{past ? "Past" : "Live"}</h2>
          </div>
          <span className="eh-stat-caption">
            {past ? "Previous experiences" : "Upcoming opportunities"}
          </span>
        </article>
      </section>

      <section id="events" className="eh-events-section">
        <div className="eh-section-head">
          <div>
            <span className="eh-eyebrow">WHAT'S HAPPENING</span>
            <h2>
              {past ? "Past events" : "Explore events"}
            </h2>
            <p>
              {past
                ? "Take a look at events that have already happened."
                : "Find workshops, competitions and experiences waiting for you."}
            </p>
          </div>

          <nav className="eh-tabs" aria-label="Event schedule">
            <Link
              href="/dashboard"
              aria-current={!past ? "page" : undefined}
            >
              Upcoming
            </Link>

            <Link
              href="/dashboard?view=past"
              aria-current={past ? "page" : undefined}
            >
              Past
            </Link>
          </nav>
        </div>

        {result.error ? (
          <p className="eh-notice" role="alert">
            Events couldn't load. Refresh the page to try again.
          </p>
        ) : !events.length ? (
          <div className="eh-empty-state">
            <span>✳</span>
            <h3>No {past ? "past" : "upcoming"} events yet</h3>
            <p>
              {past
                ? "Completed events will appear here."
                : "New opportunities will appear here as soon as they are published."}
            </p>
          </div>
        ) : (
          <div className="eh-grid">
            {events.map((event, index) => {
              const closed =
                past ||
                Date.parse(event.registration_deadline) <=
                  now.getTime();

              const artClasses = [
                "mint",
                "violet",
                "peach",
              ];

              const symbols = ["✳", "◈", "✴"];

              return (
                <article className="eh-card eh-modern-card" key={event.id}>
                  <div
                    className={`eh-art ${artClasses[index % 3]} eh-modern-art`}
                    aria-hidden="true"
                  >
                    <span>{symbols[index % 3]}</span>
                    <small>EVENTHUB / CAMPUS</small>
                  </div>

                  <div className="eh-card-body">
                    <div className="eh-card-topline">
                      <p className="eh-category">
                        {event.category}
                      </p>

                      <span
                        className={
                          closed
                            ? "eh-event-status closed"
                            : "eh-event-status open"
                        }
                      >
                        {closed ? "Closed" : "Registration open"}
                      </span>
                    </div>

                    <h3>{event.title}</h3>

                    <p className="eh-event-description">
                      {event.description}
                    </p>

                    <div className="eh-meta">
                      <span>◷ {eventDate(event.starts_at)}</span>
                      <span>⌖ {event.venue}</span>
                    </div>

                    <Link
                      className={
                        closed
                          ? "eh-button secondary eh-card-button"
                          : "eh-button eh-card-button"
                      }
                      href={`/register?event=${event.id}`}
                    >
                      {closed ? "View details" : "Register now"}
                      <span>↗</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="eh-dashboard-footer">
        <span>EVENTHUB</span>
        <p>Discover opportunities. Create experiences.</p>
      </footer>
    </EventShell>
  );
}

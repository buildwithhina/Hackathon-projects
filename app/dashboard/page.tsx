import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Code2,
  Compass,
  HelpCircle,
  Layers,
  Music2,
  Search,
  Sparkles,
  Trophy,
  Cpu,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { eventDate, eventFields } from "@/lib/events";
import { EventShell } from "@/app/components/EventShell";
import { EventCard } from "@/app/components/ui/EventCard";
import { StatCard } from "@/app/components/ui/StatCard";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import {
  HeroEntrance,
  StaggerContainer,
  StaggerItem,
} from "@/app/components/ui/MotionPrimitives";

function getEventImage(category: string, title: string) {
  const value = `${category} ${title}`.toLowerCase();

  if (/tech|ai|coding|hackathon|software|computer|program/.test(value)) {
    return "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1000&q=85";
  }

  if (/music|concert|singing|dance|dj|cultural/.test(value)) {
    return "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1000&q=85";
  }

  if (/sport|football|cricket|game|fitness/.test(value)) {
    return "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1000&q=85";
  }

  if (/workshop|seminar|learning|education|training/.test(value)) {
    return "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1000&q=85";
  }

  if (/business|startup|entrepreneur|network|pitch/.test(value)) {
    return "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1000&q=85";
  }

  if (/art|design|creative|painting|photography/.test(value)) {
    return "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1000&q=85";
  }

  return "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&q=85";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-10 animate-pulse">
      <div className="h-64 rounded-3xl border border-line bg-surface" />
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="h-36 rounded-2xl border border-line bg-surface" />
        <div className="h-36 rounded-2xl border border-line bg-surface" />
        <div className="h-36 rounded-2xl border border-line bg-surface" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="h-96 rounded-2xl border border-line bg-surface" />
        <div className="h-96 rounded-2xl border border-line bg-surface" />
        <div className="h-96 rounded-2xl border border-line bg-surface" />
      </div>
    </div>
  );
}

const categoryFilters = [
  { key: "all", label: "All events", icon: null },
  { key: "hackathons", label: "Hackathons", icon: Code2 },
  { key: "competitions", label: "Competitions", icon: Trophy },
  { key: "workshops", label: "Workshops", icon: BookOpen },
  { key: "quizzes", label: "Quizzes", icon: HelpCircle },
  { key: "tech", label: "Tech", icon: Cpu },
  { key: "cultural", label: "Cultural", icon: Music2 },
];

function buildDashboardHref({
  past,
  type,
  q,
  sort,
}: {
  past: boolean;
  type: string;
  q: string;
  sort: string;
}) {
  const qs = new URLSearchParams();
  if (past) qs.set("view", "past");
  if (type && type !== "all") qs.set("type", type);
  if (q) qs.set("q", q);
  if (sort && sort !== "soonest") qs.set("sort", sort);
  const str = qs.toString();
  return str ? `/dashboard?${str}` : "/dashboard";
}

export default function Dashboard({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <DashboardSkeleton />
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
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const past = params.view === "past";
  const type = typeof params.type === "string" ? params.type : "all";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const sort = typeof params.sort === "string" ? params.sort : "soonest";

  const supabase = await createClient();
  const now = new Date();
  const nowISO = now.toISOString();

  const query = supabase
    .from("events")
    .select(eventFields)
    .eq("published", true);

  const [result, auth] = await Promise.all([
    (past
      ? query.lt("ends_at", nowISO)
      : query.gte("ends_at", nowISO)
    ).order("starts_at", { ascending: !past }),

    supabase.auth.getUser(),
  ]);

  if (result.error) {
    console.error("Dashboard events lookup failed:", result.error.message);
  }

  if (auth.error) {
    console.error("Dashboard authentication lookup failed:", auth.error.message);
  }

  const user = auth.data.user;
  const events = result.data ?? [];
  const eventIds = events.map((event) => event.id);

  const staffPromise = user
    ? supabase
        .from("eventhub_staff")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle()
    : Promise.resolve(null);

  const feedbackPromise =
    eventIds.length > 0
      ? supabase
          .from("event_feedback")
          .select("event_id, rating")
          .in("event_id", eventIds)
          .eq("status", "visible")
      : Promise.resolve(null);

  const [staffResult, feedbackResult] = await Promise.all([
    staffPromise,
    feedbackPromise,
  ]);

  let staffRole: string | undefined;
  if (staffResult?.error) {
    console.error("Staff role lookup failed:", staffResult.error.message);
  } else {
    staffRole = staffResult?.data?.role;
  }

  const feedbackData = feedbackResult?.data ?? [];
  if (feedbackResult?.error) {
    console.error("Event feedback lookup failed:", feedbackResult.error.message);
  }

  const feedbackSummary = new Map<
    string,
    { total: number; count: number; average: number }
  >();

  for (const feedback of feedbackData) {
    const existing = feedbackSummary.get(feedback.event_id) ?? {
      total: 0,
      count: 0,
      average: 0,
    };
    existing.total += feedback.rating;
    existing.count += 1;
    existing.average = existing.total / existing.count;
    feedbackSummary.set(feedback.event_id, existing);
  }

  const needle = q.toLowerCase();

  // Apply category + search filters
  const filteredEvents = events
    .filter((event) => {
      const searchable = [
        event.category,
        event.title,
        event.description,
        event.venue,
      ]
        .join(" ")
        .toLowerCase();

      if (needle && !searchable.includes(needle)) {
        return false;
      }

      if (type === "hackathons") return /hackathon/.test(searchable);
      if (type === "competitions") {
        return /competition|contest|challenge|olympiad|pitch/.test(searchable);
      }
      if (type === "workshops") {
        return /workshop|seminar|bootcamp|training|session/.test(searchable);
      }
      if (type === "quizzes") return /quiz|trivia/.test(searchable);
      if (type === "tech") {
        return /tech|ai|coding|software|web|cloud|meetup|developer/.test(
          searchable
        );
      }
      if (type === "cultural") {
        return /cultural|music|dance|art|fest|concert|drama/.test(searchable);
      }

      return true;
    })
    .sort((a, b) => {
      if (sort === "latest") {
        return Date.parse(b.starts_at) - Date.parse(a.starts_at);
      }
      if (sort === "rated") {
        const ra = feedbackSummary.get(a.id)?.average ?? 0;
        const rb = feedbackSummary.get(b.id)?.average ?? 0;
        return rb - ra;
      }
      return Date.parse(a.starts_at) - Date.parse(b.starts_at);
    });

  const name =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "there";

  const categories = new Set(events.map((event) => event.category)).size;

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="space-y-12">
        {/* HERO BANNER */}
        <HeroEntrance>
          <section className="relative overflow-hidden rounded-2xl border border-ink/15 bg-surface p-8 sm:p-12">
            <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,#000,transparent_75%)]" />

            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  Opportunities Hub
                </span>

                <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                  Discover something{" "}
                  <span className="text-accent">worth showing up for.</span>
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
                  Welcome back,{" "}
                  <span className="font-semibold text-ink">{name}</span>.
                  Explore hackathons, competitions, workshops, and quizzes —
                  register solo or as a squad.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#events"
                    className="group inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-bg transition-all hover:bg-accent-hover hover:shadow-[0_12px_28px_-10px_rgba(10,10,10,0.08)]"
                  >
                    Browse opportunities
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                  <Link
                    href="/my-registrations"
                    className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface/80 px-5 py-3 text-sm font-semibold text-ink backdrop-blur-sm transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    My registrations
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-line bg-bg/60 px-4 py-3 text-sm font-semibold text-muted transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    <Trophy className="h-4 w-4 text-warning" />
                    Leaderboard
                  </Link>
                </div>
              </div>

              <div className="hidden items-center gap-4 lg:flex">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border border-dashed border-accent/40 bg-accent/5 text-accent">
                  <Compass className="h-12 w-12 stroke-[1.5]" />
                </div>
              </div>
            </div>
          </section>
        </HeroEntrance>

        {/* STATS BENTO ROW */}
        <section className="grid gap-5 sm:grid-cols-3">
          <StatCard
            icon={<Sparkles className="h-5 w-5" />}
            label="Matching events"
            value={filteredEvents.length}
            caption={past ? "Past archive" : "Published"}
            tone="accent"
          />
          <StatCard
            icon={<Layers className="h-5 w-5" />}
            label="Categories"
            value={categories}
            caption="Tracks"
            tone="emerald"
          />
          <StatCard
            icon={<CalendarClock className="h-5 w-5" />}
            label="Schedule"
            value={past ? "Past" : "Live"}
            caption={past ? "Completed" : "Upcoming"}
            tone="amber"
          />
        </section>

        {/* EVENTS SECTION */}
        <section id="events" className="space-y-7">
          <SectionHeader
            eyebrow="What's happening"
            title={past ? "Past" : "Explore"}
            accent="opportunities"
            description={
              past
                ? "Look back at campus events that have already concluded."
                : "Search, filter, and sort live hackathons, competitions, workshops, and meetups."
            }
            action={
              <nav
                aria-label="Event schedule"
                className="inline-flex rounded-xl border border-line bg-surface p-1"
              >
                <Link
                  href={buildDashboardHref({ past: false, type, q, sort })}
                  aria-current={!past ? "page" : undefined}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    !past ? "bg-accent text-bg" : "text-muted hover:text-ink"
                  }`}
                >
                  Upcoming
                </Link>
                <Link
                  href={buildDashboardHref({ past: true, type, q, sort })}
                  aria-current={past ? "page" : undefined}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    past ? "bg-accent text-bg" : "text-muted hover:text-ink"
                  }`}
                >
                  Past
                </Link>
              </nav>
            }
          />

          {/* Search & Sort Bar */}
          <form
            method="GET"
            action="/dashboard"
            className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:flex-row sm:items-center"
          >
            {past && <input type="hidden" name="view" value="past" />}
            {type !== "all" && <input type="hidden" name="type" value={type} />}

            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search hackathons, workshops, venues, topics..."
                className="w-full rounded-xl border border-line-strong bg-bg py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <select
              name="sort"
              defaultValue={sort}
              aria-label="Sort events"
              className="rounded-xl border border-line-strong bg-bg px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="soonest">Sort: Soonest first</option>
              <option value="latest">Sort: Latest first</option>
              <option value="rated">Sort: Highest rated</option>
            </select>

            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-bg transition-colors hover:bg-accent-hover"
            >
              Search
            </button>
          </form>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {categoryFilters.map((cat) => {
              const Icon = cat.icon;
              const active = type === cat.key;
              return (
                <Link
                  key={cat.key}
                  href={buildDashboardHref({ past, type: cat.key, q, sort })}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {cat.label}
                </Link>
              );
            })}
          </div>

          {result.error ? (
            <div
              role="alert"
              className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger"
            >
              Events couldn&apos;t load. Refresh the page to try again.
            </div>
          ) : !filteredEvents.length ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-bold text-ink">
                No matching events found
              </h3>
              <p className="mt-2 max-w-sm text-sm text-muted">
                {q || type !== "all"
                  ? "Try clearing your search query or switching to another category."
                  : past
                    ? "Completed events will appear here once they wrap up."
                    : "New opportunities will show up here as soon as organizers publish them."}
              </p>
              {(q || type !== "all") && (
                <Link
                  href={past ? "/dashboard?view=past" : "/dashboard"}
                  className="mt-6 rounded-xl border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
                >
                  Clear filters
                </Link>
              )}
            </div>
          ) : (
            <StaggerContainer className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredEvents.map((event) => {
                const closed =
                  past ||
                  Date.parse(event.registration_deadline) <= now.getTime();
                const closingSoon =
                  !closed &&
                  Date.parse(event.registration_deadline) - now.getTime() <
                    72 * 60 * 60 * 1000;
                const summary = feedbackSummary.get(event.id);

                return (
                  <StaggerItem key={event.id}>
                    <EventCard
                      id={event.id}
                      title={event.title}
                      category={event.category}
                      description={event.description}
                      venue={event.venue}
                      dateLabel={eventDate(event.starts_at)}
                      image={getEventImage(event.category, event.title)}
                      closed={closed}
                      closingSoon={closingSoon}
                      capacity={event.capacity}
                      rating={
                        summary
                          ? { average: summary.average, count: summary.count }
                          : undefined
                      }
                    />
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </section>

        {/* FOOTER */}
        <footer className="flex flex-col items-center justify-between gap-2 border-t border-line pt-8 text-xs text-muted sm:flex-row">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-ink">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            EventHub
          </span>
          <p>Discover opportunities. Build teams. Showcase achievements.</p>
        </footer>
      </div>
    </EventShell>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  Cpu,
  HelpCircle,
  Music2,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { eventDate, eventFields } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { LazyEventGrid } from "@/app/components/ui/LazyEventGrid";

export const dynamic = "force-dynamic";

function getEventImage(category: string, title: string) {
  const value = `${category} ${title}`.toLowerCase();
  if (/tech|ai|coding|hackathon|software|computer|program/.test(value)) {
    return "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1000&q=85";
  }
  if (/music|concert|singing|dance|dj|cultural/.test(value)) {
    return "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1000&q=85";
  }
  if (/workshop|seminar|learning|education|training/.test(value)) {
    return "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1000&q=85";
  }
  if (/business|startup|entrepreneur|network|pitch/.test(value)) {
    return "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1000&q=85";
  }
  return "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&q=85";
}

const categoryFilters = [
  { key: "all", label: "All", icon: null },
  { key: "hackathons", label: "Hackathons", icon: Code2 },
  { key: "competitions", label: "Competitions", icon: Trophy },
  { key: "workshops", label: "Workshops", icon: BookOpen },
  { key: "quizzes", label: "Quizzes", icon: HelpCircle },
  { key: "tech", label: "Tech", icon: Cpu },
  { key: "cultural", label: "Cultural", icon: Music2 },
];

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
        </EventShell>
      }
    >
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const type = typeof params.type === "string" ? params.type : "all";
  const q = typeof params.q === "string" ? params.q.trim() : "";

  const supabase = await createClient();
  const now = new Date();

  const [{ data: events, error }, { data: authData }] = await Promise.all([
    supabase
      .from("events")
      .select(eventFields)
      .eq("published", true)
      .order("starts_at", { ascending: true }),
    supabase.auth.getUser(),
  ]);

  const user = authData.user;
  const eventIds = (events ?? []).map((e) => e.id);
  const { data: bannerRows } =
    eventIds.length > 0
      ? await supabase.from("events").select("id, banner_url").in("id", eventIds)
      : { data: null };
  const bannerMap = new Map<string, string>();
  for (const row of bannerRows ?? []) {
    const safe = safeHttpUrl(row.banner_url ?? "");
    if (safe) bannerMap.set(row.id, safe);
  }

  let staffRole: string | undefined;
  if (user) {
    const { data: staff } = await supabase
      .from("eventhub_staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    staffRole = staff?.role;
  }

  const needle = q.toLowerCase();
  const filtered = (events ?? []).filter((event) => {
    const searchable = `${event.category} ${event.title} ${event.description} ${event.venue}`.toLowerCase();
    if (needle && !searchable.includes(needle)) return false;
    if (type === "hackathons") return /hackathon/.test(searchable);
    if (type === "competitions") return /competition|contest|challenge|pitch/.test(searchable);
    if (type === "workshops") return /workshop|seminar|training|session/.test(searchable);
    if (type === "quizzes") return /quiz|trivia/.test(searchable);
    if (type === "tech") return /tech|ai|coding|software|meetup|developer/.test(searchable);
    if (type === "cultural") return /cultural|music|dance|art|fest/.test(searchable);
    return true;
  });

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Public Discovery"
          title="Explore"
          accent="opportunities"
          description="Browse hackathons, competitions, workshops, and meetups — no account required to explore."
          action={
            <Link
              href={user ? "/dashboard" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
            >
              {user ? "Go to Dashboard" : "Create Account"}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />

        <form
          method="GET"
          action="/explore"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:flex-row"
        >
          {type !== "all" && <input type="hidden" name="type" value={type} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search events, hackathons, venues..."
              className="w-full rounded-xl border border-line-strong bg-bg py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categoryFilters.map((cat) => {
            const Icon = cat.icon;
            const active = type === cat.key;
            const href =
              cat.key === "all"
                ? q
                  ? `/explore?q=${encodeURIComponent(q)}`
                  : "/explore"
                : `/explore?type=${cat.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

            return (
              <Link
                key={cat.key}
                href={href}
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

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger"
          >
            Could not load events right now. Please refresh.
          </div>
        ) : !filtered.length ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <Sparkles className="h-8 w-8 text-accent" />
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">
              No opportunities found
            </h2>
            <p className="mt-2 text-sm text-muted">
              Try another keyword or clear your category filter.
            </p>
          </div>
        ) : (
          <LazyEventGrid
            batchSize={6}
            events={filtered.map((event) => {
              const closed =
                Date.parse(event.registration_deadline) <= now.getTime();
              const closingSoon =
                !closed &&
                Date.parse(event.registration_deadline) - now.getTime() <
                  72 * 60 * 60 * 1000;

              return {
                id: event.id,
                title: event.title,
                category: event.category,
                description: event.description,
                venue: event.venue,
                dateLabel: eventDate(event.starts_at),
                image:
                  bannerMap.get(event.id) ||
                  getEventImage(event.category, event.title),
                closed,
                closingSoon,
                capacity: event.capacity,
              };
            })}
          />
        )}
      </div>
    </EventShell>
  );
}

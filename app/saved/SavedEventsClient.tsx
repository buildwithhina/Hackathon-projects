"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Bookmark, Sparkles } from "lucide-react";
import { EventCard } from "@/app/components/ui/EventCard";

type EventItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  starts_at: string;
  registration_deadline: string;
  capacity: number;
  image: string;
  dateLabel: string;
};

const emptySubscribe = () => () => {};

function getSavedSnapshot(): string {
  try {
    return window.localStorage.getItem("eventhub_saved_events") || "[]";
  } catch {
    return "[]";
  }
}

export function SavedEventsClient({
  events,
  serverSavedIds = [],
}: {
  events: EventItem[];
  serverSavedIds?: string[];
}) {
  const raw = useSyncExternalStore(
    emptySubscribe,
    getSavedSnapshot,
    () => "[]"
  );
  const [now] = useState(() => Date.now());

  let localIds: string[] = [];
  try {
    localIds = JSON.parse(raw) as string[];
  } catch {
    localIds = [];
  }

  const savedIds = [...new Set([...serverSavedIds, ...localIds])];

  const savedEvents = events
    .filter((event) => savedIds.includes(event.id))
    .sort(
      (a, b) =>
        Date.parse(a.registration_deadline) -
        Date.parse(b.registration_deadline)
    );

  if (savedEvents.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
          <Bookmark className="h-6 w-6" />
        </div>
        <h2 className="mt-5 font-display text-2xl font-bold text-ink">
          No saved events yet
        </h2>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Click the Save button on any event detail page to track its deadline here.
        </p>
        <Link
          href="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
        >
          <Sparkles className="h-4 w-4" />
          Explore events
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {savedEvents.map((event) => {
        const closed = Date.parse(event.registration_deadline) <= now;
        const closingSoon =
          !closed &&
          Date.parse(event.registration_deadline) - now < 72 * 60 * 60 * 1000;
        return (
          <EventCard
            key={event.id}
            id={event.id}
            title={event.title}
            category={event.category}
            description={event.description}
            venue={event.venue}
            dateLabel={event.dateLabel}
            image={event.image}
            closed={closed}
            closingSoon={closingSoon}
            capacity={event.capacity}
          />
        );
      })}
    </div>
  );
}

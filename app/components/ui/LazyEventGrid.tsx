"use client";

import { useEffect, useRef, useState } from "react";
import { EventCard, type EventCardProps } from "@/app/components/ui/EventCard";

/**
 * Progressive scroll batching for event grids:
 * renders an initial batch immediately, then appends more as the user scrolls.
 */
export function LazyEventGrid({
  events,
  batchSize = 6,
}: {
  events: EventCardProps[];
  batchSize?: number;
}) {
  const [count, setCount] = useState(batchSize);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasMore = count < events.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCount((prev) => Math.min(events.length, prev + batchSize));
        }
      },
      { rootMargin: "240px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, events.length, batchSize]);

  const visibleEvents = events.slice(0, count);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleEvents.map((event) => (
          <EventCard key={event.id} {...event} />
        ))}
      </div>

      {hasMore && (
        <div ref={sentinelRef} className="flex flex-col items-center gap-3 py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Loading more events ({visibleEvents.length}/{events.length})
          </p>
        </div>
      )}
    </div>
  );
}

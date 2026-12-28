import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  Flame,
  MapPin,
  Star,
  Users,
} from "lucide-react";

export interface EventCardProps {
  id: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  dateLabel: string;
  image: string;
  closed: boolean;
  closingSoon?: boolean;
  capacity?: number;
  rating?: {
    average: number;
    count: number;
  };
}

export function EventCard({
  id,
  title,
  category,
  description,
  venue,
  dateLabel,
  image,
  closed,
  closingSoon = false,
  capacity,
  rating,
}: EventCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1.5 hover:border-accent/40 hover:shadow-[0_24px_60px_-24px_rgba(10,10,10,0.08)]">
      {/* Image Header */}
      <Link
        href={`/events/${id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-elevated"
      >
        <Image
          src={image}
          alt={`${category} event: ${title}`}
          fill
          unoptimized
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-bg/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur-md">
            {category}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur-md ${
              closed
                ? "border-line-strong bg-bg/75 text-muted"
                : closingSoon
                  ? "border-warning/45 bg-warning/20 text-warning"
                  : "border-accent/40 bg-accent/15 text-accent"
            }`}
          >
            {!closed && !closingSoon && (
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            )}
            {closingSoon && <Flame className="h-3 w-3" />}
            {closed ? "Closed" : closingSoon ? "Closing soon" : "Open"}
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <Link href={`/events/${id}`}>
          <h3 className="font-display text-xl font-bold tracking-tight text-ink transition-colors group-hover:text-accent">
            {title}
          </h3>
        </Link>

        {/* Rating & Capacity */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div
            className="flex items-center gap-1.5"
            aria-label={
              rating
                ? `Rated ${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews`
                : "No reviews yet"
            }
          >
            {rating ? (
              <>
                <div className="flex items-center gap-0.5 text-warning">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < Math.round(rating.average)
                          ? "fill-warning text-warning"
                          : "text-line-strong"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold text-ink">
                  {rating.average.toFixed(1)}
                </span>
                <span className="text-muted">({rating.count})</span>
              </>
            ) : (
              <span className="font-mono text-[11px] text-muted/80">
                No reviews yet
              </span>
            )}
          </div>

          {typeof capacity === "number" && capacity > 0 && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted">
              <Users className="h-3 w-3 text-accent/70" />
              {capacity} seats
            </span>
          )}
        </div>

        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
          {description}
        </p>

        {/* Metadata */}
        <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-accent/80" />
            <span className="truncate">{dateLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-accent/80" />
            <span className="truncate">{venue}</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            href={`/events/${id}`}
            className="inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
          >
            Details
          </Link>
          <Link
            href={`/register?event=${id}`}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-bold transition-all duration-200 ${
              closed
                ? "border border-line-strong bg-surface text-muted"
                : "bg-accent text-bg hover:bg-accent-hover"
            }`}
          >
            <span>{closed ? "Closed" : "Register"}</span>
            {!closed && <ArrowUpRight className="h-3.5 w-3.5" />}
          </Link>
        </div>
      </div>
    </article>
  );
}

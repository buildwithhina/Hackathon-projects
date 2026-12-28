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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-bg transition-all duration-200 hover:-translate-y-1 hover:border-ink hover:shadow-[8px_8px_0px_0px_rgba(10,10,10,0.06)]">
      {/* Top Swiss red accent rule on hover */}
      <div className="absolute inset-x-0 top-0 z-10 h-[3px] bg-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

      {/* Image Header */}
      <Link
        href={`/events/${id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden border-b border-line bg-surface"
      >
        <Image
          src={image}
          alt={`${category} event: ${title}`}
          fill
          loading="lazy"
          unoptimized
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
          <span className="rounded-md border border-ink/15 bg-white/92 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink backdrop-blur-sm">
            {category}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] backdrop-blur-sm ${
              closed
                ? "border-line-strong bg-white/92 text-muted"
                : closingSoon
                  ? "border-amber-600/30 bg-amber-50/95 text-amber-800"
                  : "border-accent/30 bg-white/95 text-accent"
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
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <Link href={`/events/${id}`}>
          <h3 className="font-display text-xl font-black tracking-[-0.025em] text-ink transition-colors group-hover:text-accent">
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
                <span className="tabular-nums font-bold text-ink">
                  {rating.average.toFixed(1)}
                </span>
                <span className="text-muted">({rating.count})</span>
              </>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted/80">
                No reviews yet
              </span>
            )}
          </div>

          {typeof capacity === "number" && capacity > 0 && (
            <span className="tabular-nums inline-flex items-center gap-1 font-mono text-[10px] font-medium text-muted">
              <Users className="h-3 w-3 text-accent" />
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
            <Calendar className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="truncate font-medium text-ink/85">{dateLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="truncate">{venue}</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            href={`/events/${id}`}
            className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-xs font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            Details
          </Link>
          <Link
            href={`/register?event=${id}`}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2.5 text-xs font-bold transition-colors ${
              closed
                ? "border border-line bg-surface text-muted"
                : "bg-accent text-white hover:bg-accent-hover"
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

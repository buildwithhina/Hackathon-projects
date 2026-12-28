"use client";

import { CalendarPlus, ExternalLink } from "lucide-react";

function formatCalDate(iso: string) {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function CalendarButton({
  title,
  description,
  venue,
  startsAt,
  endsAt,
}: {
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  endsAt: string;
}) {
  const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title
  )}&dates=${formatCalDate(startsAt)}/${formatCalDate(endsAt)}&details=${encodeURIComponent(
    description.slice(0, 400)
  )}&location=${encodeURIComponent(venue)}`;

function escapeIcsText(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r?\n|\r/g, " ");
}

  function downloadIcs() {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//EventHub//Campus Events//EN",
      "BEGIN:VEVENT",
      `DTSTART:${formatCalDate(startsAt)}`,
      `DTEND:${formatCalDate(endsAt)}`,
      `SUMMARY:${escapeIcsText(title)}`,
      `DESCRIPTION:${escapeIcsText(description.slice(0, 300))}`,
      `LOCATION:${escapeIcsText(venue)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <a
        href={gcalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        Google Cal
      </a>
      <button
        type="button"
        onClick={downloadIcs}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
      >
        <CalendarPlus className="h-3.5 w-3.5" />
        .ICS File
      </button>
    </div>
  );
}

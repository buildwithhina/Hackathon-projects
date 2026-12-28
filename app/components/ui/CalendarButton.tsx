"use client";

import { CalendarPlus } from "lucide-react";

function formatIcsDate(iso: string) {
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
  function downloadIcs() {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//EventHub//Campus Events//EN",
      "BEGIN:VEVENT",
      `DTSTART:${formatIcsDate(startsAt)}`,
      `DTEND:${formatIcsDate(endsAt)}`,
      `SUMMARY:${title.replace(/\n/g, " ")}`,
      `DESCRIPTION:${description.slice(0, 300).replace(/\n/g, " ")}`,
      `LOCATION:${venue.replace(/\n/g, " ")}`,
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
    <button
      type="button"
      onClick={downloadIcs}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
    >
      <CalendarPlus className="h-3.5 w-3.5" />
      Add to Calendar (.ics)
    </button>
  );
}

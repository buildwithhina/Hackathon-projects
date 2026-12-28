"use client";

import { startTransition, useActionState } from "react";
import { saveEvent } from "@/app/organizer/actions";

type Event = {
  id: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  published: boolean;
};

function localTime(value?: string) {
  if (!value) return "";
  return new Date(Date.parse(value) + 330 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}

function datePart(value?: string) {
  return value ? localTime(value).slice(0, 10) : "";
}

function timeParts(value?: string) {
  if (!value) {
    return { hour: "", minute: "", period: "AM" };
  }

  const time = localTime(value).slice(11, 16);
  const [hours, minutes] = time.split(":").map(Number);

  return {
    hour: String(hours % 12 || 12),
    minute: String(minutes).padStart(2, "0"),
    period: hours >= 12 ? "PM" : "AM",
  };
}

function combineDateTime(form: FormData, field: string) {
  const date = String(form.get(`${field}Date`) ?? "");
  const hour = Number(form.get(`${field}Hour`));
  const minute = Number(form.get(`${field}Minute`));
  const period = String(form.get(`${field}Period`) ?? "");

  if (
    !date ||
    !Number.isInteger(hour) ||
    hour < 1 ||
    hour > 12 ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > 59 ||
    !["AM", "PM"].includes(period)
  ) {
    return "";
  }

  let hours = hour % 12;
  if (period === "PM") hours += 12;

  return `${date}T${String(hours).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

function DateTimeField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value?: string;
}) {
  const parts = timeParts(value);

  return (
    <div className="rounded-2xl border border-line bg-bg/40 p-4 space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">{label}</span>
        <input
          type="date"
          name={`${name}Date`}
          required
          defaultValue={datePart(value)}
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-3 gap-2.5">
        <label className="block space-y-1">
          <span className="text-[11px] text-muted">Hour</span>
          <input
            type="number"
            name={`${name}Hour`}
            min={1}
            max={12}
            placeholder="HH"
            required
            defaultValue={parts.hour}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] text-muted">Min</span>
          <input
            type="number"
            name={`${name}Minute`}
            min={0}
            max={59}
            placeholder="MM"
            required
            defaultValue={parts.minute}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] text-muted">AM/PM</span>
          <select
            name={`${name}Period`}
            defaultValue={parts.period}
            required
            className={inputClass}
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </label>
      </div>
    </div>
  );
}

export function EventForm({ event }: { event?: Event }) {
  const [message, action, pending] = useActionState(
    saveEvent.bind(null, event?.id ?? null),
    ""
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        form.set("starts", combineDateTime(form, "starts"));
        form.set("ends", combineDateTime(form, "ends"));
        form.set("deadline", combineDateTime(form, "deadline"));
        startTransition(() => action(form));
      }}
    >
      <fieldset disabled={pending} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Event name</span>
            <input
              name="title"
              required
              maxLength={120}
              defaultValue={event?.title}
              placeholder="e.g. Campus AI Hackathon 2026"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Category</span>
            <input
              name="category"
              required
              maxLength={60}
              defaultValue={event?.category}
              placeholder="e.g. Hackathon, Workshop"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Venue</span>
            <input
              name="venue"
              required
              maxLength={160}
              defaultValue={event?.venue}
              placeholder="e.g. Main Auditorium"
              className={inputClass}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              Attendee capacity
            </span>
            <input
              name="capacity"
              type="number"
              min={1}
              max={2147483647}
              required
              defaultValue={event?.capacity}
              placeholder="150"
              className={inputClass}
            />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <DateTimeField
            label="Starts (IST)"
            name="starts"
            value={event?.starts_at}
          />
          <DateTimeField
            label="Ends (IST)"
            name="ends"
            value={event?.ends_at}
          />
          <DateTimeField
            label="Registration deadline (IST)"
            name="deadline"
            value={event?.registration_deadline}
          />
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Description</span>
          <textarea
            name="description"
            required
            rows={4}
            maxLength={2000}
            defaultValue={event?.description}
            placeholder="Share event highlights, eligibility, prizes, and schedule..."
            className={inputClass}
          />
        </label>

        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            name="published"
            defaultChecked={event?.published}
            className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
          />
          Published on the event dashboard
        </label>

        {message && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs ${
              message === "Event saved."
                ? "border-emerald-600/25 bg-emerald-50 text-emerald-800"
                : "border-warning/35 bg-warning/10 text-warning"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex items-center rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-bg transition-all hover:bg-accent-hover disabled:opacity-55"
        >
          {pending
            ? "Saving..."
            : event
              ? "Save changes"
              : "Create event"}
        </button>
      </fieldset>
    </form>
  );
}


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

  return new Date(
    Date.parse(value) + 330 * 60 * 1000
  ).toISOString().slice(0, 16);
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

  if (period === "PM") {
    hours += 12;
  }

  return `${date}T${String(hours).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")}`;
}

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
    <div className="eh-datetime-field">
      <label>
        {label}
        <input
          type="date"
          name={`${name}Date`}
          required
          defaultValue={datePart(value)}
        />
      </label>

      <div className="eh-time-row">
        <label>
          Hour
          <input
            type="number"
            name={`${name}Hour`}
            min={1}
            max={12}
            placeholder="HH"
            required
            defaultValue={parts.hour}
          />
        </label>

        <label>
          Minute
          <input
            type="number"
            name={`${name}Minute`}
            min={0}
            max={59}
            placeholder="MM"
            required
            defaultValue={parts.minute}
          />
        </label>

        <label>
          AM / PM
          <select
            name={`${name}Period`}
            defaultValue={parts.period}
            required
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
      className="eh-form"
      onSubmit={(e) => {
        e.preventDefault();

        const form = new FormData(e.currentTarget);

        form.set("starts", combineDateTime(form, "starts"));
        form.set("ends", combineDateTime(form, "ends"));
        form.set("deadline", combineDateTime(form, "deadline"));

        startTransition(() => action(form));
      }}
    >
      <fieldset disabled={pending}>
        <div className="eh-fields">
          <label>
            Event name
            <input
              name="title"
              required
              maxLength={120}
              defaultValue={event?.title}
            />
          </label>

          <label>
            Category
            <input
              name="category"
              required
              maxLength={60}
              defaultValue={event?.category}
            />
          </label>

          <label>
            Venue
            <input
              name="venue"
              required
              maxLength={160}
              defaultValue={event?.venue}
            />
          </label>

          <label>
            Attendee capacity
            <input
              name="capacity"
              type="number"
              min={1}
              max={2147483647}
              required
              defaultValue={event?.capacity}
            />
          </label>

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

        <label>
          Description
          <textarea
            name="description"
            required
            rows={3}
            maxLength={2000}
            defaultValue={event?.description}
          />
        </label>

        <label className="eh-check">
          <input
            type="checkbox"
            name="published"
            defaultChecked={event?.published}
          />
          Published on the event dashboard
        </label>

        {message && (
          <p
            className={`eh-notice ${
              message === "Event saved." ? "success" : ""
            }`}
            role="status"
          >
            {message}
          </p>
        )}

        <button type="submit" className="eh-button">
          {pending
            ? "Saving…"
            : event
              ? "Save changes"
              : "Create event"}
        </button>
      </fieldset>
    </form>
  );
}

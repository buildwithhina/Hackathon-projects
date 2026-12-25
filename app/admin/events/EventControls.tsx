
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  deleteEvent,
  setEventPublished,
} from "@/app/admin/actions";

type Props = {
  eventId: string;
  published: boolean;
};

export function EventControls({ eventId, published }: Props) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function togglePublish() {
    setMessage("");

    startTransition(async () => {
      const result = await setEventPublished(eventId, !published);
      setMessage(result.message);
    });
  }

  function removeEvent() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event? Events with registrations or certificates cannot be deleted."
    );

    if (!confirmed) return;

    setMessage("");

    startTransition(async () => {
      const result = await deleteEvent(eventId);
      setMessage(result.message);
    });
  }

  return (
    <div className="admin-event-controls">
      <Link
        href={`/organizer?event=${eventId}`}
        className="eh-button secondary"
      >
        Edit
      </Link>

      <button
        type="button"
        className="eh-button secondary"
        onClick={togglePublish}
        disabled={pending}
      >
        {pending
          ? "Please wait..."
          : published
            ? "Unpublish"
            : "Publish"}
      </button>

      <button
        type="button"
        className="eh-button admin-delete-button"
        onClick={removeEvent}
        disabled={pending}
      >
        Delete
      </button>

      {message && (
        <p className="admin-action-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

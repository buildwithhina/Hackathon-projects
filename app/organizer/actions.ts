
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyEventRegistrants } from "@/lib/notifications";

export async function saveEvent(
  id: string | null,
  _: string,
  form: FormData
) {
  const { supabase, user } = await requireStaff(true);

  const read = (key: string) =>
    String(form.get(key) ?? "").trim();

  function date(key: string) {
    const value = read(key);

    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      ? Date.parse(value + ":00+05:30")
      : NaN;
  }

  const starts = date("starts");
  const ends = date("ends");
  const deadline = date("deadline");
  const capacity = Number(read("capacity"));

  if (
    ![starts, ends, deadline].every(Number.isFinite) ||
    ends <= starts ||
    deadline > starts
  ) {
    return "Set an end time after the start and a registration deadline at or before the start.";
  }

  if (
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    capacity > 2147483647
  ) {
    return "Enter a valid attendee capacity.";
  }

  if (id && !uuid.test(id)) {
    return "Choose an existing event.";
  }

  const title = read("title");
  const category = read("category");
  const description = read("description");
  const venue = read("venue");

  if (!title || !category || !description || !venue) {
    return "Complete all event details before saving.";
  }

  const published = read("published") === "on";
  const previousEventResult = id
  ? await supabase
      .from("events")
      .select(
        "title,category,description,venue,starts_at,ends_at,registration_deadline,capacity,published"
      )
      .eq("id", id)
      .maybeSingle()
  : null;

const previousEvent = previousEventResult?.data ?? null;

  const event = {
    title,
    category,
    description,
    venue,
    capacity,
    starts_at: new Date(starts).toISOString(),
    ends_at: new Date(ends).toISOString(),
    registration_deadline: new Date(deadline).toISOString(),
    published,
    status: published ? "published" : "draft",
  };

  const query = id
    ? supabase
        .from("events")
        .update(event)
        .eq("id", id)
    : supabase
        .from("events")
        .insert({
          ...event,
          created_by: user.id,
        });

  const { data, error } = await query
    .select("id")
    .single();

  if (error?.message === "CAPACITY_BELOW_BOOKINGS") {
    return "Capacity can't be lower than the current number of booked seats.";
  }

  if (error) {
    console.error("Save event error:", error);
    return "Couldn't save this event. Check its details and try again.";
  }

  // Record event creation or update in admin activity history.
  try {
    const admin = createAdminClient();

    const { error: activityError } = await admin
      .from("audit_logs")
      .insert({
        event_id: data.id,
        actor_id: user.id,
        actor_email: user.email ?? "Unknown",
        action: id ? "event_updated" : "event_created",
        target_type: "event",
        target_id: data.id,
        details: {
          event_title: title,
          published,
          category,
        },
      });

    if (activityError) {
      console.error(
        "Event activity logging failed:",
        activityError
      );
    }
  } catch (activityError) {
    console.error(
      "Event activity logging failed:",
      activityError
    );
  }
  // Notify registered users when meaningful event details change.
if (id && previousEvent) {
  const changed =
    previousEvent.title !== title ||
    previousEvent.category !== category ||
    previousEvent.description !== description ||
    previousEvent.venue !== venue ||
    new Date(previousEvent.starts_at).getTime() !==
  new Date(event.starts_at).getTime()||
    previousEvent.ends_at !== event.ends_at ||
    previousEvent.registration_deadline !== event.registration_deadline ||
    previousEvent.capacity !== capacity ||
    previousEvent.published !== published;

  if (changed) {
    await notifyEventRegistrants({
      eventId: data.id,
      title: previousEvent.published && !published
        ? "Event availability changed"
        : "Event details updated",
      message: previousEvent.published && !published
        ? `${title} is no longer published on EventHub. Please contact the organizer for further information.`
        : `Important details for ${title} have been updated. Please review the latest event information.`,
      type: previousEvent.published && !published
        ? "warning"
        : "event",
    });
  }
}
  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/register");
  revalidatePath("/admin");
  revalidatePath("/admin/events");

  if (!id) {
    redirect(`/organizer?event=${data.id}`);
  }

  return "Event saved.";
}

export async function issueCertificates(
  eventId: string,
  _: string,
  form: FormData
) {
  const { supabase } = await requireStaff(true);
    void _;
  void form;

  if (!uuid.test(eventId)) {
    return "Choose a valid event.";
  }

  const { data, error } = await supabase.rpc(
    "issue_event_certificates",
    {
      p_event_id: eventId,
    }
  );

  if (error) {
    if (error.message.includes("EVENT_NOT_COMPLETED")) {
      return "Certificates can only be issued after the event ends.";
    }

    if (error.message.includes("NOT_AUTHORIZED")) {
      return "You are not authorized to issue certificates.";
    }

    console.error("Issue certificates error:", error);

    return "Could not issue certificates. Please try again.";
  }

  revalidatePath("/organizer");
  revalidatePath("/my-achievements");

  return data > 0
    ? `Successfully issued ${data} certificate(s)!`
    : "No new certificates issued. Check attendance or previously issued certificates.";
}

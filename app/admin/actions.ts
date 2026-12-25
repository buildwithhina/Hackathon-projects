"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

export type AdminActionResult = {
  success: boolean;
  message: string;
};

async function getAdminActor() {
  const { role, user } = await requireStaff();

  if (role !== "admin") return null;

  return user;
}

async function recordActivity(input: {
  eventId: string;
  actorId: string;
  actorEmail: string;
  action: string;
  details: Record<string, unknown>;
}) {
  try {
    const admin = createAdminClient();

    const { error } = await admin.from("audit_logs").insert({
      event_id: input.eventId,
      actor_id: input.actorId,
      actor_email: input.actorEmail,
      action: input.action,
      target_type: "event",
      target_id: input.eventId,
      details: input.details,
    });

    if (error) {
      console.error("Admin activity logging failed:", error);
    }
  } catch (error) {
    console.error("Admin activity logging failed:", error);
  }
}

export async function setEventPublished(
  eventId: string,
  published: boolean
): Promise<AdminActionResult> {
  const actor = await getAdminActor();

  if (!actor) {
    return {
      success: false,
      message: "You are not authorized to manage events.",
    };
  }

  if (!uuid.test(eventId)) {
    return {
      success: false,
      message: "Invalid event selected.",
    };
  }

  const admin = createAdminClient();

  const { data: event, error: readError } = await admin
    .from("events")
    .select("id,title,published")
    .eq("id", eventId)
    .maybeSingle();

  if (readError || !event) {
    return {
      success: false,
      message: "Could not find this event.",
    };
  }

  const { error } = await admin
    .from("events")
    .update({
      published,
      status: published ? "published" : "draft",
    })
    .eq("id", eventId);

  if (error) {
    console.error("Event publish error:", error);

    return {
      success: false,
      message: "Could not update event status.",
    };
  }

  await recordActivity({
    eventId,
    actorId: actor.id,
    actorEmail: actor.email ?? "Unknown",
    action: published ? "event_published" : "event_unpublished",
    details: {
      event_title: event.title,
      previous_status: event.published ? "published" : "draft",
      new_status: published ? "published" : "draft",
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/register");

  return {
    success: true,
    message: published
      ? "Event published successfully."
      : "Event unpublished successfully.",
  };
}

export async function deleteEvent(
  eventId: string
): Promise<AdminActionResult> {
  const actor = await getAdminActor();

  if (!actor) {
    return {
      success: false,
      message: "You are not authorized to delete events.",
    };
  }

  if (!uuid.test(eventId)) {
    return {
      success: false,
      message: "Invalid event selected.",
    };
  }

  const admin = createAdminClient();

  const { data: event, error: eventError } = await admin
    .from("events")
    .select("id,title")
    .eq("id", eventId)
    .maybeSingle();

  if (eventError || !event) {
    return {
      success: false,
      message: "Could not find this event.",
    };
  }

  const [registrations, members, certificates] = await Promise.all([
    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId),

    admin
      .from("team_members")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId),

    admin
      .from("certificates")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId),
  ]);

  if (registrations.error || members.error || certificates.error) {
    console.error(
      "Event deletion check failed:",
      registrations.error || members.error || certificates.error
    );

    return {
      success: false,
      message: "Could not verify event records. Please try again.",
    };
  }

  const linkedRecords =
    (registrations.count ?? 0) +
    (members.count ?? 0) +
    (certificates.count ?? 0);

  if (linkedRecords > 0) {
    return {
      success: false,
      message:
        "This event has registrations, attendees or certificates. Unpublish it instead to protect existing records.",
    };
  }

  const { error } = await admin
    .from("events")
    .delete()
    .eq("id", eventId);

  if (error) {
    console.error("Event deletion error:", error);

    return {
      success: false,
      message: "Could not delete this event.",
    };
  }

  await recordActivity({
    eventId,
    actorId: actor.id,
    actorEmail: actor.email ?? "Unknown",
    action: "event_deleted",
    details: {
      event_title: event.title,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath("/organizer");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: "Event deleted successfully.",
  };
}
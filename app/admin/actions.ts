
"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyEventRegistrants } from "@/lib/notifications";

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
  eventId: string | null;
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

  if (event.published === published) {
    return {
      success: true,
      message: published
        ? "Event is already published."
        : "Event is already unpublished.",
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

  if (!published && event.published) {
    await notifyEventRegistrants({
      eventId,
      title: "Event availability changed",
      message: `${event.title} is no longer published on EventHub. Please contact the organizer for further information.`,
      type: "warning",
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/register");
  revalidatePath("/notifications");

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

  const { data: event } = await admin
    .from("events")
    .select("id,title")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) {
    return {
      success: false,
      message: "This event no longer exists.",
    };
  }

  const { count: regCount } = await admin
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .in("status", ["active", "pending"]);

  if ((regCount ?? 0) > 0) {
    await notifyEventRegistrants({
      eventId,
      title: "Event cancelled",
      message: `${event.title} has been cancelled and removed by an administrator.`,
      type: "warning",
      link: "/dashboard",
    });
  }

  const { error } = await admin
    .from("events")
    .delete()
    .eq("id", eventId);

  if (error) {
    console.error("Event deletion error:", error);

    return {
      success: false,
      message: "Could not delete this event. Please try again.",
    };
  }

  await recordActivity({
    eventId: null,
    actorId: actor.id,
    actorEmail: actor.email ?? "Unknown",
    action: "event_deleted",
    details: {
      deleted_event_id: eventId,
      event_title: event.title,
      registrations_deleted: regCount ?? 0,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/explore");
  revalidatePath("/check-in");
  revalidatePath("/check-in/live");

  return {
    success: true,
    message:
      (regCount ?? 0) > 0
        ? `Event deleted and ${regCount} registrant(s) notified.`
        : "Event deleted successfully. Its audit history has been preserved.",
  };
}

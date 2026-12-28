import { createAdminClient } from "@/lib/supabase/admin";

type EventNotification = {
  eventId: string;
  title: string;
  message: string;
  type?: "info" | "success" | "warning" | "event";
  link?: string;
  includePending?: boolean;
};

export async function notifyEventRegistrants({
  eventId,
  title,
  message,
  type = "event",
  link = "/my-registrations",
  includePending = false,
}: EventNotification) {
  const admin = createAdminClient();

  const statuses = includePending ? ["active", "pending"] : ["active"];

  const { data: registrations, error: registrationError } =
    await admin
      .from("registrations")
      .select("user_id")
      .eq("event_id", eventId)
      .in("status", statuses)
      .not("user_id", "is", null);

  if (registrationError) {
    console.error(
      "Could not find event registrants for notification:",
      registrationError
    );
    return;
  }

  const userIds = [
    ...new Set(
      (registrations ?? [])
        .map((registration) => registration.user_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  if (!userIds.length) return;

  const { error } = await admin.from("notifications").insert(
    userIds.map((userId) => ({
      user_id: userId,
      title,
      message,
      type,
      link,
    }))
  );

  if (error) {
    console.error("Event notification creation failed:", error);
  }
}

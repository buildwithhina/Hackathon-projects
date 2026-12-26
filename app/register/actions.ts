
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

function getMembers(form: FormData) {
  const names = form.getAll("name").map((value) => String(value).trim());
  const emails = form
    .getAll("email")
    .map((value) => String(value).trim().toLowerCase());

  if (!names.length || names.length > 20 || names.length !== emails.length) {
    throw new Error("Add between 1 and 20 valid attendees.");
  }

  if (names.some((name) => name.length < 2 || name.length > 100)) {
    throw new Error("Each attendee name must be between 2 and 100 characters.");
  }

  if (
    emails.some(
      (email) =>
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
  ) {
    throw new Error("Please enter valid email addresses.");
  }

  if (new Set(emails).size !== emails.length) {
    throw new Error("The same email cannot be added more than once.");
  }

  return names.map((name, index) => ({
    name,
    email: emails[index],
  }));
}

export async function registerTeam(
  eventId: string,
  _previousState: string,
  form: FormData
): Promise<string> {
  const { supabase, user } = await requireStudent();

  if (!uuid.test(eventId)) return "Please choose a valid event.";

  const team = String(form.get("team") ?? "").trim();

  if (!team || team.length > 100) {
    return "Enter a team name (maximum 100 characters).";
  }

  let members;

  try {
    members = getMembers(form);
  } catch (error) {
    return error instanceof Error ? error.message : "Invalid attendee details.";
  }

  const { data: event } = await supabase
    .from("events")
    .select("title")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) return "This event is no longer available.";

  const { data, error } = await supabase.rpc("register_event", {
    p_event: eventId,
    p_team: team,
    p_members: members,
    p_is_team: members.length > 1,
    p_leader_phone: null,
  });

  if (error) {
    const message = error.message.toUpperCase();

    if (message.includes("ALREADY_REGISTERED")) {
      return "You already have an active registration for this event.";
    }
    if (message.includes("DUPLICATE_MEMBER")) {
      return "One or more attendees are already registered.";
    }
    if (message.includes("EVENT_FULL")) {
      return "This event is full. You can join the waitlist instead.";
    }
    if (message.includes("REGISTRATION_CLOSED")) {
      return "Registration for this event is closed.";
    }

    console.error("Registration error:", error);
    return "Registration failed. Please try again.";
  }

  const admin = createAdminClient();

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: "Registration confirmed!",
      message: `Your registration for ${event.title} is confirmed.`,
      type: "success",
      link: "/my-registrations",
    });

  if (notificationError) {
    console.error("Registration notification error:", notificationError);
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    event_id: eventId,
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "registration_created",
    target_type: "registration",
    target_id: data,
    details: {
      event_title: event.title,
      team_name: team,
      attendee_count: members.length,
    },
  });

  if (auditError) console.error("Registration audit error:", auditError);

  revalidatePath("/admin");
  revalidatePath("/admin/registrations");

  redirect(`/my-registrations?registration=${data}`);
}

export async function joinWaitlist(
  eventId: string,
  _previousState: string,
  form: FormData
): Promise<string> {
  const { supabase } = await requireStudent();

  if (!uuid.test(eventId)) return "Please choose a valid event.";

  const team = String(form.get("team") ?? "").trim();

  if (!team || team.length > 100) {
    return "Enter a team name (maximum 100 characters).";
  }

  let members;

  try {
    members = getMembers(form);
  } catch (error) {
    return error instanceof Error ? error.message : "Invalid attendee details.";
  }

  const { error } = await supabase.rpc("join_event_waitlist", {
    p_event: eventId,
    p_team: team,
    p_members: members,
    p_is_team: members.length > 1,
    p_leader_phone: null,
  });

  if (error) {
    const message = error.message.toUpperCase();

    if (message.includes("ALREADY_REGISTERED")) {
      return "You already have an active registration for this event.";
    }
    if (message.includes("ALREADY_WAITLISTED")) {
      return "You are already on the waitlist for this event.";
    }
    if (message.includes("REGISTRATION_CLOSED")) {
      return "Registration for this event is closed.";
    }

    console.error("Waitlist error:", error);
    return "Could not join the waitlist. Please try again.";
  }

  revalidatePath("/my-registrations");
  revalidatePath("/admin/waitlist");

  redirect("/my-registrations?waitlisted=1");
}

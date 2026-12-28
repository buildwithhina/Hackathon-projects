"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/security";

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

  // Enforce participation type & min/max team size server-side
  const { data: rules } = await supabase
    .from("events")
    .select("participation_type,min_team_size,max_team_size")
    .eq("id", eventId)
    .maybeSingle();

  if (rules) {
    if (rules.participation_type === "solo" && members.length > 1) {
      return "This event accepts individual (solo) registrations only.";
    }
    const minSize = Math.max(1, Number(rules.min_team_size) || 1);
    const maxSize = Math.min(20, Math.max(minSize, Number(rules.max_team_size) || 20));
    if (members.length < minSize) {
      return `Please add at least ${minSize} team members for this event.`;
    }
    if (members.length > maxSize) {
      return `This event allows a maximum of ${maxSize} team members.`;
    }
  }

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

    if (message.includes("WAITLIST_ACTIVE")) {
      return "A waitlist is active for this event. Please join the waitlist instead.";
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

  if (!data) return "Registration could not be confirmed. Please try again.";

  const admin = createAdminClient();

  // Check if this event requires admin/organizer approval before confirmation
  const { data: approvalRow } = await admin
    .from("events")
    .select("require_approval")
    .eq("id", eventId)
    .maybeSingle();
  const needsApproval = Boolean(approvalRow?.require_approval);

  if (needsApproval) {
    await Promise.all([
      admin
        .from("registrations")
        .update({ status: "pending" })
        .eq("id", data),
      admin
        .from("team_members")
        .update({ status: "pending" })
        .eq("registration_id", data),
    ]);
  }

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: needsApproval
        ? "Registration submitted (Pending approval)"
        : "Registration confirmed!",
      message: needsApproval
        ? `Your registration for ${event.title} is waiting for admin/organizer approval. Your QR pass will unlock once approved.`
        : `Your registration for ${event.title} is confirmed.`,
      type: needsApproval ? "info" : "success",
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

  if (user.email) {
    const safeTeam = escapeHtml(team);
    const safeTitle = escapeHtml(event.title);
    await sendEmail({
      to: user.email,
      subject: needsApproval
        ? `Registration received (Pending approval) — ${event.title}`
        : `Registration confirmed — ${event.title}`,
      html: needsApproval
        ? `<p>Hi there,</p><p>Your team <strong>${safeTeam}</strong> has been submitted for <strong>${safeTitle}</strong> and is awaiting organizer/admin approval.</p><p>Your QR pass will unlock automatically once approved.</p>`
        : `<p>Hi there,</p><p>Your team <strong>${safeTeam}</strong> is confirmed for <strong>${safeTitle}</strong>.</p><p>View your QR pass anytime in EventHub → My Registrations.</p>`,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/registrations");
  revalidatePath("/my-registrations");

  redirect(`/my-registrations?registration=${data}`);
}

export async function joinWaitlist(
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

  // Enforce participation type & min/max team size server-side for waitlist too
  const { data: wlRules } = await supabase
    .from("events")
    .select("participation_type,min_team_size,max_team_size")
    .eq("id", eventId)
    .maybeSingle();

  if (wlRules) {
    if (wlRules.participation_type === "solo" && members.length > 1) {
      return "This event accepts individual (solo) registrations only.";
    }
    const minSize = Math.max(1, Number(wlRules.min_team_size) || 1);
    const maxSize = Math.min(20, Math.max(minSize, Number(wlRules.max_team_size) || 20));
    if (members.length < minSize) {
      return `Please add at least ${minSize} team members for this event.`;
    }
    if (members.length > maxSize) {
      return `This event allows a maximum of ${maxSize} team members.`;
    }
  }

  const { data, error } = await supabase.rpc("join_event_waitlist", {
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

    if (message.includes("SEATS_AVAILABLE")) {
      return "Seats are available and no waitlist is active. Please use the regular registration form.";
    }

    if (message.includes("DUPLICATE_MEMBER")) {
      return "One or more attendees have duplicate email addresses.";
    }

    if (message.includes("REGISTRATION_CLOSED")) {
      return "Registration for this event is closed.";
    }

    console.error("Waitlist error:", error);
    return "Could not join the waitlist. Please try again.";
  }

  if (!data) return "Your waitlist entry could not be confirmed. Please try again.";

  const admin = createAdminClient();

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: "You've joined the waitlist!",
      message: `Your team has been added to the waitlist for ${event.title}. We'll notify you if seats become available.`,
      type: "info",
      link: "/my-registrations",
    });

  if (notificationError) {
    console.error("Waitlist notification error:", notificationError);
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    event_id: eventId,
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "waitlist_joined",
    target_type: "waitlist",
    target_id: data,
    details: {
      event_title: event.title,
      team_name: team,
      attendee_count: members.length,
    },
  });

  if (auditError) console.error("Waitlist audit error:", auditError);

    revalidatePath("/my-registrations");
  revalidatePath("/admin");
  revalidatePath("/admin/waitlist");

  redirect("/my-registrations?waitlisted=1");
}

"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { normalizeRelation, requireStudent, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

export async function cancelRegistration(registrationId: string) {
  const { supabase, user } = await requireStudent("/my-registrations");

  if (!uuid.test(registrationId)) {
    redirect("/my-registrations?error=invalid");
  }

  const { data: registration, error: lookupError } = await supabase
    .from("registrations")
    .select("id,event_id,team_name,status,events(title)")
    .eq("id", registrationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError || !registration) {
    redirect("/my-registrations?error=notfound");
  }

  if (registration.status !== "active" && registration.status !== "pending") {
    redirect("/my-registrations?error=inactive");
  }

  const { error } = await supabase.rpc("cancel_event_registration", {
    p_registration: registrationId,
  });

  if (error) {
    const message = error.message.toUpperCase();

    if (
      message.includes("CANCELLATION_CLOSED") ||
      message.includes("EVENT_STARTED")
    ) {
      redirect("/my-registrations?error=started");
    }

    if (message.includes("ALREADY_CHECKED_IN")) {
      redirect("/my-registrations?error=checkedin");
    }

    if (
      message.includes("REGISTRATION_NOT_FOUND") ||
      message.includes("NOT_FOUND")
    ) {
      redirect("/my-registrations?error=notfound");
    }

    if (
      message.includes("REGISTRATION_NOT_ACTIVE") ||
      message.includes("NOT_ACTIVE")
    ) {
      redirect("/my-registrations?error=inactive");
    }

    if (message.includes("AUTH_REQUIRED")) {
      redirect("/login");
    }

    console.error("Cancellation error:", error);
    redirect("/my-registrations?error=failed");
  }

  const admin = createAdminClient();
  const event = normalizeRelation(
    registration.events as unknown as { title: string } | { title: string }[] | null
  );

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: "Registration cancelled",
      message: `Your registration for ${
        event?.title ?? "the event"
      } has been cancelled.`,
      type: "info",
      link: "/my-registrations",
    });

  if (notificationError) {
    console.error(
      "Cancellation notification error:",
      notificationError
    );
  }

  revalidatePath("/my-registrations");
  revalidatePath("/admin");
  revalidatePath("/admin/registrations");
  revalidatePath("/admin/waitlist");
  revalidatePath("/notifications");

  redirect("/my-registrations?cancelled=1");
}

export async function withdrawFromWaitlist(waitlistId: string) {
  const { user } = await requireStudent("/my-registrations");

  if (!uuid.test(waitlistId)) {
    redirect("/my-registrations?waitlistError=invalid");
  }

  const admin = createAdminClient();

  const { data: entry, error: lookupError } = await admin
    .from("event_waitlist")
    .select("id,event_id,team_name,status,events(title)")
    .eq("id", waitlistId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError || !entry) {
    redirect("/my-registrations?waitlistError=notfound");
  }

  if (entry.status !== "waiting") {
    redirect("/my-registrations?waitlistError=inactive");
  }

  const { data: updated, error: updateError } = await admin
    .from("event_waitlist")
    .update({
      status: "cancelled",
      processed_at: new Date().toISOString(),
    })
    .eq("id", waitlistId)
    .eq("user_id", user.id)
    .eq("status", "waiting")
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    console.error("Waitlist withdrawal error:", updateError);
    redirect("/my-registrations?waitlistError=failed");
  }

  const event = normalizeRelation(
    entry.events as unknown as { title: string } | { title: string }[] | null
  );

  const eventTitle = event?.title ?? "the event";

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: "Waitlist withdrawal successful",
      message: `You have withdrawn from the waitlist for ${eventTitle}.`,
      type: "info",
      link: "/my-registrations",
    });

  if (notificationError) {
    console.error(
      "Waitlist withdrawal notification error:",
      notificationError
    );
  }

  const { error: auditError } = await admin
    .from("audit_logs")
    .insert({
      actor_email: user.email ?? null,
      action: "waitlist_cancelled",
      target_type: "waitlist",
      target_id: entry.id,
      details: {
        event_id: entry.event_id,
        event_title: eventTitle,
        team_name: entry.team_name,
      },
    });

  if (auditError) {
    console.error("Waitlist withdrawal audit error:", auditError);
  }

  revalidatePath("/my-registrations");
  revalidatePath("/admin");
  revalidatePath("/admin/waitlist");
  revalidatePath("/notifications");

  redirect("/my-registrations?waitlistCancelled=1");
}

export async function generateTeamInviteCode(
  registrationId: string
): Promise<{ code?: string; error?: string }> {
  const { user } = await requireStudent("/my-registrations");
  if (!uuid.test(registrationId)) return { error: "Invalid registration." };

  const admin = createAdminClient();
  const { data: reg } = await admin
    .from("registrations")
    .select("id,user_id,status,invite_code")
    .eq("id", registrationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!reg) return { error: "Registration not found." };
  if (reg.status !== "active" && reg.status !== "pending") {
    return { error: "Invite codes are only available for active or pending teams." };
  }
  if (reg.invite_code) {
    return { code: reg.invite_code };
  }

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  for (let attempt = 0; attempt < 5; attempt++) {
    const bytes = randomBytes(6);
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
    const code = `EH-${suffix}`;

    const { error } = await admin
      .from("registrations")
      .update({ invite_code: code })
      .eq("id", registrationId)
      .eq("user_id", user.id);

    if (!error) {
      revalidatePath("/my-registrations");
      return { code };
    }

    if (error.code === "23505") {
      continue;
    }

    return {
      error: error.message.includes("column")
        ? "Run supabase/migrations/15_features_suite.sql to enable invite codes."
        : "Could not create invite code. Try again.",
    };
  }

  return { error: "Could not generate a unique code. Please try again." };
}

export async function joinTeamWithCode(
  _prev: string,
  formData: FormData
): Promise<string> {
  const { supabase, user } = await requireStudent("/my-registrations");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const name =
    String(formData.get("name") ?? "").trim() ||
    String(user.user_metadata?.full_name ?? "").trim() ||
    (user.email?.split("@")[0] ?? "Teammate");

  if (!code) return "Enter a team invite code.";

  const { data, error } = await supabase.rpc("join_team_by_invite", {
    p_code: code,
    p_name: name.slice(0, 100),
    p_email: user.email ?? "",
  });

  if (error) {
    const msg = error.message.toUpperCase();
    if (msg.includes("CODE_NOT_FOUND")) return "Invite code not found.";
    if (msg.includes("TEAM_FULL")) return "This team is already full.";
    if (msg.includes("EVENT_FULL")) return "This event has reached capacity.";
    if (msg.includes("ALREADY_MEMBER")) return "You are already on a team for this event.";
    if (msg.includes("REGISTRATION_CLOSED")) return "Registration deadline has passed.";
    if (msg.includes("SCHEMA CACHE") || msg.includes("FUNCTION")) {
      return "Run supabase/migrations/15_features_suite.sql to enable team invite joins.";
    }
    return "Could not join team. Check the code and try again.";
  }

  revalidatePath("/my-registrations");
  return data ? "Joined team successfully!" : "Could not join team.";
}


"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";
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

  if (registration.status !== "active") {
    redirect("/my-registrations?error=inactive");
  }

  const { error } = await supabase.rpc("cancel_event_registration", {
    p_registration: registrationId,
  });

  if (error) {
    const message = error.message.toUpperCase();

    if (message.includes("EVENT_STARTED")) {
      redirect("/my-registrations?error=started");
    }
    if (message.includes("ALREADY_CHECKED_IN")) {
      redirect("/my-registrations?error=checkedin");
    }
    if (message.includes("NOT_FOUND")) {
      redirect("/my-registrations?error=notfound");
    }

    console.error("Cancellation error:", error);
    redirect("/my-registrations?error=failed");
  }

  const admin = createAdminClient();

  const event = registration.events as unknown as { title: string } | null;

  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: user.id,
      title: "Registration cancelled",
      message: `Your registration for ${event?.title ?? "the event"} has been cancelled.`,
      type: "info",
      link: "/my-registrations",
    });

  if (notificationError) {
    console.error("Cancellation notification error:", notificationError);
  }

  revalidatePath("/my-registrations");
  revalidatePath("/admin");
  revalidatePath("/admin/registrations");
  revalidatePath("/admin/waitlist");

  redirect("/my-registrations?cancelled=1");
}

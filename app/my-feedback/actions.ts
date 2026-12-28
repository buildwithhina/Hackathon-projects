
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { normalizeRelation, requireStudent, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

function getProfileName(user: {
  user_metadata?: Record<string, unknown>;
}) {
  const metadata = user.user_metadata ?? {};

  const name =
    typeof metadata.full_name === "string"
      ? metadata.full_name.trim()
      : typeof metadata.name === "string"
        ? metadata.name.trim()
        : "";

  return name;
}

function validateReview(formData: FormData) {
  const rating = Number(formData.get("rating"));
  const review = String(formData.get("review") ?? "").trim();
  const showName = formData.get("show_name") === "on";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    redirect("/my-feedback?error=rating");
  }

  if (review.length < 10 || review.length > 1000) {
    redirect("/my-feedback?error=review");
  }

  return { rating, review, showName };
}

async function verifyFeedbackEligibility(
  registrationId: string,
  userId: string
) {
  const admin = createAdminClient();

  const { data: registration, error } = await admin
    .from("registrations")
    .select("id,event_id,status,events(title,ends_at)")
    .eq("id", registrationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !registration || registration.status !== "active") {
    redirect("/my-feedback?error=ineligible");
  }

  const event = normalizeRelation(
    registration.events as unknown as
    | { title: string; ends_at: string }
    | { title: string; ends_at: string }[]
    | null
  );

  if (!event || new Date(event.ends_at).getTime() > Date.now()) {
    redirect("/my-feedback?error=notcompleted");
  }

  const { data: attendance, error: attendanceError } = await admin
    .from("team_members")
    .select("id")
    .eq("registration_id", registrationId)
    .eq("event_id", registration.event_id)
    .not("checked_in_at", "is", null)
    .limit(1);

  if (attendanceError || !attendance?.length) {
    redirect("/my-feedback?error=attendance");
  }

  return { admin, registration, event };
}

function refreshFeedbackPages() {
  revalidatePath("/my-feedback");
  revalidatePath("/admin/feedback");
  revalidatePath("/dashboard");
  revalidatePath("/register");
}

export async function submitEventFeedback(
  registrationId: string,
  formData: FormData
) {
  const { user } = await requireStudent("/my-feedback");

  if (!uuid.test(registrationId)) {
    redirect("/my-feedback?error=invalid");
  }

  const { rating, review, showName } = validateReview(formData);
  const profileName = getProfileName(user);

  if (showName && (profileName.length < 1 || profileName.length > 80)) {
    redirect("/my-feedback?error=publicname");
  }

  const { admin, registration, event } =
    await verifyFeedbackEligibility(registrationId, user.id);

  const { data: existing, error: existingError } = await admin
    .from("event_feedback")
    .select("id")
    .eq("registration_id", registrationId)
    .maybeSingle();

  if (existingError) {
    console.error("Feedback lookup failed:", existingError);
    redirect("/my-feedback?error=failed");
  }

  if (existing) {
    redirect("/my-feedback?error=duplicate");
  }

  const { error: insertError } = await admin
    .from("event_feedback")
    .insert({
      event_id: registration.event_id,
      registration_id: registration.id,
      user_id: user.id,
      rating,
      review,
      status: "visible",
      show_name: showName,
      display_name: showName ? profileName : null,
    });

  if (insertError) {
    if (insertError.code === "23505") {
      redirect("/my-feedback?error=duplicate");
    }

    console.error("Feedback submission failed:", insertError);
    redirect("/my-feedback?error=failed");
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "event_feedback_submitted",
    target_type: "event_feedback",
    target_id: registration.id,
    details: {
      event_id: registration.event_id,
      event_title: event.title,
      rating,
      show_name: showName,
    },
  });

  if (auditError) {
    console.error("Feedback audit error:", auditError);
  }

  refreshFeedbackPages();
  redirect("/my-feedback");
}

export async function updateEventFeedback(
  feedbackId: string,
  formData: FormData
) {
  const { user } = await requireStudent("/my-feedback");

  if (!uuid.test(feedbackId)) {
    redirect("/my-feedback?error=invalid");
  }

  const { rating, review, showName } = validateReview(formData);
  const profileName = getProfileName(user);

  if (showName && (profileName.length < 1 || profileName.length > 80)) {
    redirect("/my-feedback?error=publicname");
  }

  const admin = createAdminClient();

  // Verify that this review belongs to the logged-in student.
  const { data: existing, error: lookupError } = await admin
    .from("event_feedback")
    .select("id,registration_id,event_id,status,rating")
    .eq("id", feedbackId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError || !existing) {
    redirect("/my-feedback?error=notfound");
  }

  const { registration, event } = await verifyFeedbackEligibility(
    existing.registration_id,
    user.id
  );

  if (registration.event_id !== existing.event_id) {
    redirect("/my-feedback?error=ineligible");
  }

  // Do not change status: hidden reviews must remain hidden.
  const { data: updated, error: updateError } = await admin
    .from("event_feedback")
    .update({
      rating,
      review,
      show_name: showName,
      display_name: showName ? profileName : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", feedbackId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    console.error("Feedback update failed:", updateError);
    redirect("/my-feedback?error=failed");
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "event_feedback_updated",
    target_type: "event_feedback",
    target_id: feedbackId,
    details: {
      event_id: existing.event_id,
      event_title: event.title,
      previous_rating: existing.rating,
      new_rating: rating,
    },
  });

  if (auditError) {
    console.error("Feedback update audit error:", auditError);
  }

  refreshFeedbackPages();
  redirect("/my-feedback");
}

export async function deleteEventFeedback(feedbackId: string) {
  const { user } = await requireStudent("/my-feedback");

  if (!uuid.test(feedbackId)) {
    redirect("/my-feedback?error=invalid");
  }

  const admin = createAdminClient();

  // Ownership check prevents deleting another student's review.
  const { data: existing, error: lookupError } = await admin
    .from("event_feedback")
    .select("id,registration_id,event_id,rating")
    .eq("id", feedbackId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError || !existing) {
    redirect("/my-feedback?error=notfound");
  }

  const { data: deleted, error: deleteError } = await admin
    .from("event_feedback")
    .delete()
    .eq("id", feedbackId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError || !deleted) {
    console.error("Feedback deletion failed:", deleteError);
    redirect("/my-feedback?error=failed");
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "event_feedback_deleted",
    target_type: "event_feedback",
    target_id: feedbackId,
    details: {
      event_id: existing.event_id,
      registration_id: existing.registration_id,
      previous_rating: existing.rating,
    },
  });

  if (auditError) {
    console.error("Feedback deletion audit error:", auditError);
  }

  refreshFeedbackPages();
  redirect("/my-feedback");
}

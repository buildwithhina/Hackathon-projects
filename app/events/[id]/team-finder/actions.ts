"use server";

import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";

export async function createTeamPost(
  eventId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user } = await requireStudent(`/events/${eventId}/team-finder`);
  if (!uuid.test(eventId)) return "Invalid event.";

  const roleNeeded = String(formData.get("roleNeeded") ?? "").trim().slice(0, 80);
  const skills = String(formData.get("skills") ?? "").trim().slice(0, 240);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 120);
  const rawMessage = String(formData.get("message") ?? "").trim().slice(0, 600);
  const message = contact ? `${rawMessage}\n\nContact: ${contact}` : rawMessage;
  const displayName = (
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Student"
  ).slice(0, 80);

  if (!roleNeeded || rawMessage.length < 10) {
    return "Specify the role needed and a short intro (10+ characters).";
  }

  const { data: ev } = await supabase
    .from("events")
    .select("id,published,registration_deadline")
    .eq("id", eventId)
    .maybeSingle();

  if (!ev || !ev.published) {
    return "This event is not open for team finding.";
  }

  if (Date.parse(ev.registration_deadline) <= Date.now()) {
    return "Registration for this event has closed.";
  }

  const { error } = await supabase.from("team_finder_posts").insert({
    event_id: eventId,
    user_id: user.id,
    display_name: displayName,
    role_needed: roleNeeded,
    skills,
    message,
  });

  if (error) {
    return error.message.includes("schema cache")
      ? "Run supabase/migrations/10_hackathon_engine.sql in Supabase first."
      : "Could not publish post. Please try again.";
  }

  revalidatePath(`/events/${eventId}/team-finder`);
  return "Post published!";
}

export async function deleteTeamPost(postId: string, eventId: string) {
  const { supabase, user } = await requireStudent(`/events/${eventId}/team-finder`);
  if (!uuid.test(postId)) return;

  await supabase
    .from("team_finder_posts")
    .delete()
    .eq("id", postId)
    .eq("user_id", user.id);

  revalidatePath(`/events/${eventId}/team-finder`);
}

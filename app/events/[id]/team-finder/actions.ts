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

  const roleNeeded = String(formData.get("roleNeeded") ?? "").trim();
  const skills = String(formData.get("skills") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Student";

  if (!roleNeeded || message.length < 10) {
    return "Specify the role needed and a short intro (10+ characters).";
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
      ? "Run the latest SQL migration in Supabase to enable Team Finder."
      : "Could not publish post. Please try again.";
  }

  revalidatePath(`/events/${eventId}/team-finder`);
  return "Post published!";
}

"use server";

import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";

export async function submitProject(
  eventId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user } = await requireStudent(`/events/${eventId}/submissions`);
  if (!uuid.test(eventId)) return "Invalid event.";

  const teamName = String(formData.get("teamName") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const repoUrl = String(formData.get("repoUrl") ?? "").trim();
  const demoUrl = String(formData.get("demoUrl") ?? "").trim();
  const deckUrl = String(formData.get("deckUrl") ?? "").trim();

  if (!teamName || !title || summary.length < 10) {
    return "Enter your team name, project title, and a short summary (10+ characters).";
  }

  const { error } = await supabase.from("project_submissions").insert({
    event_id: eventId,
    user_id: user.id,
    team_name: teamName,
    title,
    summary,
    repo_url: repoUrl || null,
    demo_url: demoUrl || null,
    deck_url: deckUrl || null,
  });

  if (error) {
    console.error("Project submission error:", error.message);
    return error.message.includes("schema cache")
      ? "Run the latest SQL migration in Supabase to enable submissions."
      : "Could not submit project. Please try again.";
  }

  revalidatePath(`/events/${eventId}/submissions`);
  return "Project submitted successfully!";
}

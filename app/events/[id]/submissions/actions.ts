"use server";

import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";

export async function submitProject(
  eventId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user } = await requireStudent(`/events/${eventId}/submissions`);
  if (!uuid.test(eventId)) return "Invalid event.";

  const teamName = String(formData.get("teamName") ?? "").trim().slice(0, 100);
  const title = String(formData.get("title") ?? "").trim().slice(0, 140);
  const summary = String(formData.get("summary") ?? "").trim().slice(0, 2000);
  const repoRaw = String(formData.get("repoUrl") ?? "").trim();
  const demoRaw = String(formData.get("demoUrl") ?? "").trim();
  const deckRaw = String(formData.get("deckUrl") ?? "").trim();
  const screenshotsRaw = String(formData.get("screenshots") ?? "[]");

  if (!teamName || !title || summary.length < 10) {
    return "Enter your team name, project title, and a short summary (10+ characters).";
  }

  // Verify event exists, is published, and user is registered
  const { data: ev } = await supabase
    .from("events")
    .select("id,published,ends_at")
    .eq("id", eventId)
    .maybeSingle();

  if (!ev || !ev.published) {
    return "This event is not accepting submissions.";
  }

  const { data: reg } = await supabase
    .from("registrations")
    .select("id")
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .in("status", ["active", "pending"])
    .maybeSingle();

  if (!reg) {
    return "Please register for this event before submitting a project.";
  }

  const repoUrl = safeHttpUrl(repoRaw);
  const demoUrl = safeHttpUrl(demoRaw);
  const deckUrl = safeHttpUrl(deckRaw);

  if ((repoRaw && !repoUrl) || (demoRaw && !demoUrl) || (deckRaw && !deckUrl)) {
    return "All project links must be valid http:// or https:// URLs.";
  }

  let screenshots: string[] = [];
  try {
    const parsed = JSON.parse(screenshotsRaw) as unknown;
    if (Array.isArray(parsed)) {
      screenshots = parsed
        .map((u) => (typeof u === "string" ? safeHttpUrl(u) : null))
        .filter((u): u is string => Boolean(u))
        .slice(0, 6);
    }
  } catch {
    screenshots = [];
  }

  const payload = {
    event_id: eventId,
    user_id: user.id,
    team_name: teamName,
    title,
    summary,
    repo_url: repoUrl,
    demo_url: demoUrl,
    deck_url: deckUrl,
    screenshots,
  };

  const { error } = await supabase.from("project_submissions").insert(payload);

  if (error) {
    console.error("Project submission error:", error.message);
    return error.message.includes("schema cache")
      ? "Run supabase/migrations/10_hackathon_engine.sql in Supabase first."
      : "Could not submit project. Please try again.";
  }

  revalidatePath(`/events/${eventId}/submissions`);
  return "Project submitted successfully!";
}

export async function deleteSubmission(submissionId: string, eventId: string) {
  const { supabase, user } = await requireStudent(`/events/${eventId}/submissions`);
  if (!uuid.test(submissionId)) return;

  await supabase
    .from("project_submissions")
    .delete()
    .eq("id", submissionId)
    .eq("user_id", user.id);

  revalidatePath(`/events/${eventId}/submissions`);
}

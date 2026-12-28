"use server";

import { revalidatePath } from "next/cache";
import { normalizeRelation, requireStaff, uuid } from "@/lib/events";

export async function scoreSubmission(
  submissionId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(submissionId)) return "Invalid submission.";

  // Verify organizer owns the submission's event
  if (role !== "admin") {
    const { data: sub } = await supabase
      .from("project_submissions")
      .select("id,events!inner(created_by)")
      .eq("id", submissionId)
      .maybeSingle();

    const ev = normalizeRelation(
      sub?.events as unknown as
        | { created_by: string | null }
        | { created_by: string | null }[]
        | null
    );
    if (!sub || ev?.created_by !== user.id) {
      return "You are not authorized to score this submission.";
    }
  }

  const clamp = (v: FormDataEntryValue | null) =>
    Math.min(10, Math.max(1, Number(v) || 1));

  const { error } = await supabase.from("submission_scores").upsert(
    {
      submission_id: submissionId,
      judge_id: user.id,
      innovation: clamp(formData.get("innovation")),
      design: clamp(formData.get("design")),
      tech: clamp(formData.get("tech")),
      impact: clamp(formData.get("impact")),
      feedback: String(formData.get("feedback") ?? "").trim().slice(0, 1000),
    },
    { onConflict: "submission_id,judge_id" }
  );

  if (error) {
    return error.message.includes("schema cache")
      ? "Run supabase/migrations/10_hackathon_engine.sql first."
      : "Could not save score.";
  }

  revalidatePath("/organizer/judging");
  return "Score saved!";
}

export async function toggleEventWinnersPublished(
  eventId: string,
  publish: boolean
): Promise<void> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  await supabase
    .from("events")
    .update({ winners_published: publish })
    .eq("id", eventId);

  revalidatePath("/organizer/judging");
  revalidatePath(`/events/${eventId}`);
}

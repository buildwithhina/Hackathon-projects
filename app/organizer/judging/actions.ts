"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, uuid } from "@/lib/events";

export async function scoreSubmission(
  submissionId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user } = await requireStaff(true);
  if (!uuid.test(submissionId)) return "Invalid submission.";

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
      feedback: String(formData.get("feedback") ?? "").trim(),
    },
    { onConflict: "submission_id,judge_id" }
  );

  if (error) {
    return error.message.includes("schema cache")
      ? "Run the latest SQL migration in Supabase to enable scoring."
      : "Could not save score.";
  }

  revalidatePath("/organizer/judging");
  return "Score saved!";
}

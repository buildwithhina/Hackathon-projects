"use server";

import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";

export async function updateProfile(
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase } = await requireStudent("/profile");

  const fullName = String(formData.get("fullName") ?? "").trim();
  const college = String(formData.get("college") ?? "").trim().slice(0, 120);
  const branch = String(formData.get("branch") ?? "").trim().slice(0, 80);
  const year = String(formData.get("year") ?? "").trim().slice(0, 40);
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 400);
  const skills = String(formData.get("skills") ?? "").trim().slice(0, 240);
  const githubRaw = String(formData.get("github") ?? "").trim();
  const linkedinRaw = String(formData.get("linkedin") ?? "").trim();

  if (fullName.length < 2 || fullName.length > 100) {
    return "Full name must be between 2 and 100 characters.";
  }

  const github = safeHttpUrl(githubRaw);
  const linkedin = safeHttpUrl(linkedinRaw);

  if ((githubRaw && !github) || (linkedinRaw && !linkedin)) {
    return "GitHub and LinkedIn links must be valid http:// or https:// URLs.";
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      college,
      branch,
      year,
      bio,
      skills,
      github: github ?? "",
      linkedin: linkedin ?? "",
    },
  });

  if (error) {
    console.error("Profile update failed:", error.message);
    return error.message;
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return "Profile saved successfully.";
}

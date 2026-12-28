"use server";

import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/events";

export async function updateProfile(
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase } = await requireStudent("/profile");

  const fullName = String(formData.get("fullName") ?? "").trim();
  const college = String(formData.get("college") ?? "").trim();
  const branch = String(formData.get("branch") ?? "").trim();
  const year = String(formData.get("year") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const skills = String(formData.get("skills") ?? "").trim();
  const github = String(formData.get("github") ?? "").trim();
  const linkedin = String(formData.get("linkedin") ?? "").trim();

  if (fullName.length < 2 || fullName.length > 100) {
    return "Full name must be between 2 and 100 characters.";
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      college,
      branch,
      year,
      bio,
      skills,
      github,
      linkedin,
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

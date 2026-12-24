
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, uuid } from "@/lib/events";

export async function updateUserRole(formData: FormData) {
  const { supabase, role } = await requireStaff();

  if (role !== "admin") {
    redirect("/dashboard");
  }

  const userId = String(formData.get("userId") ?? "");
  const newRole = String(formData.get("role") ?? "");

  if (!uuid.test(userId)) {
    redirect("/admin/users?error=invalid");
  }

  if (
    !["student", "organizer", "volunteer", "admin"].includes(newRole)
  ) {
    redirect("/admin/users?error=invalid");
  }

  const { error } = await supabase.rpc("assign_eventhub_role", {
    p_user_id: userId,
    p_role: newRole,
  });

  if (error) {
    console.error("Role update failed:", error.message);

    const message = error.message.includes("LAST_ADMIN")
      ? "last-admin"
      : error.message.includes("CANNOT_CHANGE_OWN_ROLE")
        ? "self-role"
        : error.message.includes("NOT_AUTHORIZED")
          ? "unauthorized"
          : "failed";

    redirect(`/admin/users?error=${message}`);
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");

  redirect("/admin/users?updated=1");
}

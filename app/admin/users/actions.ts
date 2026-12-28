"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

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

  if (!["student", "organizer", "volunteer", "admin"].includes(newRole)) {
    redirect("/admin/users?error=invalid");
  }

  const { error } = await supabase.rpc("assign_eventhub_role", {
    p_user_id: userId,
    p_role: newRole,
  });

  if (error) {
    // Fallback via service-role for fresh DBs where assign_eventhub_role RPC isn't present yet
    const admin = createAdminClient();
    if (newRole === "student") {
      await admin.from("eventhub_staff").delete().eq("user_id", userId);
    } else {
      const { error: upsertErr } = await admin
        .from("eventhub_staff")
        .upsert({ user_id: userId, role: newRole }, { onConflict: "user_id" });
      if (upsertErr) {
        console.error("Role update failed:", upsertErr.message);
        redirect("/admin/users?error=failed");
      }
    }
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  redirect("/admin/users?updated=1");
}

export async function createStaffAccount(
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { role } = await requireStaff();

  if (role !== "admin") {
    return "Unauthorized: only admins can create staff accounts.";
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const staffRole = String(formData.get("role") ?? "");

  if (!fullName || fullName.length < 2) {
    return "Please enter a valid full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Please enter a valid email address.";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!["volunteer", "organizer", "admin"].includes(staffRole)) {
    return "Please choose a valid staff role.";
  }

  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      account_type: staffRole,
    },
  });

  if (error || !data.user) {
    return error?.message ?? "Could not create staff account.";
  }

  const { error: roleError } = await admin
    .from("eventhub_staff")
    .upsert({ user_id: data.user.id, role: staffRole }, { onConflict: "user_id" });

  if (roleError) {
    console.error("Staff role insert failed:", roleError.message);
    return "Account created, but role assignment failed.";
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");

  return `Created ${staffRole} account for ${email}.`;
}

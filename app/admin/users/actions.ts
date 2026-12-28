"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateUserRole(formData: FormData) {
  const { supabase, role, user } = await requireStaff();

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

  if (userId === user.id) {
    redirect("/admin/users?error=self-role");
  }

  const { error } = await supabase.rpc("assign_eventhub_role", {
    p_user_id: userId,
    p_role: newRole,
  });

  if (error) {
    const rpcMissing =
      error.code === "PGRST202" ||
      error.code === "42883" ||
      error.message.includes("Could not find the function");

    if (!rpcMissing) {
      console.error("Role update failed:", error.message);
      const code = error.message.includes("LAST_ADMIN")
        ? "last-admin"
        : error.message.includes("CANNOT_CHANGE_OWN_ROLE")
          ? "self-role"
          : error.message.includes("NOT_AUTHORIZED")
            ? "unauthorized"
            : "failed";
      redirect(`/admin/users?error=${code}`);
    }

    // Fallback strictly when the RPC is absent on a fresh DB, preserving safety guards.
    const admin = createAdminClient();
    if (newRole !== "admin") {
      const { data: targetStaff } = await admin
        .from("eventhub_staff")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

      if (targetStaff?.role === "admin") {
        const { count } = await admin
          .from("eventhub_staff")
          .select("user_id", { count: "exact", head: true })
          .eq("role", "admin");

        if ((count ?? 0) <= 1) {
          redirect("/admin/users?error=last-admin");
        }
      }
    }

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

  const adminForAudit = createAdminClient();
  await adminForAudit.from("audit_logs").insert({
    actor_id: user.id,
    actor_email: user.email ?? null,
    action: "user_role_updated",
    target_type: "user",
    target_id: userId,
    details: { new_role: newRole },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  revalidatePath("/admin/audit");
  redirect("/admin/users?updated=1");
}

export async function createStaffAccount(
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { role, user: actor } = await requireStaff();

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

  await admin.from("audit_logs").insert({
    actor_id: actor.id,
    actor_email: actor.email ?? null,
    action: "staff_account_created",
    target_type: "user",
    target_id: data.user.id,
    details: { staff_email: email, staff_role: staffRole },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  revalidatePath("/admin/audit");

  return `Created ${staffRole} account for ${email}.`;
}

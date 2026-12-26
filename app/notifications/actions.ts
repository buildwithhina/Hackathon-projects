"use server";

import { revalidatePath } from "next/cache";
import { requireStudent, uuid } from "@/lib/events";

export async function markNotificationRead(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!uuid.test(id)) return;

  const { supabase, user } = await requireStudent("/notifications");

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("read_at", null);

  revalidatePath("/notifications");
}

export async function markAllNotificationsRead() {
  const { supabase, user } = await requireStudent("/notifications");

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  revalidatePath("/notifications");
}
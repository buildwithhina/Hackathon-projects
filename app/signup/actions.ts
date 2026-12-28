"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Safely assigns the 'organizer' role to the currently signed-in user
 * during self-onboarding. Never grants 'admin' and never overwrites
 * an existing staff role.
 */
export async function registerOrganizerRole() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const admin = createAdminClient();

  const { data: existing, error: lookupError } = await admin
    .from("eventhub_staff")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError) {
    console.error("Organizer role lookup failed:", lookupError.message);
    return { ok: false, error: "Could not verify account role." };
  }

  if (existing) {
    return { ok: true, role: existing.role as string };
  }

  const { error: insertError } = await admin
    .from("eventhub_staff")
    .insert({
      user_id: user.id,
      role: "organizer",
    });

  if (insertError) {
    console.error("Organizer role insert failed:", insertError.message);
    return { ok: false, error: "Could not activate organizer access." };
  }

  return { ok: true, role: "organizer" };
}

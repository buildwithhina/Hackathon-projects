"use server";

import { revalidatePath } from "next/cache";
import { uuid } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";

export async function getSavedEventIds(): Promise<string[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("saved_events")
    .select("event_id")
    .eq("user_id", user.id);

  if (error || !data) return [];
  return data.map((row) => row.event_id);
}

export async function toggleSavedEventServer(
  eventId: string
): Promise<{ saved: boolean; synced: boolean }> {
  if (!uuid.test(eventId)) return { saved: false, synced: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { saved: false, synced: false };

  const { data: existing, error: lookupErr } = await supabase
    .from("saved_events")
    .select("id")
    .eq("user_id", user.id)
    .eq("event_id", eventId)
    .maybeSingle();

  if (lookupErr) return { saved: false, synced: false };

  if (existing) {
    await supabase.from("saved_events").delete().eq("id", existing.id);
    revalidatePath("/saved");
    return { saved: false, synced: true };
  }

  const { error: insertErr } = await supabase.from("saved_events").insert({
    user_id: user.id,
    event_id: eventId,
  });

  if (insertErr) return { saved: false, synced: false };
  revalidatePath("/saved");
  return { saved: true, synced: true };
}

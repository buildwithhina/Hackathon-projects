
"use server";

import { requireStaff, uuid } from "@/lib/events";

export type ScanResult = {
  status: "checked_in" | "repeat" | "invalid" | "error" | "wrong_event" | "late";
  attendee?: string;
  team?: string;
  scanned_at?: string;
};

export async function scanPass(
  eventId: string,
  code: string
): Promise<ScanResult> {
  const { supabase } = await requireStaff();

  const token = code.trim().replace(/^eventhub:/i, "");

  if (!uuid.test(eventId) || !uuid.test(token)) {
    return { status: "invalid" };
  }

  const { data, error } = await supabase.rpc("check_in_pass", {
    p_event: eventId,
    p_token: token,
  });

  if (error) {
    console.error("Check-in RPC error:", error);
    return { status: "error" };
  }

  if (!data?.[0]) {
    console.error("Check-in returned no result:", data);
    return { status: "error" };
  }

  return data[0] as ScanResult;
}


import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const eventFields =
  "id,title,category,description,venue,starts_at,ends_at,registration_deadline,capacity,published";

export const eventRichFields =
  "banner_url,organizer_name,participation_type,min_team_size,max_team_size,event_mode,meeting_url,eligibility,registration_fee,prize_pool,rules,contact_info,require_approval";

export type EventRichData = {
  banner_url?: string | null;
  organizer_name?: string | null;
  participation_type?: "solo" | "team" | "both" | null;
  min_team_size?: number | null;
  max_team_size?: number | null;
  event_mode?: "offline" | "online" | "hybrid" | null;
  meeting_url?: string | null;
  eligibility?: string | null;
  registration_fee?: number | null;
  prize_pool?: string | null;
  rules?: string | null;
  contact_info?: string | null;
  require_approval?: boolean | null;
};

export function eventDate(value: string) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value)) + " IST"
  );
}

export const uuid =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Safely normalizes a PostgREST joined relation that may be returned
 * as either a single object or a 1-element array.
 */
export function normalizeRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function requireStudent(next = "/dashboard") {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return { supabase, user };
}

export async function requireStaff(organizerOnly = false) {
  const { supabase, user } = await requireStudent();

  const { data, error } = await supabase
    .from("eventhub_staff")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    redirect("/dashboard");
  }

  const role = data.role as
    | "admin"
    | "organizer"
    | "volunteer";

  const validRoles = ["admin", "organizer", "volunteer"];

  if (!validRoles.includes(role)) {
    redirect("/dashboard");
  }

  // Admin and Organizer can manage events.
  // Volunteers cannot access organizer tools.
  if (
    organizerOnly &&
    role !== "admin" &&
    role !== "organizer"
  ) {
    redirect("/dashboard");
  }

  return { supabase, user, role };
}

import { NextResponse } from "next/server";
import { eventDate, normalizeRelation, uuid } from "@/lib/events";
import { csvSafeCell } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const eventId = url.searchParams.get("event") ?? "";

  if (!uuid.test(eventId)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: staff } = await supabase
    .from("eventhub_staff")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!staff || (staff.role !== "admin" && staff.role !== "organizer")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { data: ev } = await supabase
    .from("events")
    .select("id,title,created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (!ev) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (staff.role !== "admin" && ev.created_by !== user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const pageSize = 1000;
  const rows: string[] = [
    ["Attendee", "Email", "Team", "Round Status", "Member Status", "Checked In At"]
      .map(csvSafeCell)
      .join(","),
  ];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("team_members")
      .select("name,email,status,checked_in_at,registrations(team_name,shortlist_status)")
      .eq("event_id", eventId)
      .order("name")
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) {
      return NextResponse.json({ error: "Export failed." }, { status: 500 });
    }

    const batch = data ?? [];
    for (const m of batch) {
      const reg = normalizeRelation(
        m.registrations as unknown as
          | { team_name: string; shortlist_status?: string }
          | { team_name: string; shortlist_status?: string }[]
          | null
      );
      rows.push(
        [
          csvSafeCell(m.name ?? ""),
          csvSafeCell(m.email ?? ""),
          csvSafeCell(reg?.team_name ?? ""),
          csvSafeCell(reg?.shortlist_status ?? "registered"),
          csvSafeCell(m.status ?? ""),
          csvSafeCell(m.checked_in_at ? eventDate(m.checked_in_at) : "Pending"),
        ].join(",")
      );
    }

    if (batch.length < pageSize) break;
  }

  const safeFilename = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}-attendance.csv`;

  return new NextResponse("\uFEFF" + rows.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
    },
  });
}

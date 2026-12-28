import { Suspense } from "react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { Scanner } from "@/app/check-in/Scanner";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

export default function CheckIn() {
  return (
    <Suspense
      fallback={
        <EventShell>
          <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
        </EventShell>
      }
    >
      <CheckInContent />
    </Suspense>
  );
}

async function CheckInContent() {
  const { supabase, role, user } = await requireStaff();

  const eventsQuery = supabase
    .from("events")
    .select("id,title")
    .eq("published", true);

  if (role === "organizer") {
    // Organizers only check in attendees for events they created.
    eventsQuery.eq("created_by", user.id);
  } else if (role === "volunteer") {
    // Volunteers only see events they are assigned to (graceful fallback if migration not yet run).
    const { data: assignments, error: assignErr } = await supabase
      .from("event_volunteers")
      .select("event_id")
      .eq("user_id", user.id);

    if (!assignErr) {
      const assignedIds = (assignments ?? []).map((a) => a.event_id);
      if (assignedIds.length === 0) {
        return (
          <EventShell staff={role}>
            <div className="mx-auto max-w-2xl space-y-8">
              <SectionHeader
                eyebrow="Staff Check-in Tool"
                title="Venue"
                accent="check-in"
                description="Select an event, scan an attendee's QR pass with your camera or enter the code manually."
              />
              <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-muted">
                You are not assigned to any event yet. Ask the organizer to assign your email in Organizer Studio.
              </div>
            </div>
          </EventShell>
        );
      }
      eventsQuery.in("id", assignedIds);
    }
  }

  const { data, error } = await eventsQuery.order("starts_at", {
    ascending: false,
  });

  return (
    <EventShell staff={role}>
      <div className="mx-auto max-w-2xl space-y-8">
        <SectionHeader
          eyebrow="Staff Check-in Tool"
          title="Venue"
          accent="check-in"
          description="Select an event, scan an attendee's QR pass with your camera or enter the code manually."
        />

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger"
          >
            Events couldn&apos;t load. Refresh to try again.
          </div>
        ) : (
          <Scanner events={data ?? []} />
        )}
      </div>
    </EventShell>
  );
}

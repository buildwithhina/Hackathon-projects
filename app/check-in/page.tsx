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
  const { supabase, role } = await requireStaff();
  const { data, error } = await supabase
    .from("events")
    .select("id,title")
    .eq("published", true)
    .order("starts_at", { ascending: false });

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
          <Scanner events={data} />
        )}
      </div>
    </EventShell>
  );
}

import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { eventDate, eventFields } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { SavedEventsClient } from "./SavedEventsClient";

export const dynamic = "force-dynamic";

function getEventImage(category: string, title: string) {
  const value = `${category} ${title}`.toLowerCase();
  if (/tech|ai|coding|hackathon|software|computer|program/.test(value)) {
    return "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1000&q=85";
  }
  if (/music|concert|singing|dance|dj|cultural/.test(value)) {
    return "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1000&q=85";
  }
  if (/workshop|seminar|learning|education|training/.test(value)) {
    return "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1000&q=85";
  }
  return "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&q=85";
}

export default async function SavedPage() {
  const supabase = await createClient();
  const [{ data: events }, { data: authData }] = await Promise.all([
    supabase.from("events").select(eventFields).eq("published", true),
    supabase.auth.getUser(),
  ]);

  const user = authData.user;
  let staffRole: string | undefined;
  if (user) {
    const { data: staff } = await supabase
      .from("eventhub_staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    staffRole = staff?.role;
  }

  const mapped = (events ?? []).map((event) => ({
    ...event,
    image: getEventImage(event.category, event.title),
    dateLabel: eventDate(event.starts_at),
  }));

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Your Bookmarks"
          title="Saved"
          accent="events"
          description="Opportunities you've bookmarked, sorted by upcoming registration deadline."
        />
        <SavedEventsClient events={mapped} />
      </div>
    </EventShell>
  );
}


import Link from "next/link";
import { EventShell } from "@/app/components/EventShell";
import { requireStudent, eventDate } from "@/lib/events";

export default async function MyAchievementsPage() {
  const { supabase, user } = await requireStudent("/my-achievements");

  const { data: certificates, error } = await supabase
    .from("certificates")
    .select(`
      id,
      recipient_name,
      recipient_email,
      certificate_code,
      issued_at,
      events (
        title,
        starts_at,
        ends_at
      )
    `)
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  return (
    <EventShell signedIn>
      <div className="eh-panel">
        <h1>My Achievements</h1>
        <p>
          Your achievements and certificates earned through EventHub.
        </p>

        {error ? (
          <p role="alert">Certificates couldn&apos;t load. Please try again.</p>
        ) : !certificates?.length ? (
          <div>
            <h2>No certificates yet</h2>
            <p>
              Once you attend an event and its organizer issues your
              certificate, it will appear here.
            </p>
            <Link className="eh-button" href="/dashboard">
              Explore events
            </Link>
          </div>
        ) : (
          <div className="eh-event-list">
            {certificates.map((certificate) => {
              const event = certificate.events as unknown as {
                title: string;
                starts_at: string;
                ends_at: string;
              } | null;

              return (
                <div key={certificate.id}>
                  <strong>{event?.title ?? "EventHub Achievement"}</strong>
                  <span>
                    Issued on {eventDate(certificate.issued_at)}
                  </span>
                  <span>
                    Certificate ID: {certificate.certificate_code}
                  </span>
                  <Link
                    href={`/certificates/${certificate.certificate_code}`}
                  >
                    View certificate →
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

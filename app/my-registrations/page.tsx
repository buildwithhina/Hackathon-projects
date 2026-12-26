
import Link from "next/link";
import { Suspense } from "react";
import { EventShell } from "@/app/components/EventShell";
import { eventDate, requireStudent } from "@/lib/events";
import { Pass } from "@/app/my-registrations/Pass";
import { cancelRegistration } from "@/app/my-registrations/actions";

export default function MyRegistrations({
  searchParams,
}: PageProps<"/my-registrations">) {
  return (
    <Suspense
      fallback={
        <EventShell>
          <p>Loading registrations...</p>
        </EventShell>
      }
    >
      <Registrations searchParams={searchParams} />
    </Suspense>
  );
}

async function Registrations({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const selected = params.registration;
  const { supabase, user } = await requireStudent("/my-registrations");

  const { data, error } = await supabase
    .from("registrations")
    .select(
      "id,team_name,status,created_at,events(title,starts_at,venue),team_members(id,name,pass_token,checked_in_at,status)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const messages: Record<string, string> = {
    invalid: "Invalid registration.",
    notfound: "Registration not found.",
    inactive: "This registration is already cancelled.",
    started: "Registration cannot be cancelled after the event has started.",
    checkedin: "This registration cannot be cancelled because an attendee has checked in.",
    failed: "Cancellation failed. Please try again.",
  };

  const errorCode = typeof params.error === "string" ? params.error : "";

  return (
    <EventShell signedIn>
      <h1>My registrations</h1>
      <p>View your event passes and manage your registrations.</p>

      {params.cancelled === "1" && (
        <p className="eh-notice" role="status">
          Your registration has been cancelled successfully.
        </p>
      )}

      {params.waitlisted === "1" && (
        <p className="eh-notice" role="status">
          You have successfully joined the waitlist.
        </p>
      )}

      {messages[errorCode] && (
        <p className="eh-notice" role="alert">
          {messages[errorCode]}
        </p>
      )}

      {error ? (
        <p className="eh-notice" role="alert">
          Registrations couldn&apos;t load. Refresh to try again.
        </p>
      ) : !data?.length ? (
        <section className="eh-panel">
          <h2>No registrations yet</h2>
          <p>Explore events and register to get your passes.</p>
          <Link className="eh-button" href="/dashboard">
            Explore events
          </Link>
        </section>
      ) : (
        [...data]
          .sort(
            (a, b) =>
              Number(b.id === selected) - Number(a.id === selected)
          )
          .map((registration) => {
            const event = registration.events as unknown as {
              title: string;
              starts_at: string;
              venue: string;
            } | null;

            const members = registration.team_members ?? [];
            const active = registration.status === "active";
            const checkedIn = members.some(
              (member) => Boolean(member.checked_in_at)
            );

            return (
              <section className="eh-panel eh-registration" key={registration.id}>
                <p className="eh-category">{registration.team_name}</p>
                <h2>{event?.title ?? "Event registration"}</h2>

                {event && (
                  <p>
                    {eventDate(event.starts_at)} · {event.venue}
                  </p>
                )}

                <p>
                  Status:{" "}
                  <strong>{active ? "Active" : "Cancelled"}</strong>
                </p>

                {active && (
                  <div className="eh-grid">
                    {members.map((member) => (
                      <Pass
                        key={member.id}
                        token={member.pass_token}
                        name={member.name}
                        checkedIn={Boolean(member.checked_in_at)}
                      />
                    ))}
                  </div>
                )}

                {active && !checkedIn && (
                  <form action={cancelRegistration.bind(null, registration.id)}>
                    <button
                      className="eh-button eh-button-secondary"
                      type="submit"
                    >
                      Cancel registration
                    </button>
                  </form>
                )}

                {active && checkedIn && (
                  <p className="eh-muted">
                    This registration cannot be cancelled because an attendee
                    has already checked in.
                  </p>
                )}
              </section>
            );
          })
      )}
    </EventShell>
  );
}

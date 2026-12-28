import Link from "next/link";
import { ArrowUpRight, Award, Calendar, ShieldCheck } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStudent, eventDate, normalizeRelation } from "@/lib/events";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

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
        title
      )
    `)
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  if (error) {
    console.error("[My Achievements]", error);
  }

  return (
    <EventShell signedIn>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Verified Credentials"
          title="My"
          accent="achievements"
          description="Every certificate you earn across EventHub, complete with a shareable verification ID."
          action={
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
            >
              Explore events
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger"
          >
            <h2 className="font-display text-lg font-bold">
              Unable to load certificates
            </h2>
            <p className="mt-1">Please refresh the page and try again.</p>
          </div>
        ) : !certificates?.length ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
              <Award className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              No certificates yet
            </h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Once you attend an event and its organizer issues your certificate, it will appear here.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              Explore events
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {certificates.map((certificate) => {
              const event = normalizeRelation(
                certificate.events as unknown as
                  | { title: string }
                  | { title: string }[]
                  | null
              );

              return (
                <article
                  key={certificate.id}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-gradient-to-br from-surface-elevated to-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/45 hover:shadow-[0_20px_50px_-24px_rgba(10,10,10,0.08)]"
                >
                  <div>
                    {/* Mini Swiss Certificate Frame Preview */}
                    <div className="mb-4 rounded-xl border border-ink/15 bg-bg p-3.5 text-center">
                      <div className="h-1 w-10 mx-auto rounded-full bg-accent" />
                      <p className="mt-2 font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-muted">
                        Certificate of Achievement
                      </p>
                      <p className="mt-1 truncate font-display text-xs font-extrabold text-ink">
                        {certificate.recipient_name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[8px] text-accent">
                        {certificate.certificate_code}
                      </p>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                        <Award className="h-5 w-5" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    </div>

                    <h2 className="mt-5 font-display text-xl font-bold text-ink group-hover:text-accent transition-colors">
                      {event?.title ?? "EventHub Achievement"}
                    </h2>

                    <p className="mt-2 text-sm text-muted">
                      Awarded to{" "}
                      <span className="font-semibold text-ink">
                        {certificate.recipient_name}
                      </span>
                    </p>

                    <div className="mt-4 space-y-2 border-t border-line pt-4 text-xs text-muted">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-accent/80" />
                        <span>Issued {eventDate(certificate.issued_at)}</span>
                      </div>
                      <div className="truncate rounded-lg border border-line bg-bg/60 px-2.5 py-1.5 font-mono text-[11px] text-ink/90">
                        ID: {certificate.certificate_code}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/certificates/${encodeURIComponent(
                      certificate.certificate_code
                    )}`}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white transition-all hover:bg-accent-hover"
                  >
                    View &amp; Download
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

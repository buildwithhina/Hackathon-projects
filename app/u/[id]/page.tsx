import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Award, GraduationCap, ShieldCheck } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { BadgesGrid } from "@/app/components/ui/BadgesGrid";
import { eventDate, normalizeRelation, uuid } from "@/lib/events";
import { safeHttpUrl } from "@/lib/security";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) return { title: "Portfolio | EventHub" };
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(id);
  const name =
    (data?.user?.user_metadata as Record<string, string | undefined> | undefined)
      ?.full_name || "EventHub Student";
  return {
    title: `${name} — Verified Portfolio | EventHub`,
    description: `Verified EventHub certificates, achievement badges, and campus event portfolio for ${name}.`,
    openGraph: {
      title: `${name} | EventHub Portfolio`,
      description: `View verified certificates and badges earned by ${name} on EventHub.`,
      type: "profile",
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();

  const admin = createAdminClient();
  const { data: userRes, error } = await admin.auth.admin.getUserById(id);

  if (error || !userRes?.user) notFound();

  const targetUser = userRes.user;
  const meta = (targetUser.user_metadata ?? {}) as Record<
    string,
    string | undefined
  >;
  const fullName = meta.full_name || "EventHub Student";

  const [certsRes, regsRes] = await Promise.all([
    admin
      .from("certificates")
      .select("id,certificate_code,issued_at,events(title)")
      .eq("user_id", id)
      .order("issued_at", { ascending: false }),
    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", id)
      .eq("status", "active"),
  ]);

  const certificates = certsRes.data ?? [];
  const eventsCount = regsRes.count ?? 0;
  const skills = (meta.skills ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const githubUrl = safeHttpUrl(meta.github ?? "");
  const linkedinUrl = safeHttpUrl(meta.linkedin ?? "");

  return (
    <EventShell>
      <div className="mx-auto max-w-4xl space-y-10">
        <section className="rounded-3xl border border-accent/30 bg-surface p-8 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified EventHub Portfolio
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold text-ink">
                {fullName}
              </h1>
              {(meta.branch || meta.year || meta.college) && (
                <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                  <GraduationCap className="h-4 w-4 text-accent" />
                  {[meta.branch, meta.year, meta.college]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {meta.bio && (
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/90">
                  {meta.bio}
                </p>
              )}
            </div>
          </div>

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-line-strong bg-bg px-3 py-1 text-xs font-medium text-ink"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
              >
                GitHub <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
              >
                LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-ink">
            Achievement Badges
          </h2>
          <BadgesGrid
            eventsCount={eventsCount}
            certificatesCount={certificates.length}
          />
        </section>

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
            <Award className="h-5 w-5 text-accent" />
            Verified Certificates
          </h2>
          {certificates.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
              No verified certificates published yet.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {certificates.map((cert) => {
                const event = normalizeRelation(
                  cert.events as unknown as
                    | { title: string }
                    | { title: string }[]
                    | null
                );
                return (
                  <Link
                    key={cert.id}
                    href={`/certificates/${encodeURIComponent(cert.certificate_code)}`}
                    className="group flex items-center justify-between rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent/45"
                  >
                    <div>
                      <strong className="font-display text-base font-bold text-ink group-hover:text-accent">
                        {event?.title ?? "EventHub Certificate"}
                      </strong>
                      <p className="mt-1 text-xs text-muted">
                        Issued {eventDate(cert.issued_at)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

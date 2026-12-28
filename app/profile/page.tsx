import Link from "next/link";
import { Award, ArrowUpRight, GraduationCap, Ticket, User } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStudent, eventDate } from "@/lib/events";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";
import { BadgesGrid } from "@/app/components/ui/BadgesGrid";
import { ProfileForm } from "./ProfileForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { supabase, user } = await requireStudent("/profile");

  const [staffRes, regRes, certRes] = await Promise.all([
    supabase
      .from("eventhub_staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("registrations")
      .select("id,team_name,status,events(title,starts_at)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("certificates")
      .select("id,certificate_code,issued_at,events(title)")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false }),
  ]);

  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const fullName = meta.full_name || user.email?.split("@")[0] || "Student";
  const roleLabel = staffRes.data?.role ?? "student";
  const registrations = regRes.data ?? [];
  const certificates = certRes.data ?? [];
  const skillsList = (meta.skills ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <EventShell staff={staffRes.data?.role} signedIn>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Student Portfolio"
          title={fullName}
          accent={`· ${roleLabel}`}
          description={meta.bio || "Manage your campus identity, skills, and verified event credentials."}
          action={
            <Link
              href={`/u/${user.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
            >
              Public portfolio
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        <div className="grid gap-5 sm:grid-cols-3">
          <StatCard
            icon={<Ticket className="h-5 w-5" />}
            label="Events registered"
            value={registrations.length}
            caption="Active"
            tone="accent"
          />
          <StatCard
            icon={<Award className="h-5 w-5" />}
            label="Certificates earned"
            value={certificates.length}
            caption="Verified"
            tone="emerald"
          />
          <StatCard
            icon={<GraduationCap className="h-5 w-5" />}
            label="Account role"
            value={roleLabel.charAt(0).toUpperCase() + roleLabel.slice(1)}
            caption="Access level"
            tone="amber"
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ProfileForm
              fullName={fullName}
              college={meta.college ?? ""}
              branch={meta.branch ?? ""}
              year={meta.year ?? ""}
              bio={meta.bio ?? ""}
              skills={meta.skills ?? ""}
              github={meta.github ?? ""}
              linkedin={meta.linkedin ?? ""}
            />
          </div>

          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-3xl border border-line bg-surface p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                  <User className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-bold text-ink">
                    {fullName}
                  </h2>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>

              {(meta.college || meta.branch || meta.year) && (
                <p className="text-xs text-muted">
                  {[meta.branch, meta.year, meta.college]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}

              {skillsList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skillsList.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-line bg-surface p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-ink">
                Achievement Badges
              </h2>
              <BadgesGrid
                eventsCount={registrations.length}
                certificatesCount={certificates.length}
              />
            </section>

            <section className="rounded-3xl border border-line bg-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-ink">
                  Verified Certificates
                </h2>
                <Link
                  href="/my-achievements"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  View all
                </Link>
              </div>
              {certificates.length === 0 ? (
                <p className="text-xs text-muted">
                  No certificates issued yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {certificates.slice(0, 4).map((cert) => {
                    const event = cert.events as unknown as {
                      title: string;
                    } | null;
                    return (
                      <li key={cert.id}>
                        <Link
                          href={`/certificates/${encodeURIComponent(cert.certificate_code)}`}
                          className="flex items-center justify-between rounded-xl border border-line bg-bg/50 px-3.5 py-2.5 text-xs transition-colors hover:border-accent/40"
                        >
                          <div className="min-w-0">
                            <strong className="block truncate text-ink">
                              {event?.title ?? "EventHub Certificate"}
                            </strong>
                            <span className="text-muted">
                              {eventDate(cert.issued_at)}
                            </span>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </EventShell>
  );
}

import Link from "next/link";
import { headers } from "next/headers";
import { AlertTriangle, ArrowUpRight, Award, CheckCircle2, ShieldCheck } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { eventDate } from "@/lib/events";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { VerifyForm } from "./VerifyForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verify Certificate | EventHub",
  description: "Verify the authenticity of any EventHub participation or achievement certificate.",
};

export default async function VerifyCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const trimmed = (code ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let staffRole: string | undefined;
  if (user) {
    const { data: staff } = await supabase
      .from("eventhub_staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    staffRole = staff?.role;
  }

  let cert: {
    certificate_code: string;
    recipient_name: string;
    event_title: string;
    issued_at: string;
  } | null = null;
  let searched = false;
  let rateLimited = false;

  if (trimmed) {
    const hdrs = await headers();
    const clientIp =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
    if (!checkRateLimit(`verify:${clientIp}`, 25, 60_000)) {
      rateLimited = true;
    } else {
      searched = true;
      const { data } = await supabase.rpc("verify_eventhub_certificate", {
        p_code: trimmed,
      });
      if (Array.isArray(data) && data[0]) {
        cert = data[0];
      }
    }
  }

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="mx-auto max-w-2xl space-y-8 py-4">
        <SectionHeader
          eyebrow="Public Verification"
          title="Verify a"
          accent="certificate"
          description="Employers, colleges, and students can validate any EventHub certificate code instantaneously."
        />

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-6">
          <VerifyForm initialCode={trimmed} />

          {rateLimited ? (
            <div className="flex items-start gap-3 rounded-2xl border border-warning/35 bg-warning/10 p-5 text-sm text-warning">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <strong className="block">Too many requests</strong>
                <p className="mt-1 text-xs opacity-90">
                  Please wait a minute before verifying another certificate code.
                </p>
              </div>
            </div>
          ) : searched && cert ? (
            <div className="rounded-2xl border border-emerald-600/25 bg-emerald-50 p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                    Verified &amp; Authentic
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-ink">
                    {cert.recipient_name}
                  </h2>
                </div>
              </div>

              <div className="grid gap-3 border-t border-emerald-600/15 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Event
                  </span>
                  <strong className="mt-0.5 block text-sm text-ink">
                    {cert.event_title}
                  </strong>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Issued on
                  </span>
                  <strong className="mt-0.5 block text-sm text-ink">
                    {eventDate(cert.issued_at)}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <code className="rounded-lg border border-emerald-600/20 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-emerald-800">
                  {cert.certificate_code}
                </code>
                <Link
                  href={`/certificates/${encodeURIComponent(cert.certificate_code)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white hover:bg-accent"
                >
                  Open full certificate
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : searched ? (
            <div className="flex items-start gap-3 rounded-2xl border border-danger/35 bg-danger/10 p-5 text-sm text-danger">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <strong className="block">Certificate not found</strong>
                <p className="mt-1 text-xs opacity-90">
                  No issued certificate matched{" "}
                  <code className="font-mono font-semibold">{trimmed}</code>. Check
                  the spelling and try again.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-bg p-5 text-xs text-muted">
              <Award className="h-5 w-5 shrink-0 text-accent" />
              <span>
                Every certificate issued through EventHub carries a unique{" "}
                <code className="font-mono text-ink">EH-YYYY-XXXXXXXX</code> code
                verified directly against the database.
              </span>
            </div>
          )}
        </section>

        <div className="flex items-center justify-center gap-2 text-xs text-muted">
          <ShieldCheck className="h-4 w-4 text-accent" />
          Powered by EventHub cryptographic verification records
        </div>
      </div>
    </EventShell>
  );
}

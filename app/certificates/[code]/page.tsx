import Link from "next/link";
import { ArrowLeft, Award, ShieldAlert, ShieldCheck } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { createClient } from "@/lib/supabase/server";
import { eventDate } from "@/lib/events";
import { CertificateDownload } from "./CertificateDownload";
import { CopyCertificateCode } from "./CopyCertificateCode";
import { LinkedInShareButton } from "./LinkedInShareButton";

type Certificate = {
  certificate_code: string;
  recipient_name: string;
  event_title: string;
  issued_at: string;
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "verify_eventhub_certificate",
    { p_code: code }
  );

  const certificate = !error
    ? (data?.[0] as Certificate | undefined)
    : undefined;

  return (
    <EventShell>
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to EventHub
        </Link>

        <section className="rounded-3xl border border-line bg-surface p-8 sm:p-10 space-y-8 shadow-2xl">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              <Award className="h-3.5 w-3.5" />
              Credential Verification
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Certificate Verification
            </h1>
            <p className="mt-2 text-sm text-muted">
              Verify the authenticity of an EventHub certificate using its unique ID.
            </p>
          </div>

          {certificate ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-600/25 bg-emerald-50 p-5">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="font-display text-lg font-bold text-emerald-800">
                    Certificate Verified
                  </h2>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    This certificate is authentic and was issued through EventHub.
                  </p>
                </div>
              </div>

              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Recipient
                  </dt>
                  <dd className="mt-1 font-display text-lg font-bold text-ink">
                    {certificate.recipient_name}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Event
                  </dt>
                  <dd className="mt-1 font-display text-lg font-bold text-ink">
                    {certificate.event_title}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Certificate ID
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-accent">
                    {certificate.certificate_code}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Issue date
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {eventDate(certificate.issued_at)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <CertificateDownload
                  name={certificate.recipient_name}
                  event={certificate.event_title}
                  code={certificate.certificate_code}
                  issuedAt={certificate.issued_at}
                />
                <CopyCertificateCode code={certificate.certificate_code} />
                <LinkedInShareButton
                  title={certificate.event_title}
                  code={certificate.certificate_code}
                  issuedAt={certificate.issued_at}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-danger/35 bg-danger/10 p-6">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-danger" />
              <div>
                <h2 className="font-display text-lg font-bold text-danger">
                  Certificate Not Verified
                </h2>
                <p className="mt-1 text-sm text-danger/85">
                  This certificate ID is invalid or the certificate could not be verified.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </EventShell>
  );
}

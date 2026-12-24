
import Link from "next/link";
import { EventShell } from "@/app/components/EventShell";
import { createClient } from "@/lib/supabase/server";
import { eventDate } from "@/lib/events";
import { CertificateDownload } from "./CertificateDownload";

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
      <section className="eh-panel">
        <h1>Certificate Verification</h1>

        <p>
          Verify the authenticity of an EventHub certificate using
          its unique certificate ID.
        </p>

        {certificate ? (
          <div className="eh-verification-success">
            <h2>Certificate Verified</h2>

            <p>
              This certificate is authentic and was issued through EventHub.
            </p>

            <div>
              <span>Recipient</span>
              <strong>{certificate.recipient_name}</strong>
            </div>

            <div>
              <span>Event</span>
              <strong>{certificate.event_title}</strong>
            </div>

            <div>
              <span>Certificate ID</span>
              <strong>{certificate.certificate_code}</strong>
            </div>

            <div>
              <span>Issue date</span>
              <strong>{eventDate(certificate.issued_at)}</strong>
            </div>

            <CertificateDownload
              name={certificate.recipient_name}
              event={certificate.event_title}
              code={certificate.certificate_code}
              issuedAt={certificate.issued_at}
            />
          </div>
        ) : (
          <div className="eh-verification-error">
            <h2>Certificate Not Verified</h2>

            <p>
              This certificate ID is invalid or the certificate
              could not be verified.
            </p>
          </div>
        )}

        <Link href="/dashboard" className="eh-button secondary">
          Back to EventHub
        </Link>
      </section>
    </EventShell>
  );
}

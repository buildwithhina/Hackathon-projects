
"use client";

import { useActionState } from "react";
import { issueCertificates } from "@/app/organizer/actions";

export function CertificateControls({
  eventId,
}: {
  eventId: string;
}) {
  const [message, action, pending] = useActionState(
    issueCertificates.bind(null, eventId),
    ""
  );

  return (
    <div className="eh-certificate-controls">
      <p>
        Issue individual certificates to participants
        whose attendance has been verified.
      </p>

      <form action={action}>
        <button
          type="submit"
          className="eh-button"
          disabled={pending}
        >
          {pending ? "Issuing certificates…" : "Issue Certificates"}
        </button>
      </form>

      {message && (
        <p className="eh-notice" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

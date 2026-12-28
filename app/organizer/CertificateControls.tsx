"use client";

import { useActionState } from "react";
import { Award } from "lucide-react";
import { issueCertificates } from "@/app/organizer/actions";

export function CertificateControls({ eventId }: { eventId: string }) {
  const [message, action, pending] = useActionState(
    issueCertificates.bind(null, eventId),
    ""
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        Issue individual verifiable certificates to participants whose attendance has been confirmed.
      </p>

      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white transition-all hover:bg-accent-hover disabled:opacity-55"
        >
          <Award className="h-4 w-4" />
          {pending ? "Issuing certificates..." : "Issue Certificates"}
        </button>
      </form>

      {message && (
        <p
          role="status"
          className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-xs text-ink"
        >
          {message}
        </p>
      )}
    </div>
  );
}

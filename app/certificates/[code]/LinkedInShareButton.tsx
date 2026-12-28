"use client";

import { ExternalLink } from "lucide-react";

export function LinkedInShareButton({
  title,
  code,
  issuedAt,
}: {
  title: string;
  code: string;
  issuedAt: string;
}) {
  const date = new Date(issuedAt);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const certUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/certificates/${encodeURIComponent(code)}`
      : `/certificates/${encodeURIComponent(code)}`;

  const linkedInUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
    title
  )}&organizationName=${encodeURIComponent(
    "EventHub"
  )}&issueYear=${year}&issueMonth=${month}&certId=${encodeURIComponent(
    code
  )}&certUrl=${encodeURIComponent(certUrl)}`;

  return (
    <a
      href={linkedInUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface-elevated px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-[#0A66C2] hover:text-[#0A66C2]"
    >
      <ExternalLink className="h-4 w-4" />
      Add to LinkedIn
    </a>
  );
}

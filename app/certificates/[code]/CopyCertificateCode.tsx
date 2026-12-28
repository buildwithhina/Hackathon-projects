"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyCertificateCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setError("Unable to copy. Please select the ID manually.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={copyCode}
        className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface-elevated px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-emerald-700" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy Certificate ID
          </>
        )}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}

      <span className="sr-only" aria-live="polite">
        {copied ? "Certificate ID copied" : ""}
      </span>
    </div>
  );
}

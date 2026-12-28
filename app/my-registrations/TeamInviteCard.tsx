"use client";

import { useState, useTransition } from "react";
import { Check, Copy, UserPlus } from "lucide-react";
import { generateTeamInviteCode } from "./actions";

export function TeamInviteCard({
  registrationId,
  initialCode,
}: {
  registrationId: string;
  initialCode?: string | null;
}) {
  const [code, setCode] = useState(initialCode ?? "");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function createCode() {
    setError("");
    startTransition(async () => {
      const res = await generateTeamInviteCode(registrationId);
      if (res.code) setCode(res.code);
      if (res.error) setError(res.error);
    });
  }

  async function copyCode() {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted">
        <UserPlus className="h-4 w-4 shrink-0 text-accent" />
        {code ? (
          <span>
            Team invite code:{" "}
            <strong className="font-mono text-sm tracking-wider text-ink">
              {code}
            </strong>
          </span>
        ) : (
          <span>Invite teammates using a shareable join code</span>
        )}
      </div>

      {code ? (
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy code
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={createCode}
          className="rounded-lg border border-accent/35 bg-accent/10 px-3 py-1.5 text-xs font-bold text-accent hover:bg-accent hover:text-white disabled:opacity-55"
        >
          {pending ? "Generating..." : "Generate code"}
        </button>
      )}

      {error && <p className="w-full text-[11px] text-danger">{error}</p>}
    </div>
  );
}

"use client";

import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Clock, Download } from "lucide-react";

export function Pass({
  token,
  name,
  checkedIn,
}: {
  token: string;
  name: string;
  checkedIn: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const value = `eventhub:${token}`;

  function download() {
    if (!svg.current) return;
    const file = new Blob(
      [new XMLSerializer().serializeToString(svg.current)],
      { type: "image/svg+xml" }
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `eventhub-pass-${token.slice(0, 8)}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <article className="flex flex-col items-center rounded-2xl border border-line bg-bg/70 p-5 text-center transition-all hover:border-accent/40">
      <div className="rounded-xl bg-white p-2.5 shadow-lg">
        <QRCodeSVG
          ref={svg}
          value={value}
          size={164}
          marginSize={2}
          title={`QR pass for ${name}`}
        />
      </div>

      <div className="mt-4 space-y-1">
        <h4 className="font-display text-lg font-bold text-ink">{name}</h4>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
            checkedIn
              ? "border-emerald-600/25 bg-emerald-50 text-emerald-700"
              : "border-accent/35 bg-accent/10 text-accent"
          }`}
        >
          {checkedIn ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <Clock className="h-3 w-3" />
          )}
          {checkedIn ? "Checked in" : "Ready for check-in"}
        </span>
      </div>

      <button
        type="button"
        onClick={download}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
      >
        <Download className="h-3.5 w-3.5" />
        Download QR
      </button>

      <details className="mt-3 w-full text-left">
        <summary className="cursor-pointer text-center font-mono text-[10px] uppercase tracking-wider text-muted hover:text-ink">
          Manual check-in code
        </summary>
        <code className="mt-2 block break-all rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-[10px] text-accent">
          {value}
        </code>
      </details>
    </article>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Clock, Download, Maximize2, Printer, X } from "lucide-react";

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
  const [gateMode, setGateMode] = useState(false);
  const value = `eventhub:${token}`;

  useEffect(() => {
    if (!gateMode) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setGateMode(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gateMode]);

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
    <>
      {/* Perforated Swiss Ticket Card */}
      <article className="relative flex flex-col overflow-hidden rounded-2xl border border-ink/15 bg-bg shadow-[0_6px_20px_-10px_rgba(10,10,10,0.08)] transition-all hover:border-ink">
        {/* Top Swiss Red Stripe */}
        <div className="flex items-center justify-between bg-ink px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-white">
          <span>EventHub Pass</span>
          <span className="h-2 w-2 rounded-full bg-accent" />
        </div>

        {/* QR Zone */}
        <div className="flex flex-col items-center px-5 pt-6 pb-5 text-center">
          <button
            type="button"
            onClick={() => setGateMode(true)}
            aria-label={`Open fullscreen QR pass for ${name}`}
            className="rounded-xl border border-line bg-white p-2.5 shadow-sm transition-transform hover:scale-[1.03]"
          >
            <QRCodeSVG
              ref={svg}
              value={value}
              size={156}
              marginSize={2}
              title={`QR pass for ${name}`}
            />
          </button>
        </div>

        {/* Perforated Tear Line with Side Notches */}
        <div className="relative flex items-center">
          <span className="absolute -left-2.5 h-5 w-5 rounded-full border border-line-strong bg-surface" />
          <div className="w-full border-t-2 border-dashed border-line-strong" />
          <span className="absolute -right-2.5 h-5 w-5 rounded-full border border-line-strong bg-surface" />
        </div>

        {/* Attendee Stub */}
        <div className="flex flex-1 flex-col items-center px-5 pt-4 pb-5 text-center">
          <h4 className="font-display text-lg font-extrabold tracking-tight text-ink">
            {name}
          </h4>
          <span
            className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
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
            {checkedIn ? "Checked in" : "Ready for entry"}
          </span>

          <div className="mt-4 grid w-full grid-cols-3 gap-1.5 print:hidden">
            <button
              type="button"
              onClick={() => setGateMode(true)}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent px-2 py-2 text-[11px] font-bold text-white transition-colors hover:bg-accent-hover"
            >
              <Maximize2 className="h-3 w-3" />
              Gate
            </button>
            <button
              type="button"
              onClick={download}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-line-strong bg-surface px-2 py-2 text-[11px] font-semibold text-ink transition-colors hover:border-ink"
            >
              <Download className="h-3 w-3" />
              SVG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-line-strong bg-surface px-2 py-2 text-[11px] font-semibold text-ink transition-colors hover:border-ink"
            >
              <Printer className="h-3 w-3" />
              Print
            </button>
          </div>

          <details className="mt-3 w-full text-left print:hidden">
            <summary className="cursor-pointer text-center font-mono text-[10px] uppercase tracking-wider text-muted hover:text-ink">
              Manual code
            </summary>
            <code className="mt-2 block break-all rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-[10px] text-accent">
              {value}
            </code>
          </details>
        </div>
      </article>

      {/* Fullscreen High-Contrast Gate Mode Modal */}
      {gateMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen QR pass for ${name}`}
          onClick={() => setGateMode(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-white p-6"
        >
          <button
            type="button"
            onClick={() => setGateMode(false)}
            aria-label="Close Gate Mode"
            className="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-accent hover:text-accent"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center space-y-6 text-center"
          >
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-accent">
              EventHub Gate Pass
            </p>
            <div className="rounded-3xl border-4 border-ink bg-white p-6 shadow-2xl">
              <QRCodeSVG
                value={value}
                size={280}
                marginSize={2}
                title={`Large QR pass for ${name}`}
              />
            </div>
            <div>
              <h3 className="font-display text-3xl font-extrabold text-ink">
                {name}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {checkedIn
                  ? "Already checked in"
                  : "Show this screen to the volunteer scanner"}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

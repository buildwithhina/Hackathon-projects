"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, QrCode, X } from "lucide-react";

type Props = {
  eventId: string;
  title: string;
  category: string;
  dateLabel: string;
  venue: string;
};

export function EventPosterButton({
  eventId,
  title,
  category,
  dateLabel,
  venue,
}: Props) {
  const [open, setOpen] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || "https://eventhub-zeta-khaki.vercel.app";
  const eventUrl = `${origin}/events/${eventId}`;

  function downloadPoster() {
    const qrCanvas = qrCanvasRef.current;
    if (!qrCanvas) return;

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Swiss archival background
    ctx.fillStyle = "#F7F7F5";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle hairline grid
    ctx.strokeStyle = "rgba(10, 10, 10, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Swiss red top bar
    ctx.fillStyle = "#E10600";
    ctx.fillRect(0, 0, canvas.width, 28);

    // Brand header
    ctx.fillStyle = "#E10600";
    ctx.font = "bold 28px Arial, sans-serif";
    ctx.fillText(`EVENTHUB  /  ${category.toUpperCase()}`, 80, 118);

    // Event title (word-wrapped)
    ctx.fillStyle = "#0A0A0A";
    ctx.font = "900 72px Arial, sans-serif";
    const words = title.split(" ");
    let line = "";
    let y = 240;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 920 && line) {
        ctx.fillText(line, 80, y);
        line = word;
        y += 86;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 80, y);

    // Red divider
    const divY = Math.max(y + 44, 380);
    ctx.fillStyle = "#E10600";
    ctx.fillRect(80, divY, 120, 8);

    // Date & Venue metadata (with safe clipping / line wrapping)
    function drawWrapped(text: string, startY: number, maxW: number, lineH: number, maxLines = 2) {
      const tokens = text.split(" ");
      let row = "";
      let lineY = startY;
      let count = 0;
      for (const word of tokens) {
        const test = row ? `${row} ${word}` : word;
        if (ctx!.measureText(test).width > maxW && row) {
          ctx!.fillText(row, 80, lineY);
          row = word;
          lineY += lineH;
          count += 1;
          if (count >= maxLines - 1) break;
        } else {
          row = test;
        }
      }
      if (row) ctx!.fillText(row, 80, lineY, maxW);
      return lineY;
    }

    ctx.fillStyle = "#525252";
    ctx.font = "bold 24px monospace";
    ctx.fillText("DATE & TIME", 80, divY + 76);
    ctx.fillStyle = "#0A0A0A";
    ctx.font = "bold 34px Arial, sans-serif";
    const afterDate = drawWrapped(dateLabel, divY + 124, 920, 42, 2);

    ctx.fillStyle = "#525252";
    ctx.font = "bold 24px monospace";
    ctx.fillText("VENUE", 80, afterDate + 70);
    ctx.fillStyle = "#0A0A0A";
    ctx.font = "bold 34px Arial, sans-serif";
    drawWrapped(venue, afterDate + 118, 920, 42, 2);

    // White QR card
    const qrBoxY = 820;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#0A0A0A";
    ctx.lineWidth = 4;
    ctx.fillRect(320, qrBoxY, 440, 440);
    ctx.strokeRect(320, qrBoxY, 440, 440);
    ctx.drawImage(qrCanvas, 355, qrBoxY + 35, 370, 370);

    // Scan CTA
    ctx.fillStyle = "#0A0A0A";
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SCAN TO REGISTER ON EVENTHUB", canvas.width / 2, 1308);

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-poster.png`;
    link.click();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
      >
        <QrCode className="h-3.5 w-3.5" />
        QR Poster
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Download QR event poster"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-line-strong bg-bg p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                  Printable Noticeboard Poster
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-ink">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setOpen(false)}
                className="rounded-xl p-1.5 text-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center rounded-2xl border-2 border-ink bg-surface p-6 text-center space-y-4">
              <div className="rounded-xl bg-white p-3 shadow-sm border border-line">
                <QRCodeCanvas
                  ref={qrCanvasRef}
                  value={eventUrl}
                  size={200}
                  marginSize={1}
                />
              </div>
              <div className="text-xs text-muted">
                <p className="font-semibold text-ink">{dateLabel}</p>
                <p>{venue}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={downloadPoster}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              <Download className="h-4 w-4" />
              Download PNG Poster (1080×1350)
            </button>
          </div>
        </div>
      )}
    </>
  );
}

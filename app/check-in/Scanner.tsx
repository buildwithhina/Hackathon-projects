"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import jsQR from "jsqr";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
} from "lucide-react";
import { scanPass, type ScanResult } from "@/app/check-in/actions";

export function Scanner({
  events,
}: {
  events: { id: string; title: string }[];
}) {
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [camera, setCamera] = useState(false);
  const [cameraMessage, setCameraMessage] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult>();
  const video = useRef<HTMLVideoElement>(null);
  const submitLock = useRef(false);

  async function submit(value: string) {
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    setResult(undefined);
    try {
      setResult(await scanPass(eventId, value));
    } catch {
      setResult({ status: "error" });
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!camera) return;
    let active = true;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const player = video.current;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());

    async function start() {
      if (!navigator.mediaDevices || !player) {
        setCameraMessage(
          "Camera QR scanning is unavailable in this browser. Enter the pass code below."
        );
        setCamera(false);
        return;
      }
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Camera preview unavailable");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) return stop();
        player.srcObject = stream;
        await player.play();
        const read = () => {
          if (!active || !player) return;
          try {
            if (!player.videoWidth || !player.videoHeight) {
              timer = setTimeout(read, 200);
              return;
            }
            const scale = Math.min(
              1,
              720 / Math.max(player.videoWidth, player.videoHeight)
            );
            canvas.width = Math.round(player.videoWidth * scale);
            canvas.height = Math.round(player.videoHeight * scale);
            context.drawImage(player, 0, 0, canvas.width, canvas.height);
            const frame = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            const qr = jsQR(frame.data, frame.width, frame.height, {
              inversionAttempts: "dontInvert",
            });
            if (!active) return;
            if (qr) {
              setCode(qr.data);
              setCamera(false);
              return;
            }
            timer = setTimeout(read, 200);
          } catch {
            if (active) {
              setCameraMessage(
                "The camera couldn't read QR codes. Enter the pass code below."
              );
              setCamera(false);
            }
          }
        };
        read();
      } catch {
        if (active) {
          setCameraMessage(
            "Camera access failed. Check permissions or enter the pass code below."
          );
          setCamera(false);
        }
      }
    }

    void start();
    return () => {
      active = false;
      clearTimeout(timer);
      stop();
      if (player) player.srcObject = null;
    };
  }, [camera]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCamera(false);
    void submit(code);
  }

  const messages: Record<
    "checked_in" | "repeat" | "invalid" | "error" | "wrong_event" | "late",
    string
  > = {
    checked_in: "Check-in confirmed",
    repeat: "Pass already used",
    invalid: "Invalid pass for this event",
    error: "Check-in failed. Try again.",
    wrong_event: "This pass belongs to another event",
    late: "Late check-in confirmed",
  };

  if (!events.length) {
    return (
      <div className="rounded-3xl border border-dashed border-line-strong bg-surface/50 p-10 text-center text-sm text-muted">
        There are no published events available for check-in.
      </div>
    );
  }

  const isSuccess =
    result?.status === "checked_in" || result?.status === "late";

  return (
    <div className="rounded-3xl border border-line bg-surface p-7 sm:p-8 space-y-6 shadow-xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Event</span>
          <select
            value={eventId}
            disabled={busy || camera}
            onChange={(event) => {
              setEventId(event.target.value);
              setResult(undefined);
              setCode("");
            }}
            className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setCamera(!camera);
            setCameraMessage("");
          }}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
            camera
              ? "border-danger/45 bg-danger/10 text-danger"
              : "border-line-strong bg-surface-elevated text-ink hover:border-accent/50 hover:text-accent"
          }`}
        >
          {camera ? (
            <>
              <CameraOff className="h-4 w-4" /> Stop camera
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" /> Scan with camera
            </>
          )}
        </button>

        {camera && (
          <div className="overflow-hidden rounded-2xl border border-accent/40 bg-black">
            <video
              ref={video}
              className="aspect-video w-full object-cover"
              muted
              playsInline
            />
          </div>
        )}

        {cameraMessage && (
          <p
            role="status"
            className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning"
          >
            {cameraMessage}
          </p>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Pass code</span>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
            autoComplete="off"
            placeholder="eventhub:..."
            className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 font-mono text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-bold text-bg transition-all hover:bg-accent-hover disabled:opacity-55"
        >
          <QrCode className="h-4 w-4" />
          {busy ? "Checking..." : "Validate and check in"}
        </button>
      </form>

      {result && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border p-5 ${
            isSuccess
              ? "border-emerald-600/25 bg-emerald-50 text-emerald-800"
              : "border-warning/35 bg-warning/10 text-warning"
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <div className="space-y-1">
            <strong className="block text-sm">
              {messages[result.status]}
            </strong>
            {result.attendee && (
              <p className="text-xs opacity-90">
                {result.attendee} · {result.team}
              </p>
            )}
            {result.scanned_at && (
              <time
                dateTime={result.scanned_at}
                className="block font-mono text-[11px] opacity-75"
              >
                {new Date(result.scanned_at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}{" "}
                IST
              </time>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

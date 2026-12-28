"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function CountdownTimer({
  targetIso,
  label = "Closes in",
}: {
  targetIso: string;
  label?: string;
}) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const target = Date.parse(targetIso);
    const tick = () => setRemaining(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (remaining === null || remaining <= 0) return null;

  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="rounded-2xl border border-line bg-bg/60 p-4 space-y-2">
      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
        <Clock className="h-3.5 w-3.5" />
        {label}
      </p>
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { value: pad(days), unit: "Days" },
          { value: pad(hours), unit: "Hrs" },
          { value: pad(minutes), unit: "Min" },
          { value: pad(seconds), unit: "Sec" },
        ].map((box) => (
          <div
            key={box.unit}
            className="rounded-xl border border-line-strong bg-surface px-2 py-2"
          >
            <div className="font-mono text-lg font-bold text-ink">
              {box.value}
            </div>
            <div className="font-mono text-[9px] uppercase tracking-wider text-muted">
              {box.unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Star } from "lucide-react";

const LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export function StarRatingInput({
  name = "rating",
  defaultValue = 0,
  required = true,
}: {
  name?: string;
  defaultValue?: number;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [hover, setHover] = useState(0);

  const active = hover || value;

  return (
    <div className="space-y-1.5">
      <input
        type="number"
        name={name}
        value={value || ""}
        onChange={() => {}}
        required={required}
        min={1}
        max={5}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
      <div
        role="radiogroup"
        aria-label="Star rating"
        className="flex flex-wrap items-center gap-2"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= active;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star > 1 ? "s" : ""} — ${LABELS[star]}`}
              onMouseEnter={() => setHover(star)}
              onClick={() => setValue(star)}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-all ${
                filled
                  ? "border-accent bg-accent/10 text-accent scale-[1.03]"
                  : "border-line-strong bg-bg text-muted hover:border-ink hover:text-ink"
              }`}
            >
              <Star className={`h-5 w-5 ${filled ? "fill-accent" : ""}`} />
            </button>
          );
        })}

        <span className="ml-1 font-mono text-xs font-semibold text-muted">
          {active ? `${active}/5 · ${LABELS[active]}` : "Tap to rate"}
        </span>
      </div>
    </div>
  );
}

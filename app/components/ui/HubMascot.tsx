"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lightweight Swiss Minimal interactive EventHub mascot.
 * Eyes smoothly track the user's cursor across the screen.
 */
export function HubMascot() {
  const ref = useRef<HTMLDivElement>(null);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });
  const [happy, setHappy] = useState(false);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(5.5, Math.hypot(dx, dy) / 38);
      setPupil({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist });
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHappy(true)}
      onMouseLeave={() => setHappy(false)}
      className="relative flex h-44 w-44 cursor-pointer select-none items-center justify-center transition-transform duration-300 hover:scale-105"
      title="Hey there! Ready for your next event?"
    >
      {/* Subtle Swiss geometric halo */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full border border-ink/10 bg-white/80 shadow-[8px_8px_0px_0px_rgba(225,6,0,0.12)]"
      />

      <svg
        viewBox="0 0 180 180"
        className="relative h-40 w-40 drop-shadow-xs"
        aria-label="EventHub mascot character"
      >
        {/* Antenna / Signal Dot */}
        <line
          x1="90"
          y1="26"
          x2="90"
          y2="46"
          stroke="#0A0A0A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle
          cx="90"
          cy="22"
          r={happy ? 8 : 6.5}
          fill="#E10600"
          className="transition-all duration-200"
        />

        {/* Head / Swiss Ticket Bot */}
        <rect
          x="36"
          y="46"
          width="108"
          height="90"
          rx="26"
          fill="#FFFFFF"
          stroke="#0A0A0A"
          strokeWidth="4"
        />

        {/* Ear knobs */}
        <rect
          x="22"
          y="78"
          width="14"
          height="26"
          rx="7"
          fill="#0A0A0A"
        />
        <rect
          x="144"
          y="78"
          width="14"
          height="26"
          rx="7"
          fill="#E10600"
        />

        {/* Visor / Screen Face */}
        <rect
          x="50"
          y="64"
          width="80"
          height="46"
          rx="14"
          fill="#0A0A0A"
        />

        {/* Left Eye */}
        <circle cx="72" cy="87" r="10.5" fill="#FFFFFF" />
        <circle
          cx={72 + pupil.x}
          cy={87 + pupil.y}
          r="5"
          fill={happy ? "#E10600" : "#0A0A0A"}
          className="transition-colors duration-200"
        />
        <circle
          cx={70.5 + pupil.x}
          cy={85 + pupil.y}
          r="1.8"
          fill="#FFFFFF"
        />

        {/* Right Eye */}
        <circle cx="108" cy="87" r="10.5" fill="#FFFFFF" />
        <circle
          cx={108 + pupil.x}
          cy={87 + pupil.y}
          r="5"
          fill={happy ? "#E10600" : "#0A0A0A"}
          className="transition-colors duration-200"
        />
        <circle
          cx={106.5 + pupil.x}
          cy={85 + pupil.y}
          r="1.8"
          fill="#FFFFFF"
        />

        {/* Smile */}
        {happy ? (
          <path
            d="M 74 120 Q 90 133 106 120"
            fill="none"
            stroke="#E10600"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M 78 121 Q 90 128 102 121"
            fill="none"
            stroke="#0A0A0A"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Cute floating scarf/badge bar */}
        <rect
          x="64"
          y="142"
          width="52"
          height="14"
          rx="7"
          fill="#E10600"
        />
        <circle cx="76" cy="149" r="2.2" fill="#FFFFFF" />
        <circle cx="90" cy="149" r="2.2" fill="#FFFFFF" />
        <circle cx="104" cy="149" r="2.2" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

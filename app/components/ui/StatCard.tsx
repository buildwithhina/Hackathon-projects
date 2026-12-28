import type { ReactNode } from "react";

export function StatCard({
  icon,
  label,
  value,
  caption,
  tone = "accent",
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  caption: string;
  tone?: "accent" | "emerald" | "amber";
}) {
  const toneClasses =
    tone === "emerald"
      ? "border-emerald-600/20 bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "border-amber-600/20 bg-amber-50 text-amber-700"
        : "border-accent/25 bg-accent/10 text-accent";

  return (
    <article className="group relative overflow-hidden rounded-xl border border-line bg-bg p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-[6px_6px_0px_0px_rgba(10,10,10,0.06)]">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-4">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:scale-105 ${toneClasses}`}
        >
          {icon}
        </div>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {caption}
        </span>
      </div>
      <div className="mt-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
        <p className="tabular-nums mt-1 font-display text-3xl font-black tracking-tight text-ink sm:text-4xl">
          {value}
        </p>
      </div>
    </article>
  );
}

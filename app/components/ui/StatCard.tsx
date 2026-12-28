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
    <article className="group relative overflow-hidden rounded-2xl border border-line bg-surface/80 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-surface-elevated">
      <div className="flex items-start justify-between gap-4">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${toneClasses}`}
        >
          {icon}
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {caption}
        </span>
      </div>
      <div className="mt-5">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {value}
        </p>
      </div>
      <div className="pointer-events-none absolute -right-10 -bottom-10 h-28 w-28 rounded-full bg-accent/5 blur-2xl transition-opacity duration-300 group-hover:bg-accent/10" />
    </article>
  );
}

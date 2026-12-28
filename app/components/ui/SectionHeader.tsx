import type { ReactNode } from "react";

export function SectionHeader({
  eyebrow,
  title,
  accent,
  description,
  action,
  className = "",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        <span className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-accent">
          <span className="h-2 w-2 rounded-full bg-accent" />
          {eyebrow}
        </span>
        <h2 className="font-display text-3xl font-black tracking-[-0.04em] text-ink sm:text-4xl lg:text-5xl">
          {title}{" "}
          {accent ? <span className="text-accent">{accent}</span> : null}
        </h2>
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

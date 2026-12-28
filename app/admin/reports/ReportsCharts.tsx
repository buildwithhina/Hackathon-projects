"use client";

type TrendPoint = {
  label: string;
  count: number;
};

type BarItem = {
  label: string;
  value: number;
  pct: number;
};

export function ReportsCharts({
  registrationTrend,
  attendanceBars,
}: {
  registrationTrend: TrendPoint[];
  attendanceBars: BarItem[];
}) {
  const maxTrend = Math.max(1, ...registrationTrend.map((p) => p.count));
  const width = 520;
  const height = 160;
  const padX = 28;
  const padY = 18;
  const stepX =
    registrationTrend.length > 1
      ? (width - padX * 2) / (registrationTrend.length - 1)
      : 0;

  const polyline = registrationTrend
    .map((p, idx) => {
      const x = registrationTrend.length > 1 ? padX + idx * stepX : width / 2;
      const y = height - padY - (p.count / maxTrend) * (height - padY * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-3xl border border-line bg-surface p-6 space-y-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
            Registration Velocity
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">
            Last 14 Days Trend
          </h3>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label="Registration trend chart"
        >
          {[0, 0.5, 1].map((t) => {
            const y = height - padY - t * (height - padY * 2);
            return (
              <line
                key={t}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-line"
                strokeDasharray="3 4"
              />
            );
          })}

          {registrationTrend.length > 1 && (
            <polyline
              fill="none"
              stroke="#E10600"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyline}
            />
          )}

          {registrationTrend.map((p, idx) => {
            const x =
              registrationTrend.length > 1 ? padX + idx * stepX : width / 2;
            const y = height - padY - (p.count / maxTrend) * (height - padY * 2);
            return (
              <g key={p.label}>
                <circle cx={x} cy={y} r="3.5" fill="#E10600" />
                {(idx === 0 ||
                  idx === registrationTrend.length - 1 ||
                  idx === Math.floor(registrationTrend.length / 2)) && (
                  <text
                    x={x}
                    y={height - 2}
                    textAnchor="middle"
                    className="fill-muted font-mono text-[9px]"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 space-y-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
            Check-in Conversion
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">
            Top Events Attendance %
          </h3>
        </div>

        {attendanceBars.length === 0 ? (
          <p className="py-12 text-center text-xs text-muted">
            No attendance data yet for the selected filters.
          </p>
        ) : (
          <div className="space-y-3.5">
            {attendanceBars.slice(0, 5).map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-ink">
                    {item.label}
                  </span>
                  <span className="shrink-0 font-mono font-bold text-accent">
                    {item.pct}% ({item.value})
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full border border-line bg-bg">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, item.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

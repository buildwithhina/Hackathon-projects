import { EventShell } from "@/app/components/EventShell";

export function SwissSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <EventShell>
      <div className="space-y-8 animate-pulse">
        <div className="space-y-3 border-b border-line pb-6">
          <div className="h-3 w-28 rounded bg-surface-elevated" />
          <div className="h-10 w-64 rounded-lg bg-surface-elevated" />
          <div className="h-4 w-full max-w-md rounded bg-surface" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-line bg-bg"
            >
              <div className="aspect-[16/10] w-full bg-surface-elevated" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-surface-elevated" />
                <div className="h-3 w-full rounded bg-surface" />
                <div className="h-3 w-2/3 rounded bg-surface" />
                <div className="grid grid-cols-2 gap-2 pt-3">
                  <div className="h-9 rounded-lg bg-surface" />
                  <div className="h-9 rounded-lg bg-surface-elevated" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </EventShell>
  );
}

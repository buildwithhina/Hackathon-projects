import { EventShell } from "@/app/components/EventShell";

export default function Loading() {
  return (
    <EventShell>
      <div className="space-y-8 animate-pulse">
        <div className="h-6 w-40 rounded bg-surface-elevated" />
        <div className="aspect-[21/9] min-h-[240px] w-full rounded-3xl border border-line bg-surface-elevated" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="h-44 rounded-3xl border border-line bg-surface" />
            <div className="h-56 rounded-3xl border border-line bg-surface" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-80 rounded-3xl border border-line bg-surface" />
          </div>
        </div>
      </div>
    </EventShell>
  );
}

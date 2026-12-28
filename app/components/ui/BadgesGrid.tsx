import { Award, Flame, Sparkles, Trophy } from "lucide-react";

export function BadgesGrid({
  eventsCount,
  certificatesCount,
  rank,
}: {
  eventsCount: number;
  certificatesCount: number;
  rank?: number | null;
}) {
  const badges = [
    {
      title: "First Event",
      desc: "Registered for your first EventHub event",
      unlocked: eventsCount >= 1,
      icon: Sparkles,
    },
    {
      title: "3-Event Streak",
      desc: "Joined 3 or more campus events",
      unlocked: eventsCount >= 3,
      icon: Flame,
    },
    {
      title: "Verified Achiever",
      desc: "Earned a verified EventHub certificate",
      unlocked: certificatesCount >= 1,
      icon: Award,
    },
    {
      title: "Top 10 Campus",
      desc: "Ranked inside the EventHub Top 10",
      unlocked: Boolean(rank && rank <= 10),
      icon: Trophy,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {badges.map((badge) => {
        const Icon = badge.icon;
        return (
          <div
            key={badge.title}
            className={`flex items-center gap-3 rounded-2xl border p-4 transition-colors ${
              badge.unlocked
                ? "border-accent/40 bg-accent/10"
                : "border-line bg-bg/40 opacity-50"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                badge.unlocked
                  ? "border-accent/40 bg-accent text-white"
                  : "border-line-strong bg-surface text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <strong className="block text-sm text-ink">{badge.title}</strong>
              <span className="block truncate text-[11px] text-muted">
                {badge.desc}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

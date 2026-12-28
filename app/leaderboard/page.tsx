import Link from "next/link";
import { Award, CheckCircle2, Crown, Sparkles, Trophy } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Entry = {
  email: string;
  name: string;
  attended: number;
  certificates: number;
  points: number;
};

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let staffRole: string | undefined;
  if (user) {
    const { data: staff } = await supabase
      .from("eventhub_staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    staffRole = staff?.role;
  }

  const admin = createAdminClient();

  const [checkinsResult, certsResult] = await Promise.all([
    admin
      .from("team_members")
      .select("name,email,checked_in_at")
      .not("checked_in_at", "is", null),
    admin
      .from("certificates")
      .select("recipient_name,recipient_email"),
  ]);

  const board = new Map<string, Entry>();

  for (const row of checkinsResult.data ?? []) {
    const key = (row.email ?? "").trim().toLowerCase();
    if (!key) continue;
    const current = board.get(key) ?? {
      email: key,
      name: row.name || key.split("@")[0],
      attended: 0,
      certificates: 0,
      points: 0,
    };
    current.attended += 1;
    current.points += 50;
    board.set(key, current);
  }

  for (const cert of certsResult.data ?? []) {
    const key = (cert.recipient_email ?? "").trim().toLowerCase();
    if (!key) continue;
    const current = board.get(key) ?? {
      email: key,
      name: cert.recipient_name || key.split("@")[0],
      attended: 0,
      certificates: 0,
      points: 0,
    };
    current.certificates += 1;
    current.points += 100;
    board.set(key, current);
  }

  const rankings = [...board.values()]
    .sort((a, b) => b.points - a.points || b.attended - a.attended)
    .slice(0, 50);

  const top3 = rankings.slice(0, 3);

  return (
    <EventShell staff={staffRole} signedIn={Boolean(user)}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="Campus Rankings"
          title="EventHub"
          accent="Leaderboard"
          description="Top participants ranked by verified check-ins (+50 pts) and earned certificates (+100 pts)."
          action={
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" />
              Earn points
            </Link>
          }
        />

        {rankings.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
              <Trophy className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              Rankings will appear soon
            </h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Check in at campus events and earn certificates to claim the top spot on the EventHub leaderboard.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              Explore events
            </Link>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            <div className="grid gap-5 md:grid-cols-3">
              {top3.map((entry, idx) => (
                <article
                  key={`podium-${idx}-${entry.name}`}
                  className={`relative overflow-hidden rounded-3xl border p-6 text-center ${
                    idx === 0
                      ? "border-accent/50 bg-gradient-to-b from-accent/15 to-surface shadow-[0_24px_60px_-24px_rgba(10,10,10,0.08)]"
                      : "border-line bg-surface"
                  }`}
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10 text-accent">
                    {idx === 0 ? (
                      <Crown className="h-6 w-6" />
                    ) : (
                      <Trophy className="h-5 w-5" />
                    )}
                  </div>
                  <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-accent">
                    Rank #{idx + 1}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                    {entry.name}
                  </h2>
                  <p className="mt-3 font-display text-3xl font-extrabold text-accent">
                    {entry.points} <span className="text-sm font-medium text-muted">pts</span>
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      {entry.attended} attended
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-warning" />
                      {entry.certificates} certs
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
              {rankings.map((entry, idx) => (
                <article
                  key={`mobile-rank-${idx}-${entry.name}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="tabular-nums font-mono text-sm font-extrabold text-accent">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate font-display text-sm font-bold text-ink">
                        {entry.name}
                      </strong>
                      <span className="text-[11px] text-muted tabular-nums">
                        {entry.attended} attended · {entry.certificates} certs
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-extrabold text-ink tabular-nums">
                    {entry.points} pts
                  </span>
                </article>
              ))}
            </div>

            {/* Desktop Full Table */}
            <div className="hidden overflow-x-auto rounded-3xl border border-line bg-surface md:block">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b border-line bg-bg/70 font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">Participant</th>
                    <th className="px-6 py-4">Check-ins</th>
                    <th className="px-6 py-4">Certificates</th>
                    <th className="px-6 py-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rankings.map((entry, idx) => (
                    <tr
                      key={`rank-${idx}-${entry.name}`}
                      className="transition-colors hover:bg-surface-elevated/60"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-accent">
                        #{idx + 1}
                      </td>
                      <td className="px-6 py-4 font-medium text-ink">
                        {entry.name}
                      </td>
                      <td className="px-6 py-4 text-muted">
                        {entry.attended}
                      </td>
                      <td className="px-6 py-4 text-muted">
                        {entry.certificates}
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-ink">
                        {entry.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </EventShell>
  );
}

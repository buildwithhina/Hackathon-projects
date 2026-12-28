"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SwissSelect } from "@/app/components/ui/SwissSelect";

export type AuditItem = {
  id: string;
  action: string;
  target_type: string | null;
  actor_email: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

function readableAction(action: string) {
  return action
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(value: string) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value)) + " IST"
  );
}

export function AuditLogViewer({ logs }: { logs: AuditItem[] }) {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const actionOptions = useMemo(() => {
    const unique = [...new Set(logs.map((l) => l.action))].sort();
    return [
      { value: "all", label: "All actions" },
      ...unique.map((a) => ({ value: a, label: readableAction(a) })),
    ];
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== "all" && log.action !== actionFilter) return false;
      if (!q) return true;
      const haystack = [
        log.action,
        log.actor_email ?? "",
        log.target_type ?? "",
        JSON.stringify(log.details ?? {}),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor email, event title, or details..."
            className="h-[42px] w-full rounded-xl border border-line-strong bg-bg pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>
        <SwissSelect
          value={actionFilter}
          onChange={setActionFilter}
          options={actionOptions}
          ariaLabel="Filter by action type"
          className="sm:w-56"
        />
      </div>

      <p className="text-xs text-muted">
        Showing <strong className="text-ink">{filtered.length}</strong> of{" "}
        <strong className="text-ink">{logs.length}</strong> entries
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-bg p-10 text-center text-sm text-muted">
          No audit logs matched your search.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-bg">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Actor</th>
                <th className="px-4 py-3.5">Summary</th>
                <th className="px-4 py-3.5 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((log) => {
                const details = log.details ?? {};
                const summary = [
                  details.event_title ? `Event: ${details.event_title}` : "",
                  details.team_name ? `Team: ${details.team_name}` : "",
                  details.rating ? `Rating: ${details.rating}/5` : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <tr key={log.id} className="hover:bg-surface/60">
                    <td className="px-4 py-3.5">
                      <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                        {readableAction(log.action)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {log.actor_email ?? "System"}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {summary || log.target_type || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[11px] text-muted">
                      {formatDate(log.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

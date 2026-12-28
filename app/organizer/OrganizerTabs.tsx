"use client";

import { useState, type ReactNode } from "react";

type TabDef = {
  id: string;
  label: string;
  badge?: number;
  content: ReactNode;
};

export function OrganizerTabs({ tabs }: { tabs: TabDef[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");

  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Organizer event workspace"
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5"
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === current?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                isSelected
                  ? "bg-ink text-white shadow-sm"
                  : "text-muted hover:bg-bg hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    isSelected
                      ? "bg-accent text-white"
                      : "bg-accent/15 text-accent"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">{current?.content}</div>
    </div>
  );
}

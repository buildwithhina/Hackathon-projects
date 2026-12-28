"use client";

import { useState, useTransition } from "react";
import { CheckCheck, XCircle } from "lucide-react";
import { bulkUpdateRegistrationStatus } from "@/app/organizer/actions";

type PendingReg = {
  id: string;
  team_name: string;
  leader_name: string | null;
  leader_email: string | null;
  created_at_label: string;
};

export function PendingApprovalsManager({
  eventId,
  items,
}: {
  eventId: string;
  items: PendingReg[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [statusMsg, setStatusMsg] = useState("");

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleAll() {
    setSelectedIds(allSelected ? [] : items.map((i) => i.id));
  }

  function runAction(ids: string[], action: "approve" | "reject") {
    if (!ids.length) return;
    setStatusMsg("");
    startTransition(async () => {
      const msg = await bulkUpdateRegistrationStatus(eventId, ids, action);
      setStatusMsg(msg);
      setSelectedIds([]);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-4 py-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
          />
          Select all ({selectedIds.length}/{items.length})
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending || selectedIds.length === 0}
            onClick={() => runAction(selectedIds, "approve")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Approve selected
          </button>
          <button
            type="button"
            disabled={pending || selectedIds.length === 0}
            onClick={() => runAction(selectedIds, "reject")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 bg-bg px-3.5 py-2 text-xs font-semibold text-danger hover:bg-danger hover:text-white disabled:opacity-45"
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject selected
          </button>
        </div>
      </div>

      {statusMsg && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {statusMsg}
        </p>
      )}

      <div className="divide-y divide-line">
        {items.map((reg) => {
          const checked = selectedIds.includes(reg.id);
          return (
            <div
              key={reg.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleOne(reg.id)}
                  className="mt-1 h-4 w-4 rounded border-line-strong accent-[#e10600]"
                />
                <div>
                  <strong className="block text-sm font-bold text-ink">
                    {reg.team_name}
                  </strong>
                  <p className="text-xs text-muted">
                    {reg.leader_name || "Leader"}
                    {reg.leader_email ? ` · ${reg.leader_email}` : ""} ·{" "}
                    {reg.created_at_label}
                  </p>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => runAction([reg.id], "approve")}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => runAction([reg.id], "reject")}
                  className="rounded-lg border border-danger/40 bg-bg px-3.5 py-2 text-xs font-semibold text-danger hover:bg-danger hover:text-white disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

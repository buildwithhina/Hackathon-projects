"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";

const options = [
  { value: "soonest", label: "Soonest first" },
  { value: "latest", label: "Latest first" },
  { value: "rated", label: "Highest rated" },
];

export function SortDropdown({
  value,
  past,
  type,
  q,
}: {
  value: string;
  past: boolean;
  type: string;
  q: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function selectOption(nextValue: string) {
    setOpen(false);
    const qs = new URLSearchParams();
    if (past) qs.set("view", "past");
    if (type && type !== "all") qs.set("type", type);
    if (q) qs.set("q", q);
    if (nextValue !== "soonest") qs.set("sort", nextValue);
    const str = qs.toString();
    router.push(str ? `/dashboard?${str}` : "/dashboard");
  }

  return (
    <div ref={ref} className="relative">
      <input type="hidden" name="sort" value={selected.value} />
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex h-[42px] w-full min-w-[180px] items-center justify-between gap-2 rounded-xl border bg-bg px-4 text-sm font-medium text-ink transition-colors sm:w-auto ${
          open
            ? "border-accent ring-2 ring-accent/15"
            : "border-line-strong hover:border-ink"
        }`}
      >
        <span className="truncate">
          <span className="text-muted">Sort: </span>
          {selected.label}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
            open ? "rotate-180 text-accent" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-30 mt-2 w-full min-w-[190px] overflow-hidden rounded-xl border border-line-strong bg-bg p-1.5 shadow-[0_12px_32px_-8px_rgba(10,10,10,0.14)]"
        >
          {options.map((opt) => {
            const active = opt.value === selected.value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => selectOption(opt.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-accent/10 font-semibold text-accent"
                      : "text-ink hover:bg-surface"
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

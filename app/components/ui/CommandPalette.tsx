"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Bookmark,
  Calendar,
  Compass,
  LayoutDashboard,
  QrCode,
  Search,
  Trophy,
  User,
  X,
} from "lucide-react";

const items = [
  { href: "/explore", label: "Explore Opportunities", icon: Compass, group: "Discover" },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Discover" },
  { href: "/leaderboard", label: "Campus Leaderboard", icon: Trophy, group: "Discover" },
  { href: "/verify", label: "Verify Certificate", icon: Award, group: "Discover" },
  { href: "/saved", label: "Saved Events", icon: Bookmark, group: "Student" },
  { href: "/my-registrations", label: "My Registrations & QR Passes", icon: QrCode, group: "Student" },
  { href: "/my-submissions", label: "My Project Submissions", icon: Award, group: "Student" },
  { href: "/my-achievements", label: "My Achievements & Certificates", icon: Award, group: "Student" },
  { href: "/notifications", label: "Notifications", icon: Bell, group: "Student" },
  { href: "/profile", label: "My Profile & Portfolio", icon: User, group: "Student" },
  { href: "/organizer", label: "Organizer Studio", icon: Calendar, group: "Staff" },
  { href: "/organizer/judging", label: "Judging & Scoring", icon: Trophy, group: "Staff" },
  { href: "/check-in", label: "Venue QR Check-in", icon: QrCode, group: "Staff" },
  { href: "/check-in/live", label: "Live Check-in Analytics", icon: LayoutDashboard, group: "Staff" },
  { href: "/admin/audit", label: "Admin Audit Log", icon: Calendar, group: "Admin" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const needle = query.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !needle ||
      item.label.toLowerCase().includes(needle) ||
      item.group.toLowerCase().includes(needle)
  );

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="hidden items-center gap-2 rounded-lg border border-line bg-surface/70 px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink xl:inline-flex"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Search...</span>
        <kbd className="rounded border border-line-strong bg-bg px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-bg/80 px-4 pt-24 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4 w-4 text-accent" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a page or tool..."
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-muted">
                  No matching pages found.
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => go(item.href)}
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm text-ink transition-colors hover:bg-surface-elevated hover:text-accent"
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-accent/80" />
                        {item.label}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

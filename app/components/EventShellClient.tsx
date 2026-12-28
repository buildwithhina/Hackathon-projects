"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  Compass,
  LogOut,
  Menu,
  QrCode,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CommandPalette } from "@/app/components/ui/CommandPalette";
import { InteractiveCanvasBg } from "@/app/components/ui/InteractiveCanvasBg";

type StaffRole = "admin" | "organizer" | "volunteer";

type NavItem = {
  href: string;
  label: string;
};

export function EventShellClient({
  children,
  staff,
  signedIn,
  unreadCount = 0,
}: {
  children: ReactNode;
  staff?: string;
  signedIn?: boolean;
  unreadCount?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = staff === "admin";
  const isOrganizer = staff === "organizer";
  const isVolunteer = staff === "volunteer";
  const isStaff = isAdmin || isOrganizer || isVolunteer;
  const isLoggedIn = Boolean(signedIn || isStaff);
  const role = isStaff ? (staff as StaffRole) : null;

  const navItems: NavItem[] = !isLoggedIn
    ? [
      { href: "/explore", label: "Explore" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/signup?portal=organizer", label: "Host Event" },
      { href: "/login", label: "Sign in" },
    ]
    : !role
      ? [
        { href: "/dashboard", label: "Explore" },
        { href: "/saved", label: "Saved" },
        { href: "/leaderboard", label: "Leaderboard" },
        { href: "/my-registrations", label: "Registrations" },
        { href: "/my-achievements", label: "Achievements" },
        { href: "/profile", label: "Profile" },
      ]
      : isAdmin
        ? [
          { href: "/admin", label: "Overview" },
          { href: "/admin/events", label: "Events" },
          { href: "/admin/registrations", label: "Registrations" },
          { href: "/admin/users", label: "Users" },
          { href: "/admin/waitlist", label: "Waitlist" },
          { href: "/admin/feedback", label: "Feedback" },
          { href: "/check-in", label: "Check-in" },
        ]
        : isOrganizer
          ? [
            { href: "/organizer", label: "Dashboard" },
            { href: "/organizer/judging", label: "Judging" },
            { href: "/check-in", label: "Check-in" },
            { href: "/check-in/live", label: "Live" },
          ]
          : [{ href: "/check-in", label: "Check-in" }];

  async function handleSignOut() {
    const { error } = await createClient().auth.signOut();

    if (error) {
      console.error("Sign out failed:", error.message);
      return;
    }

    setMobileOpen(false);
    router.replace("/");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
        <div className="relative min-h-screen overflow-x-clip bg-bg text-ink">
          <InteractiveCanvasBg />
          {/* Subtle ambient top glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-0"
          />

            {/* Sticky Glass Header */}
            <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/85 backdrop-blur-xl">
              <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Link
                  href="/"
                  className="group inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-ink"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white transition-transform duration-200 group-hover:scale-105">
                    <Sparkles className="h-4.5 w-4.5 stroke-[2.5]" />
                  </span>
                  <span>
                    Event<span className="text-accent">Hub</span>
                  </span>
                </Link>

                      {/* Desktop Navigation */}
                      <nav
                        aria-label="Main navigation"
                        className="hidden items-center gap-1 lg:flex"
                      >
                        <CommandPalette />
                        {navItems.map((item, idx) => {
                          const active = isActive(item.href) && !(idx === 1 && item.label === "Manage Events");
                          return (
                            <Link
                              key={`${item.href}-${item.label}`}
                              href={item.href}
                              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${active
                                  ? "border-b-2 border-accent text-ink font-semibold"
                                  : "text-muted hover:text-ink"
                                }`}
                            >
                              {item.label}
                            </Link>
                          );
                        })}

                        {isLoggedIn && (
              <Link
                href="/notifications"
                aria-label="Notifications"
                className={`relative ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                  isActive("/notifications")
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-line bg-surface/70 text-muted hover:border-line-strong hover:text-ink"
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-white shadow-sm">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            )}

                            {!isLoggedIn ? (
              <Link
                href="/signup"
                className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-white transition-all duration-200 hover:bg-accent-hover hover:shadow-[0_8px_24px_-8px_rgba(10,10,10,0.08)]"
              >
                Create account
                <ArrowUpRight className="h-4 w-4" />
              </Link>
                          ) : (
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="ml-2 inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface/80 px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-danger/50 hover:text-danger"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Sign out
                          </button>
            )}
                        </nav>

                            {/* Mobile Controls */}
                            <div className="flex items-center gap-2 lg:hidden">
                              {isLoggedIn && (
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            )}
                            <button
                              type="button"
                              onClick={() => setMobileOpen((open) => !open)}
                              aria-label={mobileOpen ? "Close menu" : "Open menu"}
                              aria-expanded={mobileOpen}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-accent/50"
                            >
                              {mobileOpen ? (
                                <X className="h-5 w-5" />
                              ) : (
                                <Menu className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                        </div>

        {/* Mobile Drawer */}
                      <AnimatePresence>
                        {mobileOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden border-t border-line bg-bg/95 backdrop-blur-xl lg:hidden"
                          >
                            <nav
                              aria-label="Mobile navigation"
                              className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
                            >
                              {navItems.map((item) => (
                                <Link
                                  key={`mobile-${item.href}-${item.label}`}
                                  href={item.href}
                                  onClick={() => setMobileOpen(false)}
                                  className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive(item.href)
                                      ? "bg-surface-elevated text-accent"
                                      : "text-muted hover:bg-surface hover:text-ink"
                                    }`}
                                >
                                  {item.label}
                                </Link>
                              ))}

                              {!isLoggedIn ? (
                                <Link
                                  href="/signup"
                                  onClick={() => setMobileOpen(false)}
                                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white"
                                >
                                  Create account
                                  <ArrowUpRight className="h-4 w-4" />
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={handleSignOut}
                                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium text-ink hover:border-danger/50 hover:text-danger"
                                >
                                  <LogOut className="h-4 w-4" />
                                  Sign out
                                </button>
                              )}
                            </nav>
                          </motion.div>
                        )}
                    </AnimatePresence>
                  </header>

                <main className="relative z-10 mx-auto min-h-[70vh] max-w-7xl px-4 pt-8 pb-24 sm:px-6 sm:pt-12 lg:px-8 lg:pb-20">
                  {children}
                </main>

                {/* Mobile Bottom Tab Bar (Student View) */}
                {isLoggedIn && !isStaff && (
                  <nav
                    aria-label="Mobile bottom navigation"
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur-xl lg:hidden print:hidden"
                  >
                    <div className="mx-auto grid max-w-md grid-cols-5">
                      {[
                        { href: "/dashboard", label: "Explore", icon: Compass },
                        { href: "/saved", label: "Saved", icon: Bookmark },
                        { href: "/my-registrations", label: "Passes", icon: QrCode },
                        { href: "/notifications", label: "Alerts", icon: Bell },
                        { href: "/profile", label: "Profile", icon: User },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = isActive(tab.href);
                        return (
                          <Link
                            key={tab.href}
                            href={tab.href}
                            className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors ${
                              active ? "text-accent" : "text-muted hover:text-ink"
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                            <span>{tab.label}</span>
                            {tab.href === "/notifications" && unreadCount > 0 && (
                              <span className="absolute top-1.5 right-[26%] h-2 w-2 rounded-full bg-accent" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </nav>
                )}
              </div>
              );
}

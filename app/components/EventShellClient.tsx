
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

type StaffRole = "admin" | "organizer" | "volunteer";

function SignOutButton({
  onSignOut,
}: {
  onSignOut: () => Promise<void>;
}) {
  return (
    <button
      className="eh-nav-button"
      type="button"
      onClick={onSignOut}
    >
      Sign out <span aria-hidden="true">↗</span>
    </button>
  );
}

function NotificationLink({ unreadCount }: { unreadCount: number }) {
  return (
    <Link
      href="/notifications"
      className="eh-nav-link eh-notification-nav"
    >
      Notifications
      {unreadCount > 0 && (
        <span className="eh-notification-count">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}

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

  const isAdmin = staff === "admin";
  const isOrganizer = staff === "organizer";
  const isVolunteer = staff === "volunteer";
  const isStaff = isAdmin || isOrganizer || isVolunteer;
  const isLoggedIn = Boolean(signedIn || isStaff);
  const role = isStaff ? (staff as StaffRole) : null;

  async function handleSignOut() {
    const { error } = await createClient().auth.signOut();

    if (error) {
      console.error("Sign out failed:", error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="eh-shell">
      <header className="eh-header">
        <Link href="/" className="eh-brand">
          <span aria-hidden="true">E</span>
          EventHub
        </Link>

        <nav className="eh-main-nav" aria-label="Main navigation">
          {!isLoggedIn && (
            <>
              <Link href="/dashboard" className="eh-nav-link">
                Explore
              </Link>
              <Link href="/login" className="eh-nav-link">
                Sign in
              </Link>
              <Link href="/signup" className="eh-nav-cta">
                Create account <span aria-hidden="true">↗</span>
              </Link>
            </>
          )}

          {isLoggedIn && !role && (
            <>
              <Link href="/dashboard" className="eh-nav-link">
                Explore Events
              </Link>
              <Link href="/my-registrations" className="eh-nav-link">
                My registrations
              </Link>
              <Link href="/my-achievements" className="eh-nav-link">
                My achievements
              </Link>
              <NotificationLink unreadCount={unreadCount} />
              <SignOutButton onSignOut={handleSignOut} />
            </>
          )}

          {isLoggedIn && isAdmin && (
            <>
              <Link href="/admin" className="eh-nav-link">
                Admin Dashboard
              </Link>
              <Link href="/admin/events" className="eh-nav-link">
                Events
              </Link>
              <Link href="/admin/registrations" className="eh-nav-link">
                Registrations
              </Link>
              <Link href="/admin/users" className="eh-nav-link">
                Users
              </Link>
              <Link href="/admin/waitlist" className="eh-nav-link">
                Waitlist
              </Link>
              <Link href="/check-in" className="eh-nav-link">
                Check-in
              </Link>
              <NotificationLink unreadCount={unreadCount} />
              <SignOutButton onSignOut={handleSignOut} />
            </>
          )}

          {isLoggedIn && isOrganizer && (
            <>
              <Link href="/organizer" className="eh-nav-link">
                Organizer Dashboard
              </Link>
              <Link href="/organizer" className="eh-nav-link">
                Manage Events
              </Link>
              <Link href="/check-in" className="eh-nav-link">
                Check-in
              </Link>
              <NotificationLink unreadCount={unreadCount} />
              <SignOutButton onSignOut={handleSignOut} />
            </>
          )}

          {isLoggedIn && isVolunteer && (
            <>
              <Link href="/check-in" className="eh-nav-link">
                Check-in
              </Link>
              <NotificationLink unreadCount={unreadCount} />
              <SignOutButton onSignOut={handleSignOut} />
            </>
          )}
        </nav>
      </header>

      <main className="eh-main">{children}</main>
    </div>
  );
}

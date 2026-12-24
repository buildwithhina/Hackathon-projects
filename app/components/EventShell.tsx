
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/components/session";

type StaffRole = "admin" | "organizer" | "volunteer";

export function EventShell({
  children,
  staff,
  signedIn,
}: {
  children: ReactNode;
  staff?: string;
  signedIn?: boolean;
}) {
  const isAdmin = staff === "admin";
  const isOrganizer = staff === "organizer";
  const isVolunteer = staff === "volunteer";
  const isStaff = isAdmin || isOrganizer || isVolunteer;

  const role = isStaff ? (staff as StaffRole) : null;

  return (
    <div className="eh-shell">
      <header className="eh-header">
        <Link href="/" className="eh-brand">
          <span aria-hidden="true">E</span>
          EventHub
        </Link>

        <nav className="eh-main-nav" aria-label="Main navigation">
          {!signedIn && (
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

          {signedIn && !role && (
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

              <form action={signOut}>
                <button className="eh-nav-button" type="submit">
                  Sign out <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          )}

          {signedIn && isAdmin && (
            <>
              <Link href="/admin" className="eh-nav-link">
                Admin Dashboard
              </Link>

              <Link href="/organizer" className="eh-nav-link">
                Manage Events
              </Link>

              <Link href="/check-in" className="eh-nav-link">
                Check-in
              </Link>

              <form action={signOut}>
                <button className="eh-nav-button" type="submit">
                  Sign out <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          )}

          {signedIn && isOrganizer && (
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

              <form action={signOut}>
                <button className="eh-nav-button" type="submit">
                  Sign out <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          )}

          {signedIn && isVolunteer && (
            <>
              <Link href="/check-in" className="eh-nav-link">
                Check-in
              </Link>

              <form action={signOut}>
                <button className="eh-nav-button" type="submit">
                  Sign out <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          )}
        </nav>
      </header>

      <main className="eh-main">{children}</main>
    </div>
  );
}


import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/components/session";

export function EventShell({
  children,
  staff,
  signedIn,
}: {
  children: ReactNode;
  staff?: string;
  signedIn?: boolean;
}) {
  return (
    <div className="eh-shell">
      <header className="eh-header">
        <Link href="/" className="eh-brand">
          <span aria-hidden="true">E</span>
          EventHub
        </Link>

        <nav className="eh-main-nav" aria-label="Main navigation">
          <Link href="/dashboard" className="eh-nav-link">
            Explore
          </Link>

          {signedIn ? (
            <>
              <Link href="/my-registrations" className="eh-nav-link">
                My registrations
              </Link>

              {staff && (
                <Link href="/check-in" className="eh-nav-link">
                  Check-in
                </Link>
              )}

              {staff === "organizer" && (
                <Link href="/organizer" className="eh-nav-link">
                  Organizer
                </Link>
              )}

              <form action={signOut}>
                <button
                  className="eh-nav-button"
                  type="submit"
                >
                  Sign out <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="eh-nav-link">
                Sign in
              </Link>

              <Link href="/signup" className="eh-nav-cta">
                Create account <span aria-hidden="true">↗</span>
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="eh-main">{children}</main>
    </div>
  );
}

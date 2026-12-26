
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { EventShellClient } from "@/app/components/EventShellClient";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Detect a verified password recovery event.
  useEffect(() => {
    const { auth } = createClient();

    const {
      data: { subscription },
    } = auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
        setMessage("");
      }

      if (event === "SIGNED_OUT") {
        setRecoveryMode(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Send password reset email.
  async function sendResetLink(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      const { auth } = createClient();

      const redirectUrl =
        `${window.location.origin}/forgot-password`;

      const { error } = await auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      if (error) throw error;

      setMessage(
        "Password reset link sent! Please check your email inbox."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not send reset link. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  // Update password after recovery verification.
  async function updatePassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const { auth } = createClient();

      const { error } = await auth.updateUser({
        password,
      });

      if (error) throw error;

      await auth.signOut({ scope: "local" });

      router.replace("/login?message=password-updated");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not update password. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <EventShellClient>
      <section className="eh-panel eh-auth eh-form">
        <h1>
          {recoveryMode
            ? "Create a new password"
            : "Forgot password?"}
        </h1>

        <p>
          {recoveryMode
            ? "Enter your new password below."
            : "Enter your registered email address. We will send you a password reset link."}
        </p>

        {recoveryMode ? (
          <form onSubmit={updatePassword}>
            <fieldset disabled={busy}>
              <label>
                New password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>

              <label>
                Confirm new password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>

              <button type="submit" className="eh-button">
                {busy ? "Updating..." : "Update password"}
              </button>
            </fieldset>
          </form>
        ) : (
          <form onSubmit={sendResetLink}>
            <fieldset disabled={busy}>
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="Enter your email"
                />
              </label>

              <button type="submit" className="eh-button">
                {busy ? "Sending..." : "Send reset link"}
              </button>
            </fieldset>
          </form>
        )}

        {message && (
          <p className="eh-notice" role="status">
            {message}
          </p>
        )}

        <Link className="eh-back" href="/login">
          Back to login
        </Link>
      </section>
    </EventShellClient>
  );
}

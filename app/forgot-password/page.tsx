"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, KeyRound, Mail } from "lucide-react";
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

  async function sendResetLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      const { auth } = createClient();
      const redirectUrl = new URL(
        "/forgot-password",
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin
      ).href;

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

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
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
      const { error } = await auth.updateUser({ password });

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
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-md py-6 sm:py-12"
      >
        <div className="rounded-3xl border border-line bg-surface p-8 shadow-2xl space-y-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
              {recoveryMode ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <Mail className="h-5 w-5" />
              )}
            </div>
            <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {recoveryMode ? "Create a new password" : "Forgot password?"}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {recoveryMode
                ? "Enter your new password below."
                : "Enter your registered email address and we'll send you a reset link."}
            </p>
          </div>

          {recoveryMode ? (
            <form onSubmit={updatePassword}>
              <fieldset disabled={busy} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-muted">
                    New password
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-muted">
                    Confirm new password
                  </span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-bg hover:bg-accent-hover disabled:opacity-55"
                >
                  {busy ? "Updating..." : "Update password"}
                  {!busy && <ArrowUpRight className="h-4 w-4" />}
                </button>
              </fieldset>
            </form>
          ) : (
            <form onSubmit={sendResetLink}>
              <fieldset disabled={busy} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-muted">
                    Email address
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="you@campus.edu"
                    className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-bg hover:bg-accent-hover disabled:opacity-55"
                >
                  {busy ? "Sending..." : "Send reset link"}
                  {!busy && <ArrowUpRight className="h-4 w-4" />}
                </button>
              </fieldset>
            </form>
          )}

          {message && (
            <p
              role="status"
              className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-xs leading-relaxed text-ink"
            >
              {message}
            </p>
          )}

          <div className="border-t border-line pt-5 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
          </div>
        </div>
      </motion.section>
    </EventShellClient>
  );
}

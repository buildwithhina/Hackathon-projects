
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authDestination } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/client";
import { EventShell } from "@/app/components/EventShell";

type Portal = "student" | "organizer" | "volunteer";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const query = useSearchParams();
  const signup = mode === "signup";

  const requestedPortal = query.get("portal");
  const portal: Portal | null =
    requestedPortal === "student" ||
    requestedPortal === "organizer" ||
    requestedPortal === "volunteer"
      ? requestedPortal
      : signup
        ? "student"
        : null;

  const next = authDestination(query.get("next"));

  const [message, setMessage] = useState(
     query.get("error") === "auth"
    ? "Sign-in couldn't finish. Please try again."
    : query.get("error") === "unauthorized"
      ? "This account doesn't have access to the selected portal. Please use the correct portal or contact your club administrator."
      : ""
  );
  const [busy, setBusy] = useState(false);

  function callback() {
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", next);
    url.searchParams.set("portal", portal ?? "student");
    return url.toString();
  }

  function goToEvent(destination: string) {
    router.replace(destination);
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const supabase = createClient();

    setMessage("");
    setBusy(true);

    try {
      if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: form.get("fullName"),
            },
            emailRedirectTo: callback(),
          },
        });

        if (error) throw error;

        if (data.session) {
          goToEvent(next);
        } else {
          setMessage(
            "Check your email to verify your account and continue."
          );
        }

        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Couldn't verify your account. Please try again.");
      }

      if (portal === "organizer" || portal === "volunteer") {
        const { data: staff, error: staffError } = await supabase
          .from("eventhub_staff")
          .select("role")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (staffError) throw staffError;

        const role = staff?.role;

        if (portal === "organizer") {
          if (role !== "admin" && role !== "organizer") {
            setMessage(
              "This account doesn't have Club Admin or Organizer access. Please use Student Login or contact your club administrator."
            );
            return;
          }

          goToEvent("/organizer");
          return;
        }

        if (
          role !== "admin" &&
          role !== "organizer" &&
          role !== "volunteer"
        ) {
          setMessage(
            "This account doesn't have Volunteer or staff access. Please use Student Login or contact your club administrator."
          );
          return;
        }

        goToEvent("/check-in");
        return;
      }

      goToEvent(next);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Couldn't sign in. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google") {
    setMessage("");
    setBusy(true);

    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callback(),
        },
      });

      if (error) throw error;
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Couldn't start sign-in. Please try again."
      );
      setBusy(false);
    }
  }

  // Login portal selection screen
  if (!signup && !portal) {
    return (
      <EventShell>
        <section className="eh-panel eh-auth">
          <h1>Welcome to EventHub</h1>
          <p>Choose your portal to continue.</p>

          <div className="eh-auth-providers">
            <Link
              className="eh-button"
              href="/login?portal=student"
            >
              Student / Participant Login
            </Link>

            <Link
              className="eh-button secondary"
              href="/login?portal=organizer"
            >
              Club Admin / Organizer Login
            </Link>

            <Link
              className="eh-button secondary"
              href="/login?portal=volunteer"
            >
              Volunteer Login
            </Link>
          </div>

          <p>
            New to EventHub?{" "}
            <Link className="eh-back" href="/signup">
              Create a student account
            </Link>
          </p>
        </section>
      </EventShell>
    );
  }

  const heading = signup
    ? "Create your student account"
    : portal === "organizer"
      ? "Club Admin / Organizer Login"
      : portal === "volunteer"
        ? "Volunteer Login"
        : "Student / Participant Login";

  return (
    <EventShell>
      <section className="eh-panel eh-auth eh-form">
        <h1>{heading}</h1>

        <div className="eh-auth-providers">
          <button
            type="button"
            className="eh-button secondary"
            disabled={busy}
            onClick={() => social("google")}
          >
            Continue with Google
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <fieldset disabled={busy}>
            {signup && (
              <label>
                Full name
                <input
                  name="fullName"
                  required
                  maxLength={100}
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email
              <input
                name="email"
                required
                type="email"
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                name="password"
                required
                minLength={signup ? 8 : undefined}
                type="password"
                autoComplete={
                  signup ? "new-password" : "current-password"
                }
              />
            </label>

            {!signup && (
              <div style={{ textAlign: "right", marginBottom: "12px" }}>
                <Link className="eh-back" href="/forgot-password">
                  Forgot password?
                </Link>
              </div>
            )}

            <button type="submit" className="eh-button">
              {busy
                ? "Please wait..."
                : signup
                  ? "Create student account"
                  : "Sign in"}
            </button>
          </fieldset>
        </form>

        {message && (
          <p className="eh-notice" role="status">
            {message}
          </p>
        )}

        {signup ? (
          <Link className="eh-back" href="/login?portal=student">
            Already have an account? Sign in
          </Link>
        ) : (
          <>
            {portal === "student" && (
              <Link className="eh-back" href="/signup">
                New to EventHub? Create a student account
              </Link>
            )}

            <Link className="eh-back" href="/login">
              ← Back to portal selection
            </Link>
          </>
        )}
      </section>
    </EventShell>
  );
}

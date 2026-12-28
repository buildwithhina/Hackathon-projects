"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarPlus,
  CheckCircle2,
  GraduationCap,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { authDestination } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/client";
import { EventShellClient } from "@/app/components/EventShellClient";
import { registerOrganizerRole } from "@/app/signup/actions";

type Portal = "student" | "organizer" | "volunteer";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const query = useSearchParams();
  const signup = mode === "signup";

  const requestedPortal = query.get("portal") ?? query.get("role");

  const portal: Portal | null =
    requestedPortal === "student" ||
    requestedPortal === "organizer" ||
    (requestedPortal === "volunteer" && !signup)
      ? requestedPortal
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
    const url = new URL(
      "/auth/callback",
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin
    );
    url.searchParams.set("next", next);
    url.searchParams.set(
      "portal",
      signup && portal === "organizer"
        ? "signup-organizer"
        : portal ?? "student"
    );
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
              account_type: portal === "organizer" ? "organizer" : "student",
            },
            emailRedirectTo: callback(),
          },
        });

        if (error) throw error;

        if (data.session) {
          if (portal === "organizer") {
            const roleResult = await registerOrganizerRole();
            if (!roleResult.ok) {
              setMessage(
                roleResult.error ??
                  "Account created, but organizer access could not be activated."
              );
              return;
            }
            goToEvent("/organizer");
            return;
          }

          goToEvent(next);
        } else {
          setMessage(
            portal === "organizer"
              ? "Check your email to verify your organizer account. You'll be taken straight to the Organizer Studio once confirmed."
              : "Check your email to verify your account and continue."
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
            await supabase.auth.signOut();
            setMessage(
              "This account doesn't have Club Admin or Organizer access. Please use Student Login or create an Organizer account."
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
          await supabase.auth.signOut();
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

  // SIGNUP: Role selection screen (Student vs Organizer)
  if (signup && !portal) {
    const roles = [
      {
        href: "/signup?portal=student",
        title: "Student / Participant",
        badge: "Most popular",
        description:
          "Discover hackathons, competitions & workshops, register your team, get QR passes, and earn verified certificates.",
        perks: [
          "Browse & join campus events",
          "Team registration & waitlists",
          "QR entry passes & certificates",
        ],
        icon: GraduationCap,
        featured: true,
      },
      {
        href: "/signup?portal=organizer",
        title: "Organizer / Host",
        badge: "Host events",
        description:
          "Create and publish hackathons, competitions, and workshops, manage attendees, scan QR passes, and issue certificates.",
        perks: [
          "Publish unlimited campus events",
          "Track registrations & attendance",
          "Issue verifiable certificates",
        ],
        icon: CalendarPlus,
        featured: false,
      },
    ];

    return (
      <EventShellClient>
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl py-6 sm:py-12"
        >
          <div className="rounded-3xl border border-line bg-surface p-8 shadow-2xl sm:p-10">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                Join EventHub
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Create your account
              </h1>
              <p className="mt-2 text-sm text-muted">
                Choose how you want to use EventHub to get started.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {roles.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex flex-col justify-between rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-1 ${
                      item.featured
                        ? "border-accent/45 bg-accent/10 hover:bg-accent/15 hover:shadow-[0_20px_50px_-24px_rgba(10,10,10,0.08)]"
                        : "border-line-strong bg-surface-elevated hover:border-accent/45"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                            item.featured
                              ? "border-accent/40 bg-accent text-white"
                              : "border-line-strong bg-surface text-accent"
                          }`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <span className="rounded-full border border-line-strong bg-bg/70 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                          {item.badge}
                        </span>
                      </div>

                      <h2 className="mt-5 font-display text-xl font-bold text-ink">
                        {item.title}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        {item.description}
                      </p>

                      <ul className="mt-4 space-y-2">
                        {item.perks.map((perk) => (
                          <li
                            key={perk}
                            className="flex items-center gap-2 text-xs text-ink/90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <span className="mt-6 inline-flex items-center justify-between rounded-xl border border-line-strong bg-bg/60 px-4 py-2.5 text-xs font-bold text-ink transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-white">
                      Continue as {item.title.split(" / ")[0]}
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </Link>
                );
              })}
            </div>

            <p className="mt-8 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </motion.section>
      </EventShellClient>
    );
  }

  // LOGIN: Portal selection screen
  if (!signup && !portal) {
    const portals = [
      {
        href: "/login?portal=student",
        title: "Student / Participant",
        description: "Explore events, register your team, and access QR passes.",
        icon: GraduationCap,
        featured: true,
      },
      {
        href: "/login?portal=organizer",
        title: "Club Admin / Organizer",
        description:
          "Create events, manage registrations, and issue certificates.",
        icon: ShieldCheck,
        featured: false,
      },
      {
        href: "/login?portal=volunteer",
        title: "Volunteer",
        description: "Scan QR passes and manage live venue check-ins.",
        icon: QrCode,
        featured: false,
      },
    ];

    return (
      <EventShellClient>
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl py-6 sm:py-12"
        >
          <div className="rounded-3xl border border-line bg-surface p-8 shadow-2xl sm:p-10">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                Welcome back
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Sign in to EventHub
              </h1>
              <p className="mt-2 text-sm text-muted">
                Choose your portal to continue.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              {portals.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex items-center gap-4 rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                      item.featured
                        ? "border-accent/40 bg-accent/10 hover:bg-accent/15"
                        : "border-line bg-surface-elevated hover:border-line-strong"
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                        item.featured
                          ? "border-accent/40 bg-accent text-white"
                          : "border-line-strong bg-surface text-accent"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <h2 className="font-display text-lg font-bold text-ink">
                        {item.title}
                      </h2>
                      <p className="text-xs text-muted">{item.description}</p>
                    </div>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                  </Link>
                );
              })}
            </div>

            <p className="mt-8 text-center text-sm text-muted">
              New to EventHub?{" "}
              <Link
                href="/signup"
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </motion.section>
      </EventShellClient>
    );
  }

  const heading = signup
    ? portal === "organizer"
      ? "Create your organizer account"
      : "Create your student account"
    : portal === "organizer"
      ? "Club Admin / Organizer Login"
      : portal === "volunteer"
        ? "Volunteer Login"
        : "Student / Participant Login";

  const subheading = signup
    ? portal === "organizer"
      ? "Launch hackathons, manage registrations, and issue verified certificates."
      : "Join campus events, form teams, and collect verified certificates."
    : portal === "organizer"
      ? "Access event publishing, attendance, and certificate tools."
      : portal === "volunteer"
        ? "Sign in to scan QR passes and check in attendees."
        : "Access your registrations, passes, and event feedback.";

  return (
    <EventShellClient>
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-md py-6 sm:py-12"
      >
        <div className="rounded-3xl border border-line bg-surface p-8 shadow-2xl">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              <Sparkles className="h-3 w-3" />
              {signup ? `${portal} signup` : `${portal} portal`}
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {heading}
            </h1>
            <p className="mt-1.5 text-sm text-muted">{subheading}</p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => social("google")}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-line-strong bg-surface-elevated px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            <span className="font-mono text-[10px] uppercase tracking-widest">
              or with email
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={handleSubmit}>
            <fieldset disabled={busy} className="space-y-4">
              {signup && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-muted">
                    {portal === "organizer"
                      ? "Full name / Club name"
                      : "Full name"}
                  </span>
                  <input
                    name="fullName"
                    required
                    maxLength={100}
                    autoComplete="name"
                    placeholder={
                      portal === "organizer"
                        ? "CodeCraft Club"
                        : "Alex Rivera"
                    }
                    className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">Email</span>
                <input
                  name="email"
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="you@campus.edu"
                  className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">Password</span>
                <input
                  name="password"
                  required
                  minLength={signup ? 8 : undefined}
                  type="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  placeholder={signup ? "At least 8 characters" : "••••••••"}
                  className="w-full rounded-xl border border-line-strong bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </label>

              {!signup && (
                <div className="flex justify-end">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-muted transition-colors hover:text-accent"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-white transition-all hover:bg-accent-hover hover:shadow-[0_12px_28px_-10px_rgba(10,10,10,0.08)] disabled:opacity-55"
              >
                {busy
                  ? "Please wait..."
                  : signup
                    ? portal === "organizer"
                      ? "Create organizer account"
                      : "Create student account"
                    : "Sign in"}
                {!busy && <ArrowUpRight className="h-4 w-4" />}
              </button>
            </fieldset>
          </form>

          {message && (
            <p
              role="status"
              className="mt-5 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-xs leading-relaxed text-ink"
            >
              {message}
            </p>
          )}

          <div className="mt-6 space-y-2 border-t border-line pt-5 text-center text-xs text-muted">
            {signup ? (
              <>
                <Link
                  href={`/login?portal=${portal}`}
                  className="block font-medium text-accent hover:underline"
                >
                  Already have an account? Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Change account type
                </Link>
              </>
            ) : (
              <>
                {portal === "student" && (
                  <Link
                    href="/signup?portal=student"
                    className="block font-medium text-accent hover:underline"
                  >
                    New to EventHub? Create a student account
                  </Link>
                )}
                {portal === "organizer" && (
                  <Link
                    href="/signup?portal=organizer"
                    className="block font-medium text-accent hover:underline"
                  >
                    Want to host events? Create an organizer account
                  </Link>
                )}
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to portal selection
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.section>
    </EventShellClient>
  );
}

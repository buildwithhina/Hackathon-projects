import Link from "next/link";
import { ArrowUpRight, Bell, CheckCheck, Sparkles } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStudent } from "@/lib/events";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "./actions";

export const dynamic = "force-dynamic";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function safeInternalLink(value: string | null) {
  if (!value) return null;

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return null;
  }

  return value;
}

function typeDotClass(value: string) {
  const key = value.toLowerCase();
  if (key === "success") return "bg-emerald-400";
  if (key === "warning") return "bg-warning";
  if (key === "event") return "bg-accent";
  return "bg-sky-400";
}

export default async function NotificationsPage() {
  const { supabase, user } = await requireStudent("/notifications");

  const { data, error } = await supabase
    .from("notifications")
    .select("id,title,message,type,link,read_at,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const notifications = (data ?? []) as Notification[];

  const unreadCount = notifications.filter(
    (item) => !item.read_at
  ).length;

  return (
    <EventShell signedIn>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Your Updates"
          title="Notifications"
          description={
            error
              ? "Stay updated with your registrations and event changes."
              : `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
          }
          action={
            unreadCount > 0 ? (
              <form action={markAllNotificationsRead}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all as read
                </button>
              </form>
            ) : undefined
          }
        />

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/35 bg-danger/10 p-6 text-sm text-danger"
          >
            Notifications couldn&apos;t load. Please refresh the page.
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/50 px-6 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
              <Bell className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              You&apos;re all caught up!
            </h2>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Registration confirmations and important event updates will appear here.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" />
              Explore events
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((item) => {
              const notificationLink = safeInternalLink(item.link);
              const unread = !item.read_at;

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-6 transition-colors ${
                    unread
                      ? "border-accent/40 bg-surface-elevated"
                      : "border-line bg-surface/80"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${typeDotClass(item.type)}`}
                      />
                      <h2 className="font-display text-lg font-bold text-ink">
                        {item.title}
                      </h2>
                      {unread && (
                        <span className="rounded-full border border-accent/35 bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                          New
                        </span>
                      )}
                    </div>
                    <time
                      dateTime={item.created_at}
                      className="font-mono text-[11px] text-muted"
                    >
                      {formatDate(item.created_at)}
                    </time>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {item.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    {notificationLink && (
                      <Link
                        href={notificationLink}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                      >
                        View details
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    {unread && (
                      <form action={markNotificationRead}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/50 hover:text-accent"
                        >
                          Mark as read
                        </button>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </EventShell>
  );
}

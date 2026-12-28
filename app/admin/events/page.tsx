import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, CheckCircle2, FileEdit, Plus } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { listAllAuthUsers } from "@/lib/supabase/users";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { StatCard } from "@/app/components/ui/StatCard";
import { AdminEventList } from "./AdminEventList";

export const dynamic = "force-dynamic";

type EventRow = {
  id: string;
  title: string;
  category: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  published: boolean;
  status: string | null;
  created_by: string | null;
};

export default async function AdminEventsPage() {
  const { role } = await requireStaff();

  if (role !== "admin") redirect("/organizer");

  const admin = createAdminClient();

  const [eventResult, registrationResult, memberResult, staffResult] =
    await Promise.all([
      admin
        .from("events")
        .select(
          "id,title,category,venue,starts_at,ends_at,registration_deadline,capacity,published,status,created_by"
        )
        .order("created_at", { ascending: false }),

      admin.from("registrations").select("event_id,status,cancelled_at"),
      admin.from("team_members").select("event_id,status,checked_in_at"),
      admin.from("eventhub_staff").select("user_id,role"),
    ]);

  if (eventResult.error) {
    console.error("ADMIN EVENTS DATABASE ERROR:", eventResult.error);
    throw new Error(`Unable to load events: ${eventResult.error.message}`);
  }

  if (registrationResult.error || memberResult.error || staffResult.error) {
    console.error(
      "ADMIN EVENT METRICS ERROR:",
      registrationResult.error || memberResult.error || staffResult.error
    );
  }

  const events = (eventResult.data ?? []) as EventRow[];
  const registrations = registrationResult.data ?? [];
  const members = memberResult.data ?? [];
  const staff = staffResult.data ?? [];

  const userIds = [
    ...new Set(events.map((event) => event.created_by).filter(Boolean)),
  ] as string[];

  const userEmails = new Map<string, string>();

  if (userIds.length > 0) {
    const { users: allUsers, error } = await listAllAuthUsers(admin);

    if (!error) {
      for (const user of allUsers) {
        if (userIds.includes(user.id)) {
          userEmails.set(user.id, user.email ?? "Email unavailable");
        }
      }
    }
  }

  const staffRoles = new Map(staff.map((item) => [item.user_id, item.role]));

  const adminEvents = events.map((event) => ({
    ...event,
    registrationsCount: registrations.filter(
      (item) => item.event_id === event.id && item.status === "active"
    ).length,
    checkedIn: members.filter(
      (item) =>
        item.event_id === event.id &&
        item.status === "active" &&
        item.checked_in_at !== null
    ).length,
    organizer: event.created_by
      ? userEmails.get(event.created_by) ?? "Unknown organizer"
      : "Unassigned",
    organizerRole: event.created_by
      ? staffRoles.get(event.created_by) ?? "Student"
      : "—",
  }));

  const publishedCount = events.filter((event) => event.published).length;
  const draftCount = events.length - publishedCount;

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Event"
          accent="management"
          description="View, monitor, and manage every event across the platform."
          action={
            <Link
              href="/organizer"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" />
              Create New Event
            </Link>
          }
        />

        <section className="grid gap-5 sm:grid-cols-3">
          <StatCard
            icon={<Calendar className="h-5 w-5" />}
            label="Total Events"
            value={events.length}
            caption="All events"
            tone="accent"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Published"
            value={publishedCount}
            caption="Live"
            tone="emerald"
          />
          <StatCard
            icon={<FileEdit className="h-5 w-5" />}
            label="Drafts"
            value={draftCount}
            caption="Unpublished"
            tone="amber"
          />
        </section>

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              All Events
            </h2>
            <p className="mt-1 text-sm text-muted">
              Search events, apply filters, and monitor registrations, attendance, and available seats.
            </p>
          </div>

          <AdminEventList events={adminEvents} />
        </section>
      </div>
    </EventShell>
  );
}

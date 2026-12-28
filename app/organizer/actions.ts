
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff, uuid } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { findAuthUserByEmail } from "@/lib/supabase/users";
import { notifyEventRegistrants } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { escapeHtml, safeHttpUrl } from "@/lib/security";

export async function saveEvent(
  id: string | null,
  _: string,
  form: FormData
) {
  const { supabase, user, role } = await requireStaff(true);

  const read = (key: string) =>
    String(form.get(key) ?? "").trim();

  function date(key: string) {
    const value = read(key);

    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      ? Date.parse(value + ":00+05:30")
      : NaN;
  }

  const starts = date("starts");
  const ends = date("ends");
  const deadline = date("deadline");
  const capacity = Number(read("capacity"));

  if (
    ![starts, ends, deadline].every(Number.isFinite) ||
    ends <= starts ||
    deadline > starts
  ) {
    return "Set an end time after the start and a registration deadline at or before the start.";
  }

  if (
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    capacity > 2147483647
  ) {
    return "Enter a valid attendee capacity.";
  }

  if (id && !uuid.test(id)) {
    return "Choose an existing event.";
  }

  const title = read("title");
  const category = read("category");
  const description = read("description");
  const venue = read("venue");

  if (!title || !category || !description || !venue) {
    return "Complete all event details before saving.";
  }

  const published = read("published") === "on";
  const require_approval = read("requireApproval") === "on";
  const bannerRaw = read("bannerUrl");
  const meetingRaw = read("meetingUrl");
  const bannerUrl = safeHttpUrl(bannerRaw);
  const meetingUrl = safeHttpUrl(meetingRaw);

  if (bannerRaw && !bannerUrl) {
    return "Banner URL must be a valid http:// or https:// link.";
  }
  if (meetingRaw && !meetingUrl) {
    return "Meeting URL must be a valid http:// or https:// link.";
  }

  const participationTypeRaw = read("participationType");
  const participation_type = ["solo", "team", "both"].includes(participationTypeRaw)
    ? participationTypeRaw
    : "both";

  const eventModeRaw = read("eventMode");
  const event_mode = ["offline", "online", "hybrid"].includes(eventModeRaw)
    ? eventModeRaw
    : "offline";

  const rawMin = Number(read("minTeamSize"));
  const rawMax = Number(read("maxTeamSize"));
  const min_team_size =
    participation_type === "solo"
      ? 1
      : Math.min(20, Math.max(1, Number.isFinite(rawMin) ? Math.floor(rawMin) : 1));
  const max_team_size =
    participation_type === "solo"
      ? 1
      : Math.min(20, Math.max(min_team_size, Number.isFinite(rawMax) ? Math.floor(rawMax) : 4));

  const feeRaw = Number(read("registrationFee"));
  const registration_fee = Number.isFinite(feeRaw) && feeRaw >= 0 ? feeRaw : 0;

  const organizer_name = read("organizerName") || null;
  const eligibility = read("eligibility") || null;
  const prize_pool = read("prizePool") || null;
  const rules = read("rules") || null;
  const contact_info = read("contactInfo") || null;

  const previousEventResult = id
  ? await supabase
      .from("events")
      .select(
        "title,category,description,venue,starts_at,ends_at,registration_deadline,capacity,published,created_by"
      )
      .eq("id", id)
      .maybeSingle()
  : null;

const previousEvent = previousEventResult?.data ?? null;

  if (id) {
    if (!previousEvent) {
      return "Event not found.";
    }
    if (role !== "admin" && previousEvent.created_by !== user.id) {
      return "You are not authorized to edit this event.";
    }
  }

  // Snapshot previous banner_url before update so storage cleanup only touches this event's own old banner
  const prevBannerResult = id
    ? await supabase
        .from("events")
        .select("banner_url")
        .eq("id", id)
        .maybeSingle()
    : null;
  const previousBannerUrl = prevBannerResult?.data?.banner_url ?? null;

  const baseEvent = {
    title,
    category,
    description,
    venue,
    capacity,
    starts_at: new Date(starts).toISOString(),
    ends_at: new Date(ends).toISOString(),
    registration_deadline: new Date(deadline).toISOString(),
    published,
    status: published ? "published" : "draft",
  };

  const fullEvent = {
    ...baseEvent,
    banner_url: bannerUrl,
    organizer_name,
    participation_type,
    min_team_size,
    max_team_size,
    event_mode,
    meeting_url: meetingUrl,
    eligibility,
    registration_fee,
    prize_pool,
    rules,
    contact_info,
    require_approval,
  };

  const runSave = (payload: Record<string, unknown>) =>
    (id
      ? supabase.from("events").update(payload).eq("id", id)
      : supabase.from("events").insert({ ...payload, created_by: user.id })
    )
      .select("id")
      .single();

  let { data, error } = await runSave(fullEvent);

  // Graceful fallback if 11_event_rich_fields.sql migration hasn't been applied yet
  if (error && (error.code === "PGRST204" || error.message.includes("schema cache") || error.message.includes("column"))) {
    ({ data, error } = await runSave(baseEvent));
  }

  const event = baseEvent;

  if (error?.message === "CAPACITY_BELOW_BOOKINGS") {
    return "Capacity can't be lower than the current number of booked seats.";
  }

  if (error || !data) {
    console.error("Save event error:", error);
    return "Couldn't save this event. Check its details and try again.";
  }

  // Safely clean up the previous banner file only if it actually belonged to this event
  const removedRaw = read("removedBanners");
  if (removedRaw && id && previousBannerUrl) {
    try {
      const marker = "/storage/v1/object/public/event_banners/";
      const previousPath = previousBannerUrl.includes(marker)
        ? previousBannerUrl.split(marker)[1]?.split("?")[0]
        : null;
      const paths = JSON.parse(removedRaw) as unknown;
      if (Array.isArray(paths) && previousPath) {
        const decodedPrev = decodeURIComponent(previousPath);
        const safePaths = paths.filter(
          (p): p is string =>
            typeof p === "string" &&
            p.length > 0 &&
            !p.includes("..") &&
            !p.includes("/") &&
            p === decodedPrev &&
            bannerUrl !== previousBannerUrl
        );
        if (safePaths.length > 0) {
          const admin = createAdminClient();
          await admin.storage.from("event_banners").remove(safePaths);
        }
      }
    } catch {
      // Ignore cleanup parsing errors
    }
  }

  // Record event creation or update in admin activity history.
  try {
    const admin = createAdminClient();

    const { error: activityError } = await admin
      .from("audit_logs")
      .insert({
        event_id: data.id,
        actor_id: user.id,
        actor_email: user.email ?? "Unknown",
        action: id ? "event_updated" : "event_created",
        target_type: "event",
        target_id: data.id,
        details: {
          event_title: title,
          published,
          category,
        },
      });

    if (activityError) {
      console.error(
        "Event activity logging failed:",
        activityError
      );
    }
  } catch (activityError) {
    console.error(
      "Event activity logging failed:",
      activityError
    );
  }
  // Notify registered users when meaningful event details change.
if (id && previousEvent) {
  const changed =
    previousEvent.title !== title ||
    previousEvent.category !== category ||
    previousEvent.description !== description ||
    previousEvent.venue !== venue ||
    new Date(previousEvent.starts_at).getTime() !==
      new Date(event.starts_at).getTime() ||
    new Date(previousEvent.ends_at).getTime() !==
      new Date(event.ends_at).getTime() ||
    new Date(previousEvent.registration_deadline).getTime() !==
      new Date(event.registration_deadline).getTime() ||
    previousEvent.capacity !== capacity ||
    previousEvent.published !== published;

  if (changed) {
    await notifyEventRegistrants({
      eventId: data.id,
      title: previousEvent.published && !published
        ? "Event availability changed"
        : "Event details updated",
      message: previousEvent.published && !published
        ? `${title} is no longer published on EventHub. Please contact the organizer for further information.`
        : `Important details for ${title} have been updated. Please review the latest event information.`,
      type: previousEvent.published && !published
        ? "warning"
        : "event",
      includePending: previousEvent.published && !published,
    });
  }
}
  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/register");
  revalidatePath("/admin");
  revalidatePath("/admin/events");

  if (!id) {
    redirect(`/organizer?event=${data.id}`);
  }

  return "Event saved.";
}

export async function issueCertificates(
  eventId: string,
  _: string,
  form: FormData
) {
  const { supabase } = await requireStaff(true);
    void _;
  void form;

  if (!uuid.test(eventId)) {
    return "Choose a valid event.";
  }

  const { data, error } = await supabase.rpc(
    "issue_event_certificates",
    {
      p_event_id: eventId,
    }
  );

  if (error) {
    if (error.message.includes("EVENT_NOT_COMPLETED")) {
      return "Certificates can only be issued after the event ends.";
    }

    if (error.message.includes("NOT_AUTHORIZED")) {
      return "You are not authorized to issue certificates.";
    }

    console.error("Issue certificates error:", error);

    return "Could not issue certificates. Please try again.";
  }

  revalidatePath("/organizer");
  revalidatePath("/my-achievements");

  return data > 0
    ? `Successfully issued ${data} certificate(s)!`
    : "No new certificates issued. Check attendance or previously issued certificates.";
}

export async function sendEventAnnouncement(
  eventId: string,
  _prevState: string,
  form: FormData
): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);

  if (!uuid.test(eventId)) return "Invalid event selected.";

  const title = String(form.get("title") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  if (title.length < 3 || title.length > 120) {
    return "Title must be between 3 and 120 characters.";
  }
  if (message.length < 5 || message.length > 500) {
    return "Message must be between 5 and 500 characters.";
  }

  const { data: event } = await supabase
    .from("events")
    .select("id,created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) return "Event not found.";

  if (role !== "admin" && event.created_by !== user.id) {
    return "You are not authorized to announce updates for this event.";
  }

  await notifyEventRegistrants({
    eventId,
    title,
    message,
    type: "event",
    link: `/events/${eventId}`,
  });

  revalidatePath("/notifications");
  return "Announcement sent to all active registrants!";
}

export async function cloneEvent(eventId: string) {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return;

  const { data: source } = await supabase
    .from("events")
    .select(
      "title,category,description,venue,starts_at,ends_at,registration_deadline,capacity,created_by"
    )
    .eq("id", eventId)
    .maybeSingle();

  if (!source) return;
  if (role !== "admin" && source.created_by !== user.id) return;

  // Fetch optional extended fields safely so clones inherit banner, team sizes, mode, prizes & rules
  const { data: rich } = await supabase
    .from("events")
    .select(
      "banner_url,organizer_name,participation_type,min_team_size,max_team_size,event_mode,meeting_url,eligibility,registration_fee,prize_pool,rules,contact_info"
    )
    .eq("id", eventId)
    .maybeSingle();

  const baseCopy = {
    title: `${source.title} (Copy)`,
    category: source.category,
    description: source.description,
    venue: source.venue,
    starts_at: source.starts_at,
    ends_at: source.ends_at,
    registration_deadline: source.registration_deadline,
    capacity: source.capacity,
    published: false,
    created_by: user.id,
  };

  let { data: cloned, error } = await supabase
    .from("events")
    .insert(rich ? { ...baseCopy, ...rich } : baseCopy)
    .select("id")
    .single();

  if (error && (error.code === "PGRST204" || error.message.includes("column"))) {
    ({ data: cloned, error } = await supabase
      .from("events")
      .insert(baseCopy)
      .select("id")
      .single());
  }

  if (error || !cloned) return;

  revalidatePath("/organizer");
  redirect(`/organizer?event=${cloned.id}`);
}

export async function addEventRound(
  eventId: string,
  _prev: string,
  formData: FormData
): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return "Invalid event.";

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) {
      return "You are not authorized to edit rounds for this event.";
    }
  }

  const roundNumber = Math.max(1, Number(formData.get("roundNumber")) || 1);
  const title = String(formData.get("title") ?? "").trim();
  const deadlineRaw = String(formData.get("deadline") ?? "").trim();
  const deadline = deadlineRaw ? new Date(deadlineRaw).toISOString() : "";

  if (!title || !deadline) return "Enter a round title and deadline.";

  const { error } = await supabase.from("event_rounds").insert({
    event_id: eventId,
    round_number: roundNumber,
    title,
    deadline,
    status: "upcoming",
  });

  if (error) {
    return error.message.includes("schema cache")
      ? "Run supabase/migrations/10_hackathon_engine.sql first."
      : "Could not add round.";
  }

  revalidatePath("/organizer");
  revalidatePath(`/events/${eventId}`);
  return "Round added.";
}

export async function deleteEventRound(roundId: string, eventId: string) {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(roundId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  await supabase.from("event_rounds").delete().eq("id", roundId);
  revalidatePath("/organizer");
  revalidatePath(`/events/${eventId}`);
}

export async function deleteEvent(
  eventId: string,
  _prevState: string
): Promise<string> {
  void _prevState;
  const { supabase, user, role } = await requireStaff(true);

  if (!uuid.test(eventId)) return "Invalid event selected.";

  const { data: event } = await supabase
    .from("events")
    .select("id,title,created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) return "Event not found.";

  if (role !== "admin" && event.created_by !== user.id) {
    return "You are not authorized to delete this event.";
  }

  const admin = createAdminClient();

  const { count: regCount } = await admin
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .in("status", ["active", "pending"]);

  // Notify registered (active & pending) attendees before removing the event and its cascaded records.
  if ((regCount ?? 0) > 0) {
    await notifyEventRegistrants({
      eventId,
      title: "Event cancelled",
      message: `${event.title} has been cancelled and removed by the organizer.`,
      type: "warning",
      link: "/dashboard",
      includePending: true,
    });
  }

  // Snapshot banner_url before delete so we can remove orphaned storage files afterward
  const { data: bannerRow } = await admin
    .from("events")
    .select("banner_url")
    .eq("id", eventId)
    .maybeSingle();

  const { error } = await admin
    .from("events")
    .delete()
    .eq("id", eventId);

  if (error) {
    console.error("Delete event error:", error.message);
    return "Could not delete this event. Please try again.";
  }

  if (bannerRow?.banner_url) {
    const marker = "/storage/v1/object/public/event_banners/";
    if (bannerRow.banner_url.includes(marker)) {
      const rawPath = bannerRow.banner_url.split(marker)[1]?.split("?")[0];
      if (rawPath) {
        const cleanPath = decodeURIComponent(rawPath);
        if (!cleanPath.includes("..") && !cleanPath.includes("/")) {
          await admin.storage.from("event_banners").remove([cleanPath]);
        }
      }
    }
  }

  await admin.from("audit_logs").insert({
    actor_id: user.id,
    actor_email: user.email ?? "Unknown",
    action: "event_deleted",
    target_type: "event",
    target_id: eventId,
    details: {
      event_title: event.title,
      active_registrations_deleted: regCount ?? 0,
    },
  });

  revalidatePath("/organizer");
  revalidatePath("/dashboard");
  revalidatePath("/explore");
  revalidatePath("/check-in");
  revalidatePath("/check-in/live");
  revalidatePath("/admin");
  revalidatePath("/admin/events");

  redirect("/organizer");
}

export async function approveRegistration(
  registrationId: string,
  eventId: string
) {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(registrationId) || !uuid.test(eventId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  const admin = createAdminClient();
  const { data: reg, error } = await admin
    .from("registrations")
    .update({ status: "active" })
    .eq("id", registrationId)
    .eq("event_id", eventId)
    .eq("status", "pending")
    .select("id,user_id,team_name,events(title)")
    .maybeSingle();

  if (error || !reg) return;

  await admin
    .from("team_members")
    .update({ status: "active" })
    .eq("registration_id", registrationId);

  const ev = reg.events as unknown as
    | { title: string }
    | { title: string }[]
    | null;
  const eventTitle = Array.isArray(ev) ? ev[0]?.title : ev?.title;

  if (reg.user_id) {
    await admin.from("notifications").insert({
      user_id: reg.user_id,
      title: "Registration approved!",
      message: `Your team "${reg.team_name}" has been approved for ${eventTitle ?? "the event"}. Your QR pass is now ready.`,
      type: "success",
      link: `/my-registrations?registration=${reg.id}`,
    });

    const { data: userRes } = await admin.auth.admin.getUserById(reg.user_id);
    if (userRes?.user?.email) {
      await sendEmail({
        to: userRes.user.email,
        subject: `Registration approved — ${eventTitle ?? "EventHub"}`,
        html: `<p>Great news!</p><p>Your team <strong>${escapeHtml(reg.team_name)}</strong> has been approved for <strong>${escapeHtml(eventTitle ?? "the event")}</strong>.</p><p>Open EventHub → My Registrations to view your QR entry pass.</p>`,
      });
    }
  }

  revalidatePath("/organizer");
  revalidatePath("/my-registrations");
  revalidatePath("/notifications");
  revalidatePath("/admin/registrations");
}

export async function rejectRegistration(
  registrationId: string,
  eventId: string
) {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(registrationId) || !uuid.test(eventId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  const admin = createAdminClient();
  const { data: reg, error } = await admin
    .from("registrations")
    .update({ status: "rejected", cancelled_at: new Date().toISOString() })
    .eq("id", registrationId)
    .eq("event_id", eventId)
    .eq("status", "pending")
    .select("id,user_id,team_name,events(title)")
    .maybeSingle();

  if (error || !reg) return;

  await admin
    .from("team_members")
    .update({ status: "cancelled" })
    .eq("registration_id", registrationId);

  const ev = reg.events as unknown as
    | { title: string }
    | { title: string }[]
    | null;
  const eventTitle = Array.isArray(ev) ? ev[0]?.title : ev?.title;

  if (reg.user_id) {
    await admin.from("notifications").insert({
      user_id: reg.user_id,
      title: "Registration not approved",
      message: `Your registration for ${eventTitle ?? "the event"} (team "${reg.team_name}") was not approved by the organizer.`,
      type: "warning",
      link: "/my-registrations",
    });

    const { data: userRes } = await admin.auth.admin.getUserById(reg.user_id);
    if (userRes?.user?.email) {
      await sendEmail({
        to: userRes.user.email,
        subject: `Registration update — ${eventTitle ?? "EventHub"}`,
        html: `<p>Hi there,</p><p>Your registration for <strong>${escapeHtml(eventTitle ?? "the event")}</strong> (team <strong>${escapeHtml(reg.team_name)}</strong>) was not approved by the organizer.</p>`,
      });
    }
  }

  revalidatePath("/organizer");
  revalidatePath("/my-registrations");
  revalidatePath("/notifications");
  revalidatePath("/admin/registrations");
}

export async function assignEventVolunteer(
  eventId: string,
  _prevState: string,
  formData: FormData
): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return "Invalid event selected.";

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid volunteer email address.";
  }

  const { data: ev } = await supabase
    .from("events")
    .select("id,title,created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (!ev) return "Event not found.";
  if (role !== "admin" && ev.created_by !== user.id) {
    return "You can only assign volunteers to your own events.";
  }

  const admin = createAdminClient();

  // Locate user account by email across all Auth user pages
  const { user: target, error: listErr } = await findAuthUserByEmail(admin, email);

  if (listErr) return "Could not search user accounts.";

  if (!target) {
    return "No EventHub account found with that email. Ask them to sign up first.";
  }

  // Ensure the target has at least volunteer access (never downgrade admin/organizer)
  const { data: existingStaff } = await admin
    .from("eventhub_staff")
    .select("role")
    .eq("user_id", target.id)
    .maybeSingle();

  if (!existingStaff) {
    await admin.from("eventhub_staff").insert({
      user_id: target.id,
      role: "volunteer",
    });
  }

  const { error: insertErr } = await admin
    .from("event_volunteers")
    .upsert(
      {
        event_id: eventId,
        user_id: target.id,
        volunteer_email: email,
        assigned_by: user.id,
      },
      { onConflict: "event_id,user_id" }
    );

  if (insertErr) {
    return insertErr.message.includes("schema cache")
      ? "Run supabase/migrations/13_event_volunteers.sql in Supabase first."
      : "Could not assign volunteer. Please try again.";
  }

  await admin.from("notifications").insert({
    user_id: target.id,
    title: "Volunteer assignment",
    message: `You have been assigned as a Volunteer for ${ev.title}. Open Check-in to scan passes.`,
    type: "info",
    link: "/check-in",
  });

  await sendEmail({
    to: email,
    subject: `Volunteer assignment — ${ev.title}`,
    html: `<p>Hi there,</p><p>You have been assigned as a <strong>Volunteer</strong> for <strong>${escapeHtml(ev.title)}</strong> on EventHub.</p><p>Sign in via the Volunteer portal to scan QR passes and manage check-ins.</p>`,
  });

  revalidatePath("/organizer");
  revalidatePath("/check-in");
  revalidatePath("/check-in/live");
  return `Assigned ${email} as a volunteer for this event!`;
}

export async function removeEventVolunteer(
  assignmentId: string,
  eventId: string
) {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(assignmentId) || !uuid.test(eventId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  const admin = createAdminClient();
  await admin
    .from("event_volunteers")
    .delete()
    .eq("id", assignmentId)
    .eq("event_id", eventId);

  revalidatePath("/organizer");
  revalidatePath("/check-in");
  revalidatePath("/check-in/live");
}

export async function bulkUpdateRegistrationStatus(
  eventId: string,
  registrationIds: string[],
  action: "approve" | "reject"
): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return "Invalid event.";
  const validIds = registrationIds.filter((id) => uuid.test(id));
  if (!validIds.length) return "No valid registrations selected.";

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) {
      return "You are not authorized to manage these registrations.";
    }
  }

  let processed = 0;
  for (const regId of validIds) {
    if (action === "approve") {
      await approveRegistration(regId, eventId);
    } else {
      await rejectRegistration(regId, eventId);
    }
    processed += 1;
  }

  return `${action === "approve" ? "Approved" : "Rejected"} ${processed} registration(s).`;
}

export async function updateTeamShortlistStatus(
  registrationId: string,
  eventId: string,
  status: "registered" | "shortlisted" | "finalist" | "eliminated"
): Promise<void> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(registrationId) || !uuid.test(eventId)) return;

  if (role !== "admin") {
    const { data: ev } = await supabase
      .from("events")
      .select("created_by")
      .eq("id", eventId)
      .maybeSingle();
    if (!ev || ev.created_by !== user.id) return;
  }

  const admin = createAdminClient();
  const { data: reg, error } = await admin
    .from("registrations")
    .update({ shortlist_status: status })
    .eq("id", registrationId)
    .eq("event_id", eventId)
    .select("id,user_id,team_name,events(title)")
    .maybeSingle();

  if (error || !reg || !reg.user_id) return;

  const ev = reg.events as unknown as { title: string } | { title: string }[] | null;
  const eventTitle = Array.isArray(ev) ? ev[0]?.title : ev?.title;

  if (status === "shortlisted" || status === "finalist") {
    await admin.from("notifications").insert({
      user_id: reg.user_id,
      title:
        status === "finalist"
          ? "Your team reached the Finals!"
          : "Your team has been shortlisted!",
      message: `Congratulations! "${reg.team_name}" is now marked as ${status} for ${eventTitle ?? "the event"}.`,
      type: "success",
      link: `/my-registrations?registration=${reg.id}`,
    });
  }

  revalidatePath("/organizer");
  revalidatePath("/my-registrations");
  revalidatePath("/notifications");
}

export async function sendFeedbackPrompt(eventId: string): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return "Invalid event.";

  const { data: ev } = await supabase
    .from("events")
    .select("id,title,created_by")
    .eq("id", eventId)
    .maybeSingle();
  if (!ev) return "Event not found.";
  if (role !== "admin" && ev.created_by !== user.id) {
    return "Not authorized.";
  }

  await notifyEventRegistrants({
    eventId,
    title: `Rate ${ev.title}!`,
    message: `Thanks for attending ${ev.title}. Share your honest rating and review on EventHub.`,
    type: "event",
    link: "/my-feedback",
  });

  revalidatePath("/notifications");
  return "Feedback prompt sent to all registered attendees!";
}

export async function sendEventReminder(eventId: string): Promise<string> {
  const { supabase, user, role } = await requireStaff(true);
  if (!uuid.test(eventId)) return "Invalid event.";

  const { data: ev } = await supabase
    .from("events")
    .select("id,title,venue,starts_at,created_by")
    .eq("id", eventId)
    .maybeSingle();
  if (!ev) return "Event not found.";
  if (role !== "admin" && ev.created_by !== user.id) {
    return "Not authorized.";
  }

  const when = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(ev.starts_at));

  await notifyEventRegistrants({
    eventId,
    title: `Reminder: ${ev.title} starts soon`,
    message: `Get ready! ${ev.title} begins ${when} IST at ${ev.venue}. Keep your QR pass ready in My Registrations.`,
    type: "event",
    link: "/my-registrations",
  });

  revalidatePath("/notifications");
  return "Event reminder sent to all registered attendees!";
}

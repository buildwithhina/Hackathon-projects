"use client";

import Image from "next/image";
import { startTransition, useActionState, useRef, useState, type ChangeEvent } from "react";
import {
  Award,
  Globe,
  ImagePlus,
  Info,
  MapPin,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { saveEvent } from "@/app/organizer/actions";
import { createClient } from "@/lib/supabase/client";
import type { EventRichData } from "@/lib/events";

type Event = {
  id: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  published: boolean;
} & EventRichData;

function localTime(value?: string) {
  if (!value) return "";
  return new Date(Date.parse(value) + 330 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}

function datePart(value?: string) {
  return value ? localTime(value).slice(0, 10) : "";
}

function timeParts(value?: string) {
  if (!value) {
    return { hour: "", minute: "", period: "AM" };
  }
  const time = localTime(value).slice(11, 16);
  const [hours, minutes] = time.split(":").map(Number);
  return {
    hour: String(hours % 12 || 12),
    minute: String(minutes).padStart(2, "0"),
    period: hours >= 12 ? "PM" : "AM",
  };
}

function combineDateTime(form: FormData, field: string) {
  const date = String(form.get(`${field}Date`) ?? "");
  const hour = Number(form.get(`${field}Hour`));
  const minute = Number(form.get(`${field}Minute`));
  const period = String(form.get(`${field}Period`) ?? "");

  if (
    !date ||
    !Number.isInteger(hour) ||
    hour < 1 ||
    hour > 12 ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > 59 ||
    !["AM", "PM"].includes(period)
  ) {
    return "";
  }

  let hours = hour % 12;
  if (period === "PM") hours += 12;

  return `${date}T${String(hours).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const inputClass =
  "w-full rounded-xl border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

function PeriodToggle({
  name,
  defaultPeriod,
}: {
  name: string;
  defaultPeriod: string;
}) {
  const [period, setPeriod] = useState(defaultPeriod === "PM" ? "PM" : "AM");
  return (
    <div className="grid h-[42px] grid-cols-2 rounded-xl border border-line-strong bg-bg p-1">
      <input type="hidden" name={name} value={period} />
      {(["AM", "PM"] as const).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => setPeriod(opt)}
          className={`rounded-lg font-mono text-xs font-bold transition-colors ${
            period === opt
              ? "bg-ink text-white"
              : "text-muted hover:text-ink"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function DateTimeField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value?: string;
}) {
  const parts = timeParts(value);

  return (
    <div className="rounded-2xl border border-line bg-bg/40 p-4 space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">{label}</span>
        <input
          type="date"
          name={`${name}Date`}
          required
          defaultValue={datePart(value)}
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-3 gap-2.5">
        <label className="block space-y-1">
          <span className="text-[11px] text-muted">Hour</span>
          <input
            type="number"
            name={`${name}Hour`}
            min={1}
            max={12}
            placeholder="HH"
            required
            defaultValue={parts.hour}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] text-muted">Min</span>
          <input
            type="number"
            name={`${name}Minute`}
            min={0}
            max={59}
            placeholder="MM"
            required
            defaultValue={parts.minute}
            className={inputClass}
          />
        </label>

        <div className="block space-y-1">
          <span className="text-[11px] text-muted">AM/PM</span>
          <PeriodToggle name={`${name}Period`} defaultPeriod={parts.period} />
        </div>
      </div>
    </div>
  );
}

export function EventForm({ event }: { event?: Event }) {
  const [message, action, pending] = useActionState(
    saveEvent.bind(null, event?.id ?? null),
    ""
  );

  const [bannerUrl, setBannerUrl] = useState(event?.banner_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [participationType, setParticipationType] = useState<
    "solo" | "team" | "both"
  >(event?.participation_type ?? "both");
  const [eventMode, setEventMode] = useState<"offline" | "online" | "hybrid">(
    event?.event_mode ?? "offline"
  );
  const [previewTitle, setPreviewTitle] = useState(event?.title ?? "");
  const [previewCategory, setPreviewCategory] = useState(
    event?.category ?? "Hackathon"
  );
  const [previewVenue, setPreviewVenue] = useState(event?.venue ?? "");
  const [minTeam, setMinTeam] = useState(event?.min_team_size ?? 1);
  const [maxTeam, setMaxTeam] = useState(event?.max_team_size ?? 4);
  const [fee, setFee] = useState(event?.registration_fee ?? 0);

  async function handleBannerUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Please select a PNG, JPG, or WebP image (SVG is not allowed).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Banner image must be under 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error } = await supabase.storage
        .from("event_banners")
        .upload(filePath, file, { upsert: false });

      if (error) {
        setUploadError(
          "Storage bucket 'event_banners' not ready yet — run 11_event_rich_fields.sql or paste an image URL below."
        );
        return;
      }

      const { data } = supabase.storage
        .from("event_banners")
        .getPublicUrl(filePath);

      setBannerUrl(data.publicUrl);
    } catch {
      setUploadError("Banner upload failed. You can paste a URL instead.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveBanner() {
    const current = bannerUrl;
    setBannerUrl("");
    setUploadError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Defer storage deletion until form save so refreshing without saving never breaks the live banner.
    const marker = "/storage/v1/object/public/event_banners/";
    if (current.includes(marker)) {
      const path = current.split(marker)[1]?.split("?")[0];
      if (path) {
        setPendingDeletes((prev) => [...prev, decodeURIComponent(path)]);
      }
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        form.set("starts", combineDateTime(form, "starts"));
        form.set("ends", combineDateTime(form, "ends"));
        form.set("deadline", combineDateTime(form, "deadline"));
        form.set("bannerUrl", bannerUrl);
        if (pendingDeletes.length > 0) {
          form.set("removedBanners", JSON.stringify(pendingDeletes));
          setPendingDeletes([]);
        }
        startTransition(() => action(form));
      }}
      className="space-y-8"
    >
      <fieldset disabled={pending} className="space-y-8">
        {/* 1. BANNER & BRANDING */}
        <div className="rounded-2xl border border-line bg-bg/50 p-5 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <ImagePlus className="h-4.5 w-4.5 text-accent" />
            1. Event Banner &amp; Branding
          </h3>

          <div className="grid gap-5 lg:grid-cols-12 items-start">
            <div className="space-y-3 lg:col-span-7">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">
                  Upload banner image (PNG / JPG / WebP, max 5 MB)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  disabled={uploading}
                  className="block w-full rounded-xl border border-dashed border-line-strong bg-surface px-3.5 py-2.5 text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-accent-hover"
                />
              </label>

              {bannerUrl && (
                <button
                  type="button"
                  onClick={handleRemoveBanner}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-danger/35 bg-danger/5 px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove photo
                </button>
              )}

              {uploadError && (
                <p className="text-xs text-warning">{uploadError}</p>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">
                  Or paste banner image URL (https://)
                </span>
                <input
                  type="url"
                  name="bannerUrlInput"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className={inputClass}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">
                  Hosting club / organizer name
                </span>
                <input
                  name="organizerName"
                  maxLength={100}
                  defaultValue={event?.organizer_name ?? ""}
                  placeholder="e.g. CodeCraft Club, CSE Dept."
                  className={inputClass}
                />
              </label>
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-5">
              <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Live Preview
              </span>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="relative aspect-[16/9] w-full bg-surface-elevated">
                  {bannerUrl ? (
                    <>
                      <Image
                        src={bannerUrl}
                        alt="Event banner preview"
                        fill
                        unoptimized
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveBanner}
                        aria-label="Remove banner photo"
                        className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-1 text-[10px] font-bold text-white shadow hover:opacity-90"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-muted">
                      No banner selected
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-bg/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
                    {previewCategory || "Event"}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <strong className="block truncate font-display text-base font-bold text-ink">
                    {previewTitle || "Your Event Title"}
                  </strong>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span className="capitalize">{eventMode}</span>
                    <span>·</span>
                    <span>
                      {participationType === "solo"
                        ? "Solo"
                        : `Team ${minTeam}–${maxTeam}`}
                    </span>
                    <span>·</span>
                    <span>{Number(fee) > 0 ? `₹${fee}` : "Free"}</span>
                  </div>
                  {previewVenue && (
                    <p className="truncate text-[11px] text-muted">
                      {previewVenue}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. BASIC DETAILS */}
        <div className="space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Info className="h-4.5 w-4.5 text-accent" />
            2. Core Details
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Event name</span>
              <input
                name="title"
                required
                maxLength={120}
                defaultValue={event?.title}
                onChange={(e) => setPreviewTitle(e.target.value)}
                placeholder="e.g. Campus AI Hackathon 2027"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Category</span>
              <input
                name="category"
                required
                maxLength={60}
                defaultValue={event?.category}
                onChange={(e) => setPreviewCategory(e.target.value)}
                placeholder="e.g. Hackathon, Workshop, Quiz"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Attendee capacity (total seats)
              </span>
              <input
                name="capacity"
                type="number"
                min={1}
                max={2147483647}
                required
                defaultValue={event?.capacity}
                placeholder="150"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Registration fee (₹, 0 for Free)
              </span>
              <input
                name="registrationFee"
                type="number"
                min={0}
                step="1"
                defaultValue={event?.registration_fee ?? 0}
                onChange={(e) => setFee(Number(e.target.value) || 0)}
                placeholder="0"
                className={inputClass}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Description</span>
            <textarea
              name="description"
              required
              rows={4}
              maxLength={2000}
              defaultValue={event?.description}
              placeholder="Share event highlights, themes, schedule, and what participants will build..."
              className={inputClass}
            />
          </label>
        </div>

        {/* 3. PARTICIPATION & TEAM SIZE */}
        <div className="rounded-2xl border border-line bg-bg/50 p-5 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Users className="h-4.5 w-4.5 text-accent" />
            3. Participation &amp; Team Size
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Participation type
              </span>
              <input type="hidden" name="participationType" value={participationType} />
              <div className="grid h-[42px] grid-cols-3 rounded-xl border border-line-strong bg-bg p-1">
                {(
                  [
                    ["both", "Both"],
                    ["solo", "Solo"],
                    ["team", "Team"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setParticipationType(val);
                      if (val === "solo") {
                        setMinTeam(1);
                        setMaxTeam(1);
                      } else if (val === "team" && minTeam < 2) {
                        setMinTeam(2);
                        if (maxTeam < 2) setMaxTeam(4);
                      }
                    }}
                    className={`rounded-lg text-xs font-semibold transition-colors ${
                      participationType === val
                        ? "bg-ink text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Min team size
              </span>
              <input
                name="minTeamSize"
                type="number"
                min={1}
                max={20}
                value={participationType === "solo" ? 1 : minTeam}
                onChange={(e) => setMinTeam(Math.max(1, Number(e.target.value) || 1))}
                disabled={participationType === "solo"}
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Max team size
              </span>
              <input
                name="maxTeamSize"
                type="number"
                min={1}
                max={20}
                value={participationType === "solo" ? 1 : maxTeam}
                onChange={(e) => setMaxTeam(Math.max(minTeam, Number(e.target.value) || 1))}
                disabled={participationType === "solo"}
                className={inputClass}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              Eligibility (optional)
            </span>
            <input
              name="eligibility"
              maxLength={200}
              defaultValue={event?.eligibility ?? ""}
              placeholder="e.g. Open to all college students, 1st–4th year"
              className={inputClass}
            />
          </label>
        </div>

        {/* 4. MODE & VENUE */}
        <div className="space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            {eventMode === "online" ? (
              <Globe className="h-4.5 w-4.5 text-accent" />
            ) : (
              <MapPin className="h-4.5 w-4.5 text-accent" />
            )}
            4. Mode, Venue &amp; Schedule
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Event mode</span>
              <input type="hidden" name="eventMode" value={eventMode} />
              <div className="grid h-[42px] grid-cols-3 rounded-xl border border-line-strong bg-bg p-1">
                {(
                  [
                    ["offline", "Offline"],
                    ["online", "Online"],
                    ["hybrid", "Hybrid"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setEventMode(val)}
                    className={`rounded-lg text-xs font-semibold transition-colors ${
                      eventMode === val
                        ? "bg-ink text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Venue</span>
              <input
                name="venue"
                required
                maxLength={160}
                defaultValue={event?.venue}
                onChange={(e) => setPreviewVenue(e.target.value)}
                placeholder={
                  eventMode === "online"
                    ? "Online (Zoom / Discord)"
                    : "e.g. Main Auditorium"
                }
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Meeting link (Online / Hybrid)
              </span>
              <input
                name="meetingUrl"
                type="url"
                defaultValue={event?.meeting_url ?? ""}
                placeholder="https://meet.google.com/..."
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <DateTimeField
              label="Starts (IST)"
              name="starts"
              value={event?.starts_at}
            />
            <DateTimeField
              label="Ends (IST)"
              name="ends"
              value={event?.ends_at}
            />
            <DateTimeField
              label="Registration deadline (IST)"
              name="deadline"
              value={event?.registration_deadline}
            />
          </div>
        </div>

        {/* 5. PRIZES, RULES & CONTACT */}
        <div className="rounded-2xl border border-line bg-bg/50 p-5 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Award className="h-4.5 w-4.5 text-accent" />
            5. Prizes, Rules &amp; Contact
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Prize pool &amp; rewards (optional)
              </span>
              <input
                name="prizePool"
                maxLength={200}
                defaultValue={event?.prize_pool ?? ""}
                placeholder="e.g. ₹50,000 Pool · 1st ₹25k · Swag & Certificates"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">
                Coordinator contact (email / phone / Discord)
              </span>
              <input
                name="contactInfo"
                maxLength={200}
                defaultValue={event?.contact_info ?? ""}
                placeholder="e.g. events@college.edu · +91 98765 43210"
                className={inputClass}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              Rules &amp; guidelines (optional)
            </span>
            <textarea
              name="rules"
              rows={4}
              maxLength={3000}
              defaultValue={event?.rules ?? ""}
              placeholder={"- Bring your own laptop and college ID\n- Original code written during the hackathon only\n- Submit GitHub repo + demo link before deadline"}
              className={inputClass}
            />
          </label>
        </div>

        {/* Publish & Approval Checkboxes */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface-elevated/60 p-5">
          <div className="flex flex-col gap-2.5">
            <label className="flex items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                name="published"
                defaultChecked={event?.published}
                className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
              />
              <ShieldCheck className="h-4 w-4 text-accent" />
              Publish immediately on EventHub
            </label>

            <label className="flex items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                name="requireApproval"
                defaultChecked={Boolean(event?.require_approval)}
                className="h-4 w-4 rounded border-line-strong accent-[#e10600]"
              />
              <span>
                Require approval before confirming registrations
                <span className="ml-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  (Admin/Organizer review)
                </span>
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover disabled:opacity-55"
          >
            {pending
              ? "Saving..."
              : uploading
                ? "Uploading banner..."
                : event
                  ? "Save changes"
                  : "Create event"}
          </button>
        </div>

        {message && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              message === "Event saved."
                ? "border-emerald-600/25 bg-emerald-50 text-emerald-800"
                : "border-warning/35 bg-warning/10 text-warning"
            }`}
          >
            {message}
          </p>
        )}
      </fieldset>
    </form>
  );
}

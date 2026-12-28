import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Shield } from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import { SectionHeader } from "@/app/components/ui/SectionHeader";
import { requireStaff } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { AuditLogViewer, type AuditItem } from "./AuditLogViewer";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const { role } = await requireStaff();
  if (role !== "admin") redirect("/dashboard");

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("audit_logs")
    .select("id,action,target_type,actor_email,details,created_at")
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <EventShell staff={role}>
      <div className="space-y-10">
        <SectionHeader
          eyebrow="EventHub / Administration"
          title="Audit"
          accent="log"
          description="Chronological record of event edits, deletions, approvals, feedback, and platform actions."
          action={
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent"
            >
              <ArrowLeft className="h-4 w-4" />
              Admin Dashboard
            </Link>
          }
        />

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
            <Shield className="h-4 w-4 text-accent" />
            Last 300 recorded platform events
          </div>

          {error ? (
            <p className="rounded-2xl border border-danger/35 bg-danger/10 p-5 text-sm text-danger">
              Unable to load audit logs.
            </p>
          ) : (
            <AuditLogViewer logs={(data ?? []) as AuditItem[]} />
          )}
        </section>
      </div>
    </EventShell>
  );
}

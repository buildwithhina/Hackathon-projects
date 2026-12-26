import type { ReactNode } from "react";
import { requireStudent } from "@/lib/events";
import { EventShellClient } from "@/app/components/EventShellClient";

export async function EventShell({
  children,
  staff,
  signedIn,
}: {
  children: ReactNode;
  staff?: string;
  signedIn?: boolean;
}) {
  const isStaff = ["admin", "organizer", "volunteer"].includes(staff ?? "");
  const isLoggedIn = Boolean(signedIn || isStaff);

  let unreadCount = 0;

  if (isLoggedIn) {
    const { supabase, user } = await requireStudent();

    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null);

    if (!error) {
      unreadCount = count ?? 0;
    }
  }

  return (
    <EventShellClient
      staff={staff}
      signedIn={signedIn}
      unreadCount={unreadCount}
    >
      {children}
    </EventShellClient>
  );
}
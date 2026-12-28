import { authDestination } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");
  const next = authDestination(url.searchParams.get("next"));
  const portal = url.searchParams.get("portal");

  if (code) {
    const supabase = await createClient();

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.redirect(new URL("/login?error=auth", url.origin));
      }

      // Safe Organizer self-onboarding: only assigns 'organizer' when no staff row exists.
      if (portal === "signup-organizer") {
        const admin = createAdminClient();
        const { data: existing } = await admin
          .from("eventhub_staff")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!existing) {
          await admin.from("eventhub_staff").insert({
            user_id: user.id,
            role: "organizer",
          });
        }

        return NextResponse.redirect(new URL("/organizer", url.origin));
      }

      if (portal === "organizer" || portal === "volunteer") {
        const { data: staff, error: staffError } = await supabase
          .from("eventhub_staff")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (staffError) {
          return NextResponse.redirect(
            new URL("/login?error=auth", url.origin)
          );
        }

        const role = staff?.role;

        if (
          portal === "organizer" &&
          role !== "admin" &&
          role !== "organizer"
        ) {
          return NextResponse.redirect(
            new URL(
              "/login?portal=organizer&error=unauthorized",
              url.origin
            )
          );
        }

        if (
          portal === "volunteer" &&
          role !== "admin" &&
          role !== "organizer" &&
          role !== "volunteer"
        ) {
          return NextResponse.redirect(
            new URL(
              "/login?portal=volunteer&error=unauthorized",
              url.origin
            )
          );
        }

        return NextResponse.redirect(
          new URL(
            portal === "organizer" ? "/organizer" : "/check-in",
            url.origin
          )
        );
      }

      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  const loginUrl = new URL("/login", url.origin);
  loginUrl.searchParams.set("error", "auth");

  return NextResponse.redirect(loginUrl);
}

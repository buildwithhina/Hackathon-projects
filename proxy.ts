
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookies, headers) {
          for (const { name, value } of cookies) {
            request.cookies.set(name, value);
          }

          const updated = NextResponse.next({ request });

          for (const cookie of response.cookies.getAll()) {
            updated.cookies.set(cookie);
          }

          for (const { name, value, options } of cookies) {
            updated.cookies.set(name, value, options);
          }

          for (const [name, value] of Object.entries(headers)) {
            updated.headers.set(name, value);
          }

          response = updated;
        },
      },
    }
  );

  // Check whether the user is authenticated
  const { data, error } = await supabase.auth.getClaims();

  const claims = data?.claims;

  if (error) {
    console.error("Supabase authentication error:", error.message);
  }

  // Redirect unauthenticated users to login
  if (!claims) {
    const loginUrl = request.nextUrl.clone();

    loginUrl.pathname = "/login";
    loginUrl.search = "";

    loginUrl.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search
    );

    const redirectResponse = NextResponse.redirect(loginUrl);

    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }

    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/register/:path*",
    "/my-registrations/:path*",
    "/my-submissions/:path*",
    "/my-achievements/:path*",
    "/my-feedback/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/check-in/:path*",
    "/organizer/:path*",
    "/admin/:path*",
  ],
};

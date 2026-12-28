const ALLOWED_EXACT_PATHS = new Set([
  "/dashboard",
  "/explore",
  "/saved",
  "/leaderboard",
  "/verify",
  "/my-registrations",
  "/my-submissions",
  "/my-achievements",
  "/my-feedback",
  "/notifications",
  "/profile",
  "/forgot-password",
]);

const ALLOWED_PATTERNS = [
  /^\/register\?event=[0-9a-f-]{36}$/i,
  /^\/events\/[0-9a-f-]{36}$/i,
  /^\/events\/[0-9a-f-]{36}\/submissions$/i,
  /^\/events\/[0-9a-f-]{36}\/team-finder$/i,
  /^\/u\/[0-9a-f-]{36}$/i,
];

export function authDestination(value: string | null) {
  if (!value) return "/dashboard";

  // Reject protocol-relative or absolute URLs strictly
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }

  if (ALLOWED_EXACT_PATHS.has(value)) {
    return value;
  }

  if (ALLOWED_PATTERNS.some((pattern) => pattern.test(value))) {
    return value;
  }

  return "/dashboard";
}

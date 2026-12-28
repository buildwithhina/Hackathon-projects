import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

/**
 * Fetches all Auth users across pagination pages instead of stopping at page 1.
 */
export async function listAllAuthUsers(
  admin: SupabaseClient
): Promise<{ users: User[]; error: string | null }> {
  const allUsers: User[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: PAGE_SIZE,
    });

    if (error) {
      return { users: allUsers, error: error.message };
    }

    const batch = data?.users ?? [];
    allUsers.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
  }

  return { users: allUsers, error: null };
}

/**
 * Finds an Auth user by email (case-insensitive) across all pagination pages.
 */
export async function findAuthUserByEmail(
  admin: SupabaseClient,
  email: string
): Promise<{ user: User | null; error: string | null }> {
  const targetEmail = email.trim().toLowerCase();

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: PAGE_SIZE,
    });

    if (error) {
      return { user: null, error: error.message };
    }

    const batch = data?.users ?? [];
    const match = batch.find(
      (u) => (u.email ?? "").trim().toLowerCase() === targetEmail
    );
    if (match) {
      return { user: match, error: null };
    }

    if (batch.length < PAGE_SIZE) {
      break;
    }
  }

  return { user: null, error: null };
}

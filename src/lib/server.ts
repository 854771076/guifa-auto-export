import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export const schema = process.env.SUPABASE_SCHEMA || "car_site";
export const mediaBucket = schema.replaceAll("_", "-") + "-media";
export const draftBucket = schema.replaceAll("_", "-") + "-drafts";
export function inquiryDb() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      db: { schema },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
export async function sessionDb() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      db: { schema },
      cookieOptions: { name: "car-site-auth" },
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (items) => {
          try {
            items.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {}
        },
      },
    },
  );
}
export async function adminDb() {
  const db = await sessionDb();
  const { data: identity, error } = await db.auth.getClaims();
  if (error || !identity?.claims.sub) throw new Error("UNAUTHORIZED");
  const { data } = await db.rpc("admin_session_allowed");
  if (!data) throw new Error("FORBIDDEN");
  return db;
}

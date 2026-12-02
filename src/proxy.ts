import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/cars/")) {
    const slug = request.nextUrl.pathname.split("/")[2];
    if (slug && !/^\d+$/.test(slug)) {
      const db = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
          db: { schema: process.env.SUPABASE_SCHEMA || "car_site" },
          auth: { persistSession: false },
        },
      );
      const { data } = await db
        .from("categories")
        .select("id")
        .eq("enabled", true)
        .contains("data", { aliases: [slug] })
        .maybeSingle();
      if (data) {
        const target = request.nextUrl.clone();
        target.pathname = "/cars/" + data.id;
        return NextResponse.redirect(target, 308);
      }
    }
    return NextResponse.next();
  }
  let response = NextResponse.next({ request });
  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { name: "car-site-auth" },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  await db.auth.getClaims();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/cars/:path*"],
};

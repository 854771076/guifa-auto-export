import { NextRequest, NextResponse } from "next/server";
import { sessionDb } from "@/lib/server";

export async function GET(req: NextRequest) {
  const db = await sessionDb();
  const code = req.nextUrl.searchParams.get("code");
  let reason = "oauth_failed";
  if (code) {
    const { data, error } = await db.auth.exchangeCodeForSession(code);
    if (!error && data.session?.provider_token) {
      // Verify the actual provider token, rather than mutable user metadata or a linked identity alone.
      const response = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          headers: { Authorization: `Bearer ${data.session.provider_token}` },
          cache: "no-store",
        },
      ).catch(() => null);
      const google = response?.ok ? await response.json() : null;
      const identity = data.user?.identities?.find(
        (x) => x.provider === "google",
      );
      if (
        google?.sub &&
        google.email_verified &&
        identity?.identity_data?.sub === google.sub
      ) {
        const allowed = await db.rpc("authorize_google_session", {
          p_secret: process.env.INQUIRY_RPC_TOKEN!,
        });
        if (!allowed.error && allowed.data === true) {
          return NextResponse.redirect(new URL("/admin", req.url), {
            headers: { "Cache-Control": "private, no-store" },
          });
        }
        reason = "not_admin";
      }
    }
  }
  await db.auth.signOut({ scope: "local" });
  return NextResponse.redirect(
    new URL(`/admin/login?error=${reason}`, req.url),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

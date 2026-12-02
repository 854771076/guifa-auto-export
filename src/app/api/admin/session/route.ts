import { NextResponse } from "next/server";
import { adminDb } from "@/lib/server";
export async function GET() {
  try {
    await adminDb();
    return NextResponse.json(
      { authenticated: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { authenticated: false },
      {
        status: e instanceof Error && e.message === "UNAUTHORIZED" ? 401 : 403,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}

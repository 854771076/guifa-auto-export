import { NextResponse } from "next/server";
import { adminDb } from "@/lib/server";
export async function GET() {
  try {
    const db = await adminDb();
    const { data, error } = await db.rpc("admin_stats");
    if (error) throw error;
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "Unauthorized" },
      {
        status: e instanceof Error && e.message === "UNAUTHORIZED" ? 401 : 403,
      },
    );
  }
}

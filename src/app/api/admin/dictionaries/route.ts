import { NextResponse } from "next/server";
import { adminDb } from "@/lib/server";
import { publicRows } from "@/lib/public-data";
export async function GET() {
  try {
    await adminDb();
    const rows = await Promise.all(
      [
        "brands",
        "body_types",
        "fuels",
        "transmissions",
        "drive_types",
        "part_categories",
        "faq_categories",
      ].map(async (t) => {
        const data = await publicRows(t);
        return [t, (data || []).map((x) => x.data)];
      }),
    );
    return NextResponse.json(Object.fromEntries(rows), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
}

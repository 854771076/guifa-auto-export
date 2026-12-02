import { NextRequest, NextResponse } from "next/server";
import { adminDb, draftBucket } from "@/lib/server";
export async function GET(req: NextRequest) {
  try {
    const db = await adminDb();
    const path = req.nextUrl.searchParams.get("path") || "";
    if (!/^admin\/[a-f0-9-]+\.(jpeg|png|webp|avif)$/.test(path))
      return new NextResponse(null, { status: 400 });
    const { data, error } = await db.storage.from(draftBucket).download(path);
    if (error || !data) return new NextResponse(null, { status: 404 });
    return new NextResponse(data, {
      headers: {
        "Content-Type": data.type,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse(null, { status: 401 });
  }
}

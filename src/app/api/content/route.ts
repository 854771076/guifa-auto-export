import { NextRequest, NextResponse } from "next/server";
import { publicRows } from "@/lib/public-data";
export async function GET(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang") || "",
    page = req.nextUrl.searchParams.get("page") || "";
  if (
    !["zh", "ru", "es", "ar", "fr"].includes(lang) ||
    !["home", "about", "faq", "process"].includes(page)
  )
    return NextResponse.json(
      { error: "Invalid content request" },
      { status: 400 },
    );
  try {
    const [row] = await publicRows("translations", `${lang}-${page}`);
    return NextResponse.json(
      { content: row?.data.content || null },
      { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load translation" },
      { status: 503 },
    );
  }
}

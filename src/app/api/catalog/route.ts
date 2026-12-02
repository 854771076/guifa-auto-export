import { NextRequest, NextResponse } from "next/server";
import { catalogData } from "@/lib/public-data";
import { catalogParams } from "@/lib/catalog-params";
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  try {
    const data = await catalogData(catalogParams(p));
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=0, must-revalidate" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load inventory" },
      { status: 500 },
    );
  }
}

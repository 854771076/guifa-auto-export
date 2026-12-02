import { NextRequest, NextResponse } from "next/server";
import { inquiryDb } from "@/lib/server";
import { z } from "zod";
const input = z.object({
  email: z.string().trim().pipe(z.email().max(254)),
  message: z.string().trim().min(10).max(5000),
  name: z.string().max(120).optional(),
  phone: z.string().max(100).optional(),
  whatsapp: z.string().max(100).optional(),
  wechat: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  company: z.string().max(150).optional(),
  budget: z.string().max(100).optional(),
  vehicle: z.string().max(300).optional(),
  carId: z.string().max(100).optional(),
  website: z.string().max(0).optional(),
  idempotencyKey: z.uuid(),
});
export async function POST(req: NextRequest) {
  try {
    const body = input.safeParse(await req.json());
    if (!body.success)
      return NextResponse.json(
        {
          error:
            "Please enter a valid email and a message of at least 10 characters.",
        },
        { status: 400 },
      );
    const db = inquiryDb();
    if (body.data.carId) {
      const { data: vehicle, error } = await db
        .from("vehicles")
        .select("id")
        .eq("id", body.data.carId)
        .eq("enabled", true)
        .maybeSingle();
      if (error) throw error;
      if (!vehicle)
        return NextResponse.json(
          {
            error:
              "This vehicle is no longer available. Please choose another vehicle.",
          },
          { status: 400 },
        );
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
    const { createHash } = await import("node:crypto");
    const hash = createHash("sha256")
      .update(ip + process.env.INQUIRY_RPC_TOKEN)
      .digest("hex");
    const { data: ok, error } = await db.rpc("submit_inquiry", {
      p_id: body.data.idempotencyKey,
      p_ip: hash,
      p_data: body.data,
      p_secret: process.env.INQUIRY_RPC_TOKEN,
    });
    if (error?.message.includes("Vehicle unavailable"))
      return NextResponse.json(
        {
          error:
            "This vehicle is no longer available. Please choose another vehicle.",
        },
        { status: 400 },
      );
    if (error)
      return NextResponse.json(
        { error: "Unable to send. Please try again." },
        { status: 500 },
      );
    if (!ok)
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

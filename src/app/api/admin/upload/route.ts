import { NextRequest, NextResponse } from "next/server";
import { adminDb, draftBucket } from "@/lib/server";
export async function POST(req: NextRequest) {
  try {
    const db = await adminDb();
    const form = await req.formData();
    const file = form.get("file");
    if (
      !(file instanceof File) ||
      !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
        file.type,
      ) ||
      file.size > 12 * 1024 * 1024
    )
      return NextResponse.json(
        { error: "请上传 12MB 以内的 JPG、PNG、WebP 或 AVIF 图片" },
        { status: 400 },
      );
    const key = `admin/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const { error } = await db.storage
      .from(draftBucket)
      .upload(key, file, { contentType: file.type });
    if (error) throw error;
    const url = "/api/admin/asset?path=" + encodeURIComponent(key);
    await db.from("media").insert({
      enabled: false,
      data: {
        title: file.name,
        url,
        size: file.size,
        storagePath: key,
        bucket: draftBucket,
      },
    });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "无权限或上传失败" }, { status: 403 });
  }
}

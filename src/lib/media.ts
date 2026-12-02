import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { draftBucket, mediaBucket, adminDb } from "./server";
export async function publishMedia(
  data: any,
  db: Awaited<ReturnType<typeof adminDb>>,
) {
  const cache = new Map<string, string>();
  async function visit(value: any): Promise<any> {
    if (
      typeof value === "string" &&
      value.startsWith("/api/admin/asset?path=")
    ) {
      const path =
        new URL(value, "http://local").searchParams.get("path") || "";
      if (!/^admin\/[a-f0-9-]+\.(jpeg|png|webp|avif)$/.test(path))
        throw Error("Invalid media path");
      if (cache.has(path)) return cache.get(path);
      const { data: blob, error } = await db.storage
        .from(draftBucket)
        .download(path);
      if (error || !blob) throw Error("图片不可读取，请重新上传");
      const upload = await db.storage
        .from(mediaBucket)
        .upload(path, blob, { upsert: true, contentType: blob.type });
      if (upload.error) throw Error("发布图片失败，请重试");
      const url = db.storage.from(mediaBucket).getPublicUrl(path)
        .data.publicUrl;
      cache.set(path, url);
      await db
        .from("media")
        .update({
          data: {
            title: path.split("/").at(-1),
            url,
            storagePath: path,
            bucket: mediaBucket,
          },
          enabled: true,
        })
        .contains("data", { storagePath: path });
      return url;
    }
    if (Array.isArray(value)) return Promise.all(value.map(visit));
    if (value && typeof value === "object") {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(value)) out[k] = await visit(v);
      if (
        out.storagePath &&
        typeof out.url === "string" &&
        out.url.includes(`/object/public/${mediaBucket}/`)
      )
        out.bucket = mediaBucket;
      return out;
    }
    return value;
  }
  return visit(data);
}

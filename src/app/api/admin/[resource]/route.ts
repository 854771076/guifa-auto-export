import { NextRequest, NextResponse } from "next/server";
import { adminDb, mediaBucket, draftBucket } from "@/lib/server";
import { resources } from "@/lib/resources";
import { publishMedia } from "@/lib/media";
import { invalidatePublicData } from "@/lib/public-data";
import { configurationError } from "@/lib/site-config";
import { inquiryStatuses } from "@/lib/inquiries";
export const dynamic = "force-dynamic";
async function handle(
  req: NextRequest,
  ctx: { params: Promise<{ resource: string }> },
) {
  try {
    const { resource } = await ctx.params;
    if (!resources.includes(resource as never))
      return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const db = await adminDb();
    const id = req.nextUrl.searchParams.get("id");
    let result;
    if (req.method === "GET") {
      if (id) result = await db.from(resource).select("*").eq("id", id);
      else {
        const p = req.nextUrl.searchParams;
        const integer = (value: string | null, fallback: number, max: number) =>
          Math.min(max, Math.max(0, Math.floor(Number(value) || fallback)));
        const { data, error } = await db.rpc("admin_list", {
          p_resource: resource,
          p_search: (p.get("q") || "").slice(0, 100),
          p_enabled: p.get("status") || "all",
          p_offset: integer(p.get("offset"), 0, 1000000),
          p_limit: Math.max(1, integer(p.get("limit"), 20, 100)),
        });
        result = { data: data?.data || [], error, count: data?.total || 0 };
      }
      if (resource === "vehicles" && id && result.data) {
        const prices = await db
          .from("vehicle_prices")
          .select("*")
          .in(
            "vehicle_id",
            result.data.map((x: { id: string }) => x.id),
          );
        const byId = new Map(
          (prices.data || []).map((x) => [x.vehicle_id, x.amount]),
        );
        result.data = result.data.map((x: Record<string, unknown>) => ({
          ...x,
          privatePrice: byId.get(x.id),
        }));
      }
    } else {
      if (
        req.headers.get("origin") &&
        req.headers.get("origin") !== req.nextUrl.origin
      )
        return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
      if (req.method === "DELETE") {
        if (!id)
          return NextResponse.json({ error: "Missing id" }, { status: 400 });
        if (resource === "media") {
          const item = await db
            .from("media")
            .select("data")
            .eq("id", id)
            .single();
          if (item.data) {
            const d = item.data.data;
            const refs = await db.rpc("media_reference_count", {
              p_url: d.url || "",
            });
            if (refs.error) throw refs.error;
            if (refs.data > 0)
              return NextResponse.json(
                { error: `该图片仍被 ${refs.data} 条内容引用，请先解除引用。` },
                { status: 400 },
              );
            if (
              d.storagePath &&
              [mediaBucket, draftBucket].includes(d.bucket)
            ) {
              const deletion = await db.storage
                .from(d.bucket)
                .remove([d.storagePath]);
              if (deletion.error) throw deletion.error;
            }
          }
        }
        const moveTo = req.nextUrl.searchParams.get("moveTo");
        if (resource === "categories" && moveTo) {
          const moved = await db.rpc("delete_category", {
            p_id: id,
            p_target: moveTo,
          });
          result = { data: [{ id }], error: moved.error, count: 1 };
        } else result = await db.from(resource).delete().eq("id", id).select();
      } else {
        const b = await req.json();
        if (!b.data || typeof b.data !== "object" || Array.isArray(b.data))
          return NextResponse.json({ error: "Invalid data" }, { status: 400 });
        if (JSON.stringify(b.data).length > 250000)
          return NextResponse.json(
            { error: "内容超过大小限制" },
            { status: 400 },
          );
        if (resource === "vehicles") {
          if (
            !String(b.data.brand || "").trim() ||
            !String(b.data.model || "").trim()
          )
            return NextResponse.json(
              { error: "请填写品牌和车型" },
              { status: 400 },
            );
          for (const key of ["price", "amount", "privatePrice", "vin"])
            delete b.data[key];
          if (
            b.privatePrice !== undefined &&
            b.privatePrice !== null &&
            (!Number.isFinite(Number(b.privatePrice)) ||
              Number(b.privatePrice) < 0)
          )
            return NextResponse.json(
              { error: "内部价格必须为非负数" },
              { status: 400 },
            );
        }
        if (resource === "contacts") {
          b.data.kind ||= "whatsapp";
          if (!b.data.title)
            return NextResponse.json(
              { error: "请填写联系方式名称" },
              { status: 400 },
            );
          if (
            [
              "facebook",
              "instagram",
              "tiktok",
              "youtube",
              "telegram",
              "linkedin",
              "x",
              "website",
            ].includes(b.data.kind) &&
            !/^https:\/\/[^\s]+$/.test(b.data.url || "")
          )
            return NextResponse.json(
              { error: "请填写完整的 https:// 社交主页链接" },
              { status: 400 },
            );
          if (b.data.url && !/^(https?:\/\/|tel:|mailto:)/i.test(b.data.url))
            return NextResponse.json(
              { error: "不支持的链接类型" },
              { status: 400 },
            );
        }
        if (resource === "settings") {
          const error = configurationError(b.id || id || "", b.data);
          if (error) return NextResponse.json({ error }, { status: 400 });
        }
        if (resource === "inquiries") {
          if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.data.email || "")) ||
            String(b.data.email).length > 254
          )
            return NextResponse.json(
              { error: "请填写有效的客户邮箱" },
              { status: 400 },
            );
          b.data.message = String(b.data.message || "").trim();
          if (b.data.message.length < 10 || b.data.message.length > 5000)
            return NextResponse.json(
              { error: "客户需求需填写 10–5000 个字符" },
              { status: 400 },
            );
          b.data.status ||= "new";
          if (!Object.hasOwn(inquiryStatuses, b.data.status))
            return NextResponse.json(
              { error: "无效的跟进状态" },
              { status: 400 },
            );
          if (String(b.data.notes || "").length > 10000)
            return NextResponse.json(
              { error: "内部记录请控制在 10000 字符以内" },
              { status: 400 },
            );
        }
        if (b.enabled !== false) b.data = await publishMedia(b.data, db);
        const row = {
          data: b.data,
          enabled: b.enabled !== false,
          sort_order: Number(b.sort_order) || 0,
          ...(resource === "vehicles"
            ? { category_id: b.category_id || b.data.type || "used" }
            : {}),
          ...(resource === "settings"
            ? { is_public: b.is_public !== false }
            : {}),
        };
        if (
          resource === "categories" &&
          !/^[a-z][a-z0-9-]{1,40}$/.test(b.id || id || "")
        )
          return NextResponse.json(
            { error: "分类标识须为小写英文、数字或短横线，且以字母开头" },
            { status: 400 },
          );
        if (resource === "categories" && id && b.id && b.id !== id) {
          const existing = await db
            .from("categories")
            .select("data")
            .eq("id", id)
            .single();
          row.data.aliases = [...(existing.data?.data.aliases || []), id];
        }
        result = id
          ? await db
              .from(resource)
              .update({
                ...row,
                ...(resource === "categories" && b.id
                  ? { id: String(b.id) }
                  : {}),
                updated_at: new Date().toISOString(),
              })
              .eq("id", id)
              .select()
          : await db
              .from(resource)
              .insert({ ...row, ...(b.id ? { id: String(b.id) } : {}) })
              .select();
        if (
          !result.error &&
          resource === "vehicles" &&
          result.data?.[0] &&
          b.privatePrice !== undefined
        ) {
          const p = await db.from("vehicle_prices").upsert({
            vehicle_id: result.data[0].id,
            amount:
              b.privatePrice === "" || b.privatePrice === null
                ? null
                : Number(b.privatePrice),
          });
          if (p.error) throw Error("车辆已保存，但内部价格保存失败，请重试");
        }
      }
    }
    if (result.error)
      return NextResponse.json(
        {
          error:
            result.error.code === "23505" && resource === "contacts"
              ? "该渠道已有默认联系人，请先取消原默认状态"
              : result.error.code === "23503"
                ? "该分类仍有车辆引用，请先转移车辆"
                : result.error.message,
        },
        { status: 400 },
      );
    if (req.method !== "GET" && resource !== "inquiries") invalidatePublicData();
    return NextResponse.json(
      { data: result.data, total: result.count ?? result.data?.length ?? 0 },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    const m = e instanceof Error ? e.message : "Request failed";
    return NextResponse.json(
      { error: m },
      { status: m === "UNAUTHORIZED" ? 401 : m === "FORBIDDEN" ? 403 : 500 },
    );
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;

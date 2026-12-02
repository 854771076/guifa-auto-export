import fs from "node:fs";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env.mjs";
env();
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { db: { schema: "car_site" } },
);
const map = JSON.parse(fs.readFileSync(".local/import/media-map.json", "utf8"));
const report = JSON.parse(fs.readFileSync("reports/source-sync.json", "utf8"));
const remaining = [];
for (const item of report.errors) {
  if (!item.url) {
    remaining.push(item);
    continue;
  }
  try {
    const r = await fetch("https://www.guifacar.com" + item.url, {
      signal: AbortSignal.timeout(90000),
    });
    if (!r.ok) throw Error(r.status);
    const key =
      "source/" +
      crypto.createHash("sha256").update(item.url).digest("hex").slice(0, 24) +
      (item.url.match(/\.[a-zA-Z]+$/)?.[0].toLowerCase() || ".jpg");
    const { error } = await db.storage
      .from("car-site-media")
      .upload(key, Buffer.from(await r.arrayBuffer()), {
        upsert: true,
        contentType: r.headers.get("content-type") || "image/jpeg",
      });
    if (error) throw error;
    map[item.url] = db.storage
      .from("car-site-media")
      .getPublicUrl(key).data.publicUrl;
  } catch (e) {
    remaining.push({ ...item, error: e.message });
  }
}
function transform(v) {
  if (typeof v === "string")
    return v.startsWith("/uploads/") ? map[v] || null : v;
  if (Array.isArray(v)) return v.map(transform);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, transform(x)]),
    );
  return v;
}
const source = JSON.parse(
  fs.readFileSync(".local/import/source-cars.json", "utf8"),
);
const { data: vehicles } = await db.from("vehicles").select("*");
let repaired = 0;
for (const row of vehicles) {
  if (!row.data.images?.some((x) => !x.url)) continue;
  const raw = source.cars.find((x) => String(x.id) === row.id);
  if (!raw) continue;
  const images = transform(raw.images);
  if (images.every((x) => x.url)) {
    const { error } = await db
      .from("vehicles")
      .update({ data: { ...row.data, images } })
      .eq("id", row.id);
    if (error) throw error;
    repaired++;
  }
}
for (const table of ["pages", "news", "translations"]) {
  const { data: rows } = await db.from(table).select("*");
  for (const row of rows || []) {
    if (!JSON.stringify(row.data).includes(":null")) continue;
    let raw;
    if (table === "pages" && ["home", "about"].includes(row.id)) {
      const r = await fetch(
        "https://www.guifacar.com/api/public/" + row.id + "?lang=en",
      );
      raw = (await r.json()).data;
    } else if (table === "news") {
      const r = await fetch(
        "https://www.guifacar.com/api/public/about?lang=en",
      );
      raw = (await r.json()).data.news.find((x) => String(x.id) === row.id);
    } else if (table === "translations") {
      const r = await fetch(
        `https://www.guifacar.com/api/public/${row.data.page}?lang=${row.data.lang}`,
      );
      raw = { ...row.data, content: (await r.json()).data };
    }
    if (raw) {
      const { error } = await db
        .from(table)
        .update({ data: transform(raw) })
        .eq("id", row.id);
      if (error) throw error;
    }
  }
}
fs.writeFileSync(".local/import/media-map.json", JSON.stringify(map));
report.errors = remaining;
report.media = Object.keys(map).length;
report.repairedVehicles = repaired;
fs.writeFileSync("reports/source-sync.json", JSON.stringify(report, null, 2));
console.log({
  media: report.media,
  repairedVehicles: repaired,
  errors: remaining,
});

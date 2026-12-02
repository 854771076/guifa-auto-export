import fs from "node:fs";
import crypto from "node:crypto";
import { importContext } from "./import-context.mjs";
const { db, root, schema, bucket, mapFile, sourceFile, reportFile } =
  importContext();
const get = async (path) => {
  const r = await fetch(root + path, { signal: AbortSignal.timeout(45000) });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return (await r.json()).data;
};
const locales = ["en", "zh", "ru", "es", "ar", "fr"];
const cache = fs.existsSync(mapFile)
  ? JSON.parse(fs.readFileSync(mapFile, "utf8"))
  : {};
const errors = [];
let uploaded = 0;
async function media(url) {
  if (!url || typeof url !== "string" || !url.startsWith("/uploads/"))
    return url;
  if (cache[url]) return cache[url];
  try {
    const r = await fetch(root + url, { signal: AbortSignal.timeout(45000) });
    if (!r.ok) throw Error(`HTTP ${r.status}`);
    const bytes = Buffer.from(await r.arrayBuffer());
    const path =
      "source/" +
      crypto.createHash("sha256").update(url).digest("hex").slice(0, 24) +
      (url.match(/\.[a-zA-Z]+$/)?.[0].toLowerCase() || ".jpg");
    const { error } = await db.storage.from(bucket).upload(path, bytes, {
      contentType: r.headers.get("content-type") || "image/jpeg",
      upsert: true,
    });
    if (error) throw error;
    cache[url] = db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    uploaded++;
    if (uploaded % 40 === 0) {
      fs.writeFileSync(mapFile, JSON.stringify(cache));
      console.log("media transferred", uploaded);
    }
    return cache[url];
  } catch (e) {
    errors.push({ url, error: e.message });
    return null;
  }
}
async function transform(v) {
  if (typeof v === "string") return media(v);
  if (Array.isArray(v)) return Promise.all(v.map(transform));
  if (v && typeof v === "object") {
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = await transform(x);
    return out;
  }
  return v;
}
async function insert(table, rows) {
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += 50) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 50), {
      onConflict: table === "vehicle_prices" ? "vehicle_id" : "id",
      ignoreDuplicates: true,
    });
    if (error) throw Error(table + ": " + error.message);
  }
}
const cars = await get("/api/public/cars?lang=en&page=1&limit=100&sort=newest");
const seen = new Set(cars.cars.map((x) => String(x.id)));
for (let page = 2; cars.cars.length < cars.pagination.total; page++) {
  const next = await get(
    `/api/public/cars?lang=en&page=${page}&limit=100&sort=newest`,
  );
  const unique = next.cars.filter((x) => !seen.has(String(x.id)));
  if (!unique.length)
    throw Error("Source pagination stopped before reaching reported total");
  for (const item of unique) seen.add(String(item.id));
  cars.cars.push(...unique);
}
fs.writeFileSync(sourceFile, JSON.stringify(cars));
await insert(
  "categories",
  [
    ["used", "Used Cars"],
    ["new", "New Cars"],
    ["special", "Special Vehicles"],
  ].map(([id, title], sort_order) => ({
    id,
    data: { title, slug: id },
    sort_order,
  })),
);
for (const [table, values] of [
  ["body_types", cars.filters.categories],
  ["brands", [...new Set(cars.cars.map((x) => x.brand.trim()))]],
  ["fuels", [...new Set(cars.cars.map((x) => x.fuel.trim()))]],
])
  await insert(
    table,
    values.map((title, i) => ({
      id: String(i + 1),
      data: { title },
      sort_order: i,
    })),
  );
// Bounded worker pool; no writes are made to the source website.
let index = 0;
const vehicleRows = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (index < cars.cars.length) {
      const car = cars.cars[index++];
      const { price, similarCars, ...safe } = car;
      const payload = await transform(safe);
      payload.brand = payload.brand.trim();
      payload.model = payload.model.trim();
      payload.priceDisplay = "$" + Math.floor(Number(price) / 1000) + "xxx";
      payload.sourceUrl = root + "/cars/" + car.id;
      payload.syncedAt = new Date().toISOString();
      vehicleRows.push({
        id: String(car.id),
        category_id: car.type,
        data: payload,
        enabled: true,
        sort_order: cars.cars.indexOf(car),
      });
      if (vehicleRows.length % 20 === 0)
        console.log("vehicles prepared", vehicleRows.length);
    }
  }),
);
await insert("vehicles", vehicleRows);
for (const [table, key] of [
  ["transmissions", "transmission"],
  ["drive_types", "driveType"],
]) {
  await insert(
    table,
    [...new Set(vehicleRows.map((x) => x.data[key]).filter(Boolean))].map(
      (title) => ({
        id:
          "source-" +
          crypto.createHash("sha256").update(title).digest("hex").slice(0, 20),
        data: { title },
      }),
    ),
  );
}

await insert(
  "vehicle_prices",
  cars.cars
    .map((x) => ({ vehicle_id: String(x.id), amount: x.price }))
    .map((x) => x),
);
const settings = await get("/api/public/settings?lang=en");
const mapped = await transform(settings);
await insert(
  "settings",
  Object.entries(mapped).map(([id, data]) => ({ id, data })),
);
const contacts = [];
for (const [kind, key] of [
  ["phone", "phones"],
  ["whatsapp", "whatsappNumbers"],
  ["wechat", "wechatIds"],
])
  for (const c of mapped.contact[key] || [])
    contacts.push({
      id: `${kind}-${c.id}`,
      data: {
        title: c.note || kind,
        kind,
        value: c.number,
        url:
          kind === "whatsapp"
            ? "https://wa.me/" + c.number.replace(/\D/g, "")
            : kind === "phone"
              ? "tel:" + c.number
              : "",
        positions: ["footer", "floating", "inquiry"],
        qrCode:
          kind === "wechat"
            ? c.qrCode ||
              (String(c.id) === String(mapped.contact.wechatIds?.[0]?.id)
                ? mapped.contact.wechatQrCode
                : null)
            : null,
      },
      sort_order: contacts.length,
    });
await insert("contacts", contacts);
for (const lang of locales) {
  for (const name of ["home", "about", "faq", "process"]) {
    try {
      const raw = await get(`/api/public/${name}?lang=${lang}`);
      const data = await transform(raw);
      if (lang === "en") {
        if (name === "faq" || name === "process")
          await insert(
            name,
            data.map((x, i) => ({
              id: String(x.id),
              data: x,
              sort_order: x.sortOrder ?? i,
            })),
          );
        else {
          await insert("pages", [{ id: name, data }]);
          if (name === "about") {
            const news = data.news || data.records || [];
            if (Array.isArray(news))
              await insert(
                "news",
                news.map((x, i) => ({
                  id: String(x.id || i),
                  data: x,
                  sort_order: i,
                })),
              );
          }
        }
      }
      if (lang === "en" && name === "faq") {
        const values = [
          ...new Set(data.map((x) => x.category).filter(Boolean)),
        ];
        await insert(
          "faq_categories",
          values.map((value) => ({
            id: value,
            data: { title: value.replaceAll("-", " "), value },
          })),
        );
      }
      await insert("translations", [
        { id: `${lang}-${name}`, data: { lang, page: name, content: data } },
      ]);
    } catch (e) {
      errors.push({ page: name, lang, error: e.message });
    }
  }
}
try {
  const parts = await get("/api/public/parts?lang=en&limit=500");
  await insert(
    "parts",
    await Promise.all(
      (parts.parts || []).map(async (x) => ({
        id: String(x.id),
        data: await transform(x),
      })),
    ),
  );
} catch (e) {
  errors.push({ page: "parts", error: e.message });
}
await insert("pages", [
  {
    id: "privacy",
    data: {
      title: "Privacy Policy",
      body: "We use the contact details and vehicle requirements you submit to respond to your inquiry and arrange requested services. Contact our team to request access, correction or deletion of your information.",
    },
  },
  {
    id: "terms",
    data: {
      title: "Terms of Service",
      body: "Vehicle information is provided for reference. Availability, final pricing, inspection, payment and shipping terms are confirmed in the signed sales agreement.",
    },
  },
  {
    id: "cookies",
    data: {
      title: "Cookie Policy",
      body: "This website uses essential cookies for administrator authentication and stores your language preference locally.",
    },
  },
]);
fs.writeFileSync(mapFile, JSON.stringify(cache));
const report = {
  syncedAt: new Date().toISOString(),
  source: root,
  schema,
  bucket,
  sourceTotal: cars.pagination.total,
  vehicles: vehicleRows.length,
  media: Object.keys(cache).length,
  errors,
};
fs.mkdirSync("reports", { recursive: true });
fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));

if (errors.length) {
  console.error(
    "Import has failures; inspect",
    reportFile,
    "and run data:repair before registering media.",
  );
  process.exitCode = 1;
}

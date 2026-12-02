import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { importContext } from "./import-context.mjs";

// Explicit opt-in branding reset. Vehicle records and contact accounts are untouched.
const { db, schema, bucket } = importContext();
const assets = {};
for (const [name, type] of [
  ["roadora-logo.svg", "image/svg+xml"],
  ["roadora-icon.svg", "image/svg+xml"],
  ["roadora-favicon.png", "image/png"],
  ["roadora-social.png", "image/png"],
]) {
  const body = await fs.readFile(
    fileURLToPath(new URL(`../public/branding/${name}`, import.meta.url)),
  );
  const key = `branding/${name}`;
  const { error } = await db.storage
    .from(bucket)
    .upload(key, body, {
      contentType: type,
      upsert: true,
      cacheControl: "3600",
    });
  if (error) throw error;
  assets[name] = db.storage.from(bucket).getPublicUrl(key).data.publicUrl;
}
const copyright = `© ${new Date().getFullYear()} Roadora Auto. All rights reserved.`;
const values = {
  site: {
    siteName: "Roadora Auto",
    shortName: "ROADORA",
    logo: assets["roadora-logo.svg"],
    favicon: assets["roadora-favicon.png"],
    copyright,
  },
  naming: { productSingular: "Vehicle", productPlural: "Vehicles" },
  footer: {
    tagline: "Go further. Together.",
    description:
      "Roadora Auto · 路远汽车 — connecting quality vehicles from China with drivers around the world.",
    vehiclesHeading: "Explore Our Vehicles",
    contactHeading: "Connect with Roadora",
    copyright,
  },
  seo: {
    pageTitle: "Roadora Auto | Quality Vehicles from China",
    titleTemplate: "%s | Roadora Auto",
    description:
      "Explore new, used and special vehicles at Roadora Auto. Compare vehicles, discover specifications and contact our team for your next vehicle from China.",
    keywords:
      "Roadora Auto, 路远汽车, China vehicle export, used cars, new cars, special vehicles",
    ogImage: assets["roadora-social.png"],
  },
};
for (const [id, value] of Object.entries(values)) {
  const { data, error } = await db
    .from("settings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  const result = await db
    .from("settings")
    .upsert({ ...data, id, data: { ...data?.data, ...value } });
  if (result.error) throw result.error;
}
console.log(
  JSON.stringify({
    schema,
    bucket,
    siteName: values.site.siteName,
    settings: Object.keys(values),
    assets: Object.keys(assets),
  }),
);

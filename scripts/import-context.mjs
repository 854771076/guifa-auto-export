import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env.mjs";

export function importContext() {
  env();
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    console.log(
      "Usage: npm run data:init -- --schema=car_site_preview [--source=https://www.guifacar.com]",
    );
    console.log(
      "Imports missing source records and copies images into the selected environment's Storage bucket. Existing records are preserved.",
    );
    process.exit(0);
  }
  const schema =
    args.find((x) => x.startsWith("--schema="))?.slice(9) ||
    process.env.SUPABASE_SCHEMA;
  if (!["car_site", "car_site_preview"].includes(schema))
    throw Error(
      "Set SUPABASE_SCHEMA or --schema to car_site / car_site_preview",
    );
  for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"])
    if (!process.env[name]) throw Error(`Missing ${name}; see .env.example`);
  const root = new URL(
    args.find((x) => x.startsWith("--source="))?.slice(9) ||
      process.env.SOURCE_SITE_URL ||
      "https://www.guifacar.com",
  );
  if (!["http:", "https:"].includes(root.protocol))
    throw Error("Source URL must use HTTP(S)");
  const bucket = schema.replaceAll("_", "-") + "-media";
  const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname;
  const directory = path.join(
    ".local",
    "import",
    project,
    schema,
    root.hostname.replace(/[^a-z0-9.-]/gi, "_"),
  );
  fs.mkdirSync(directory, { recursive: true });
  fs.mkdirSync("reports", { recursive: true });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      db: { schema },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  return {
    schema,
    bucket,
    root: root.origin,
    directory,
    db,
    mapFile: path.join(directory, "media-map.json"),
    sourceFile: path.join(directory, "source-cars.json"),
    reportFile: `reports/source-sync-${schema}.json`,
  };
}

import fs from "node:fs";
import crypto from "node:crypto";
import { importContext } from "./import-context.mjs";
const { db, schema, bucket, root, mapFile } = importContext();
const map = JSON.parse(fs.readFileSync(mapFile, "utf8"));
const rows = Object.entries(map).map(([source, url], i) => ({
  id:
    "source-" +
    crypto.createHash("sha256").update(source).digest("hex").slice(0, 24),
  data: {
    title: source.split("/").at(-1),
    url,
    sourceUrl: root + source,
    bucket,
    storagePath: new URL(url).pathname.split(`/object/public/${bucket}/`)[1],
  },
  enabled: true,
  sort_order: i,
}));
if (rows.some((x) => !x.data.storagePath))
  throw Error("Media map contains URLs outside selected bucket");
for (let i = 0; i < rows.length; i += 100) {
  const { error } = await db
    .from("media")
    .upsert(rows.slice(i, i + 100), {
      onConflict: "id",
      ignoreDuplicates: true,
    });
  if (error) throw error;
}
console.log(schema, rows.length, "source media registered");

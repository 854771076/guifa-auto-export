import fs from "node:fs";
import crypto from "node:crypto";
import { env } from "./env.mjs";
env();
const schema =
  process.argv.find((x) => x.startsWith("--schema="))?.slice(9) ||
  process.env.SUPABASE_SCHEMA;
if (process.argv.includes("--help")) {
  console.log(
    "node scripts/configure-inquiry.mjs --schema=car_site_preview\nGenerates/reuses a local gateway token and writes its INSERT SQL under .local/. Never prints the token or applies SQL.",
  );
  process.exit(0);
}
if (!["car_site", "car_site_preview"].includes(schema))
  throw Error("Choose --schema=car_site or --schema=car_site_preview");
fs.mkdirSync(".local", { recursive: true });
const filename = ".local/inquiry-tokens.json";
const tokens = fs.existsSync(filename)
  ? JSON.parse(fs.readFileSync(filename, "utf8"))
  : {};
tokens[schema] ||= crypto.randomBytes(32).toString("hex");
if (!/^[a-f0-9]{64}$/.test(tokens[schema]))
  throw Error("Unexpected local token format");
fs.writeFileSync(filename, JSON.stringify(tokens, null, 2));
const hash = crypto.createHash("sha256").update(tokens[schema]).digest("hex");
const sql = `insert into ${schema}_private.inquiry_secret(hash) select '${hash}' where not exists(select 1 from ${schema}_private.inquiry_secret where hash='${hash}');\n`;
fs.writeFileSync(`.local/inquiry-token-${schema}.sql`, sql);
const current = fs.existsSync(".env.local")
  ? fs.readFileSync(".env.local", "utf8")
  : "";
if (new RegExp(`^SUPABASE_SCHEMA=${schema}\\r?$`, "m").test(current)) {
  fs.writeFileSync(
    ".env.local",
    current.replace(/^INQUIRY_RPC_TOKEN=.*\r?\n?/gm, "").trimEnd() +
      "\nINQUIRY_RPC_TOKEN=" +
      tokens[schema] +
      "\n",
  );
}
console.log(
  `Gateway SQL ready: .local/inquiry-token-${schema}.sql. Apply it once, then set INQUIRY_RPC_TOKEN in the matching deployment environment from the local token file.`,
);

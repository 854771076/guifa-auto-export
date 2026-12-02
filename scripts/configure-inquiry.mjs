import fs from "node:fs";
import crypto from "node:crypto";
const tokens = {};
for (const s of ["car_site", "car_site_preview"])
  tokens[s] = crypto.randomBytes(32).toString("hex");
fs.writeFileSync(".local/inquiry-tokens.json", JSON.stringify(tokens));
fs.writeFileSync(
  ".local/inquiry-token.sql",
  Object.entries(tokens)
    .map(
      ([s, t]) =>
        `insert into ${s}_private.inquiry_secret(hash) values('${crypto.createHash("sha256").update(t).digest("hex")}');`,
    )
    .join("\n"),
);
let env = fs
  .readFileSync(".env.local", "utf8")
  .replace(/^INQUIRY_RPC_TOKEN=.*\r?\n?/gm, "");
fs.writeFileSync(
  ".env.local",
  env + "\nINQUIRY_RPC_TOKEN=" + tokens.car_site + "\n",
);

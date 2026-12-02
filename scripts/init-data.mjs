import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { importContext } from "./import-context.mjs";
const { schema, bucket } = importContext();
console.log(`Initialize ${schema}; copy source images to ${bucket}`);
for (const name of ["sync-source.mjs", "register-media.mjs"]) {
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL(name, import.meta.url)), ...process.argv.slice(2)],
    { stdio: "inherit" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log(
  "Initial import complete. Restart/redeploy the app to refresh existing public caches. Administrator membership and OAuth are configured separately; see README.",
);

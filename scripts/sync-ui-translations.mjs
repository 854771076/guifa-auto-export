import fs from "node:fs";
const langs = ["en", "zh", "ru", "es", "ar", "fr"];
const all = {};
for (const lang of langs) {
  const r = await fetch(
    `https://www.guifacar.com/_i18n/7d24a542/${lang}/messages.json`,
  );
  if (!r.ok) throw Error("Unable to fetch " + lang);
  all[lang] = (await r.json())[lang] || {};
}
fs.writeFileSync("src/lib/messages.json", JSON.stringify(all));
await import('./build-ui-dictionaries.mjs');
console.log("Imported UI dictionaries:", Object.keys(all).join(", "));

import fs from "node:fs";
const messages = JSON.parse(fs.readFileSync("src/lib/messages.json", "utf8"));
function flatten(value, prefix = "") {
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, val]) =>
      typeof val === "string"
        ? [[prefix + key, val]]
        : val && typeof val === "object"
          ? Object.entries(flatten(val, prefix + key + "."))
          : [],
    ),
  );
}
const english = flatten(messages.en);
fs.mkdirSync("src/lib/locales", { recursive: true });
for (const lang of ["zh", "ru", "es", "ar", "fr"]) {
  const flat = flatten(messages[lang]);
  fs.writeFileSync(
    `src/lib/locales/${lang}.json`,
    JSON.stringify(
      Object.fromEntries(
        Object.entries(english)
          .filter(([key, text]) => flat[key] && flat[key] !== text)
          .map(([key, text]) => [text, flat[key]]),
      ),
    ),
  );
}

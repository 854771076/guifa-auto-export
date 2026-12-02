import "server-only";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { cache } from "react";
import { inquiryDb, schema } from "./server";
import type { RecordRow } from "./resources";
import { catalogParams } from "./catalog-params";

export const publicTag = `public:${schema}`;
const names = [
  "vehicles",
  "categories",
  "body_types",
  "brands",
  "fuels",
  "part_categories",
  "faq_categories",
  "contacts",
  "settings",
  "pages",
  "faq",
  "process",
  "news",
  "parts",
  "translations",
];
// No user cookies or service key: only RLS-published rows enter this cache.
export const publicRows = cache(
  unstable_cache(
    async (name: string, id = "") => {
      let q = inquiryDb()
        .from(name)
        .select("*")
        .eq("enabled", true)
        .order("sort_order");
      if (id) q = q.eq("id", id);
      const { data, error } = await q.limit(1000);
      if (error) throw new Error(`Unable to load ${name}`);
      return (data || []) as RecordRow[];
    },
    ["public-rows-v3", schema],
    { revalidate: 300, tags: [publicTag] },
  ),
);

export const vehicleSummaries = unstable_cache(
  async () => {
    const { data, error } = await inquiryDb()
      .from("vehicle_summaries")
      .select("*")
      .eq("data->>featured", "true")
      .order("sort_order")
      .limit(8);
    if (error) throw new Error("Unable to load vehicles");
    return data as RecordRow[];
  },
  ["vehicle-summaries", schema],
  { revalidate: 60, tags: [publicTag] },
);

export async function publicData(
  route = "/",
  search: Record<string, string> = {},
) {
  const data: Record<string, RecordRow[]> = Object.fromEntries(
    names.map((name) => [name, []]),
  );
  const page = route.split("/")[1] || "home";
  const id = route.split("/")[2];
  const required = ["categories", "contacts", "settings"];
  if (["home", "cars"].includes(page))
    required.push("body_types", "brands", "fuels");
  if (["home", "about", "privacy", "terms", "cookies"].includes(page))
    required.push("pages");
  if (page === "about") required.push("news");
  if (page === "faq") required.push("faq", "faq_categories");
  if (page === "process") required.push("process");
  if (page === "parts") required.push("parts", "part_categories");
  await Promise.all(
    required.map(async (name) => {
      const rows = await publicRows(name);
      data[name] =
        name === "pages"
          ? rows.filter((x) => x.id === page)
          : name === "translations"
            ? rows.filter((x) => x.id.endsWith(`-${page}`))
            : rows;
    }),
  );
  let initialCatalog: { items: RecordRow[]; total: number } | null = null;
  if (page === "inquiry" && search.carId)
    data.vehicles = await publicRows("vehicles", search.carId.slice(0, 100));
  if (page === "home") data.vehicles = await vehicleSummaries();
  if (page === "cars") {
    if (
      id &&
      !data.categories.some((x) => x.id === id || x.data.aliases?.includes(id))
    )
      data.vehicles = await publicRows("vehicles", id);
    else {
      initialCatalog = await catalogData(
        catalogParams(
          new URLSearchParams({
            ...search,
            category: id || "",
            offset: "0",
            limit: "20",
          }),
        ),
      );
      data.vehicles = initialCatalog!.items;
    }
  }
  return { records: data, initialCatalog };
}

export const catalogData = unstable_cache(
  async (params: Record<string, string | number>) => {
    const { data, error } = await inquiryDb().rpc("catalog", params);
    if (error) throw new Error("Unable to load inventory");
    return data;
  },
  ["catalog-v3", schema],
  { revalidate: 60, tags: [publicTag] },
);

export function invalidatePublicData() {
  revalidateTag(publicTag, { expire: 0 });
  revalidatePath("/(public)", "layout");
  revalidatePath("/", "layout");
}

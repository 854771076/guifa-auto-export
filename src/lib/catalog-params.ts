export function catalogParams(p: URLSearchParams) {
  const number = (name: string, fallback: number, min: number, max: number) => {
    const value = Number(p.get(name));
    return Number.isFinite(value) && p.has(name)
      ? Math.max(min, Math.min(max, Math.floor(value)))
      : fallback;
  };
  return {
    p_search: (p.get("q") || "").slice(0, 100),
    p_category: (p.get("category") || "").slice(0, 100),
    p_brand: (p.get("brand") || "").slice(0, 100),
    p_body: (p.get("body") || "").slice(0, 100),
    p_fuel: (p.get("fuel") || "").slice(0, 100),
    p_sort: ["newest", "price-low", "price-high", "mileage"].includes(
      p.get("sort") || "",
    )
      ? p.get("sort")!
      : "newest",
    p_offset: number("offset", 0, 0, 1000000),
    p_limit: number("limit", 20, 1, 100),
  };
}

import type { RecordRow } from "./resources";

export type InquiryVehicle = {
  id: string;
  title: string;
  image: string;
  year?: string;
};
export const inquiryStatuses: Record<string, string> = {
  new: "新询盘",
  contacted: "已联系",
  quoted: "已报价",
  won: "已成交",
  closed: "已关闭",
};
export function inquiryVehicle(row?: RecordRow | null): InquiryVehicle | null {
  if (!row) return null;
  return {
    id: row.id,
    title: [row.data.brand, row.data.model, row.data.year]
      .filter(Boolean)
      .join(" "),
    image: row.data.images?.[0]?.url || "",
    year: String(row.data.year || ""),
  };
}

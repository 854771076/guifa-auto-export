export const resources = [
  "vehicles",
  "categories",
  "body_types",
  "brands",
  "fuels",
  "transmissions",
  "drive_types",
  "part_categories",
  "faq_categories",
  "contacts",
  "settings",
  "parts",
  "inquiries",
  "faq",
  "process",
  "news",
  "pages",
  "media",
  "translations",
] as const;
export type Resource = (typeof resources)[number];
export const labels: Record<string, string> = {
  vehicles: "车辆管理",
  categories: "车辆分类",
  body_types: "车身类型",
  brands: "品牌字典",
  fuels: "燃料类型",
  transmissions: "变速箱字典",
  drive_types: "驱动方式",
  part_categories: "配件分类",
  faq_categories: "问题分类",
  contacts: "联系方式",
  settings: "网站配置",
  parts: "配件管理",
  inquiries: "客户询盘",
  faq: "常见问题",
  process: "购车流程",
  news: "公司新闻",
  pages: "页面内容",
  media: "媒体库",
  translations: "多语言",
};
export type RecordRow = {
  id: string;
  data: Record<string, any>;
  enabled: boolean;
  sort_order: number;
  category_id?: string;
  created_at?: string;
  updated_at?: string;
  is_public?: boolean;
  privatePrice?: number;
  vehicle_id?: string | null;
};

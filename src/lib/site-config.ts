import type { RecordRow } from "./resources";

export const navigationItems = [
  { key: "home", label: "首页" },
  { key: "cars", label: "车辆栏目" },
  { key: "parts", label: "配件栏目" },
  { key: "about", label: "关于我们" },
  { key: "process", label: "购车流程" },
  { key: "inquiry", label: "询盘栏目" },
  { key: "faq", label: "常见问题" },
];
export const configDefaults: Record<string, Record<string, any>> = {
  site: {
    siteName: "Roadora Auto",
    shortName: "ROADORA",
    logo: "",
    favicon: "",
    copyright: "© 2026 Roadora Auto",
  },
  naming: {
    home: "",
    cars: "",
    parts: "",
    about: "",
    process: "",
    inquiry: "",
    faq: "",
    productSingular: "Vehicle",
    productPlural: "Vehicles",
  },
  footer: {
    tagline: "Quality vehicles. Trusted partnerships.",
    description: "From China to the world.",
    vehiclesHeading: "Featured Used Vehicles",
    contactHeading: "Contact Us",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookie Policy", href: "/cookies" },
    ],
  },
  seo: {
    pageTitle: "Roadora Auto",
    titleTemplate: "%s | Roadora Auto",
    description: "Quality new, used and special vehicles from China.",
    keywords: "",
    ogImage: "",
    twitterSite: "",
    googleVerification: "",
    noIndex: false,
  },
};
export function configData(rows: RecordRow[], id: string) {
  return { ...configDefaults[id], ...rows.find((row) => row.id === id)?.data };
}

export function configurationError(
  id: string,
  data: Record<string, any>,
): string | null {
  const defaults = configDefaults[id];
  if (!defaults) return null;
  for (const [key, value] of Object.entries(defaults)) {
    if (!(key in data)) continue;
    if (Array.isArray(value)) {
      if (
        !Array.isArray(data[key]) ||
        data[key].length > 30 ||
        data[key].some(
          (link: any) =>
            !link ||
            typeof link.label !== "string" ||
            typeof link.href !== "string" ||
            !/^(\/(?!\/)|https?:\/\/)/i.test(link.href),
        )
      )
        return "页脚链接需填写名称和站内路径或 HTTP(S) 网址";
    } else if (typeof data[key] !== typeof value)
      return `配置字段 ${key} 的类型不正确`;
  }
  for (const key of ["logo", "favicon", "ogImage"]) {
    if (
      data[key] &&
      !/^(https?:\/\/|\/api\/admin\/asset\?path=)/i.test(data[key])
    )
      return "图片请上传到 Storage 或使用完整 HTTP(S) 地址";
  }
  return null;
}

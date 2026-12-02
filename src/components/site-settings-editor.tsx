"use client";
import { navigationItems } from "@/lib/site-config";
const fields: Record<string, [string, string][]> = {
  site: [
    ["siteName", "网站名称"],
    ["shortName", "Logo 文字"],
    ["logo", "Logo 图片"],
    ["favicon", "浏览器图标 / Apple 图标"],
    ["copyright", "页脚版权文字"],
  ],
  naming: [
    ...navigationItems.map(
      ({ key, label }) => [key, label] as [string, string],
    ),
    ["productSingular", "产品名称（单数）"],
    ["productPlural", "产品名称（复数）"],
  ],
  footer: [
    ["tagline", "品牌标语"],
    ["description", "补充说明"],
    ["vehiclesHeading", "车辆链接栏目标题"],
    ["contactHeading", "联系方式栏目标题"],
  ],
  seo: [
    ["pageTitle", "首页标题"],
    ["titleTemplate", "页面标题模板（使用 %s 代表页面标题）"],
    ["description", "搜索摘要"],
    ["keywords", "关键词"],
    ["ogImage", "社交分享图片"],
    ["twitterSite", "X / Twitter 账号（@ 开头）"],
    ["googleVerification", "Google Search Console 验证码"],
  ],
};
const titles: Record<string, string> = {
  site: "品牌与标识",
  naming: "导航与产品名称",
  footer: "页脚内容与链接",
  seo: "SEO 与网站元数据",
};
export default function SiteSettingsEditor({
  id,
  data,
  set,
  upload,
  uploading,
}: {
  id: string;
  data: Record<string, any>;
  set: (key: string, value: any) => void;
  upload: (files: FileList | null, key: string) => void;
  uploading: boolean;
}) {
  return (
    <section className="editor-section">
      <h3>{titles[id]}</h3>
      <p className="editor-help">
        保存并发布后同步前台。栏目名称留空时沿用各语言默认翻译；具体车型名称在车辆管理中编辑。
      </p>
      <fieldset className="settings-group">
        <legend>{titles[id]}</legend>
        {(fields[id] || []).map(([key, label]) => (
          <label key={key}>
            {label}
            {key === "description" ? (
              <textarea
                rows={4}
                value={data[key] || ""}
                onChange={(e) => set(key, e.target.value)}
              />
            ) : (
              <input
                value={data[key] || ""}
                onChange={(e) => set(key, e.target.value)}
              />
            )}
            {["logo", "favicon", "ogImage"].includes(key) && (
              <>
                {data[key] && (
                  <img
                    className="settings-image-preview"
                    src={data[key]}
                    alt={label + "预览"}
                  />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  aria-label={"上传" + label}
                  onChange={(e) => upload(e.target.files, key)}
                />
                <small>上传后转存本站 Storage；清空图片地址可移除。</small>
              </>
            )}
          </label>
        ))}
        {id === "seo" && (
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={Boolean(data.noIndex)}
              onChange={(e) => set("noIndex", e.target.checked)}
            />
            禁止搜索引擎收录（Preview 环境始终禁止收录）
          </label>
        )}
      </fieldset>
      {id === "footer" && (
        <fieldset className="settings-group">
          <legend>页脚链接</legend>
          {(data.links || []).map((link: any, i: number) => (
            <div className="settings-link" key={i}>
              <label>
                链接名称
                <input
                  value={link.label}
                  onChange={(e) =>
                    set(
                      "links",
                      data.links.map((x: any, n: number) =>
                        n === i ? { ...x, label: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <label>
                站内路径或网址
                <input
                  value={link.href}
                  onChange={(e) =>
                    set(
                      "links",
                      data.links.map((x: any, n: number) =>
                        n === i ? { ...x, href: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  set(
                    "links",
                    data.links.filter((_: any, n: number) => n !== i),
                  )
                }
              >
                删除
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              set("links", [...(data.links || []), { label: "", href: "/" }])
            }
          >
            新增链接
          </button>
        </fieldset>
      )}
    </section>
  );
}

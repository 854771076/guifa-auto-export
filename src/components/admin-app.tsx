"use client";
import SiteSettingsEditor from "./site-settings-editor";
import { useAdminBrand } from "./admin-brand";
import { configDefaults } from "@/lib/site-config";
import { SocialIcon } from "@/components/social-icons";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Refine,
  useList,
  useCreate,
  useUpdate,
  useDelete,
  type DataProvider,
  type AuthProvider,
} from "@refinedev/core";
import routerProvider from "@refinedev/nextjs-router";
import { browserDb } from "@/lib/supabase";
import { useModalFocus } from "@/lib/use-modal-focus";
import { resources, labels, type RecordRow } from "@/lib/resources";
import {
  LayoutDashboard,
  Car,
  Tags,
  Shapes,
  BookOpen,
  Package,
  Inbox,
  FileText,
  Image as ImageIcon,
  Settings,
  Users,
  Globe,
  Plus,
  Search,
  ExternalLink,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Pencil,
  Trash2,
  Download,
  RefreshCw,
  ArrowRight,
  MessageCircle,
  Phone,
  Upload,
  Check,
  Copy,
  ChevronLeft,
} from "lucide-react";
const icons: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard size={17} />,
  vehicles: <Car size={17} />,
  categories: <Tags size={17} />,
  body_types: <Shapes size={17} />,
  brands: <BookOpen size={17} />,
  fuels: <Shapes size={17} />,
  parts: <Package size={17} />,
  inquiries: <Inbox size={17} />,
  contacts: <Users size={17} />,
  settings: <Settings size={17} />,
  media: <ImageIcon size={17} />,
  translations: <Globe size={17} />,
};
async function request(
  resource: string,
  method = "GET",
  id?: string,
  body?: unknown,
  extra?: Record<string, string>,
) {
  const r = await fetch(
    `/api/admin/${resource}?${new URLSearchParams({ ...(id ? { id } : {}), ...extra })}`,
    {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "操作失败");
  return j;
}
const provider: DataProvider = {
  getApiUrl: () => "/api/admin",
  getList: async ({ resource, pagination, filters }) => {
    const query = Object.fromEntries(
      (filters || []).flatMap((f) =>
        "field" in f ? [[f.field, String(f.value || "")]] : [],
      ),
    );
    return request(resource, "GET", undefined, undefined, {
      ...query,
      offset: String(
        ((pagination?.currentPage || 1) - 1) * (pagination?.pageSize || 20),
      ),
      limit: String(pagination?.pageSize || 20),
    });
  },
  getOne: async ({ resource, id }) => ({
    data: (await request(resource, "GET", String(id))).data[0],
  }),
  create: async ({ resource, variables }) => ({
    data: (await request(resource, "POST", undefined, variables)).data[0],
  }),
  update: async ({ resource, id, variables }) => ({
    data: (await request(resource, "PATCH", String(id), variables)).data[0],
  }),
  deleteOne: async ({ resource, id }) => ({
    data: (await request(resource, "DELETE", String(id))).data[0],
  }),
};
const authProvider: AuthProvider = {
  login: async () => {
    const { error } = await browserDb().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + "/auth/callback",
        queryParams: { prompt: "select_account" },
      },
    });
    return error ? { success: false, error } : { success: true };
  },
  logout: async () => {
    await browserDb().auth.signOut();
    return { success: true, redirectTo: "/admin/login" };
  },
  check: async () => {
    const r = await fetch("/api/admin/session");
    return r.ok
      ? { authenticated: true }
      : { authenticated: false, redirectTo: "/admin/login" };
  },
  onError: async (error) => ({ error }),
  getIdentity: async () => {
    const {
      data: { user },
    } = await browserDb().auth.getUser();
    return user ? { id: user.id, name: user.email } : null;
  },
};
export default function AdminApp({ resource }: { resource: string }) {
  return (
    <Refine
      dataProvider={provider}
      authProvider={authProvider}
      routerProvider={routerProvider}
      resources={resources.map((name) => ({
        name,
        list: "/admin/" + name,
        meta: { label: labels[name], canDelete: true },
      }))}
      options={{ syncWithLocation: false }}
    >
      <Workspace resource={resource} />
    </Refine>
  );
}
function Workspace({ resource }: { resource: string }) {
  const site = useAdminBrand();
  const [nav, setNav] = useState(false);
  const [email, setEmail] = useState("管理员");
  const [toast, setToast] = useState("");
  const [editor, setEditor] = useState<RecordRow | {} | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  useModalFocus(Boolean(deleting), ".confirm-box");
  const [moveTarget, setMoveTarget] = useState("");
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 250);
    return () => clearTimeout(timer);
  }, [keyword]);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [inquiry, setInquiry] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [inquiryStatus, setInquiryStatus] = useState("new");
  const valid = resources.includes(resource as never);
  const title =
    resource === "dashboard" ? "工作台" : labels[resource] || "页面不存在";
  const query = useList<RecordRow>({
    resource: valid ? resource : "vehicles",
    pagination: { mode: "server", currentPage: page, pageSize: 20 },
    filters: [
      { field: "q", operator: "eq", value: debouncedKeyword },
      { field: "status", operator: "eq", value: status },
    ],
    queryOptions: { enabled: valid },
  });
  const rows = (query.result?.data || []) as RecordRow[];
  const categoriesQuery = useList<RecordRow>({
    resource: "categories",
    pagination: { mode: "server", pageSize: 100 },
  });
  const create = useCreate();
  const update = useUpdate();
  const remove = useDelete();
  const busy =
    create.mutation.isPending ||
    update.mutation.isPending ||
    remove.mutation.isPending;
  const [stats, setStats] = useState<any>({
    counts: {},
    days: [],
    inquiries: [],
  });
  useEffect(() => {
    browserDb()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email || "管理员"));
    if (resource === "dashboard" || resource === "vehicles")
      fetch("/api/admin/stats")
        .then((r) => {
          if (!r.ok) throw Error("统计加载失败");
          return r.json();
        })
        .then(setStats)
        .catch((e) => setToast(e.message));
  }, [resource]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  const filtered = rows;
  const total = query.result?.total || 0;
  const pageRows = rows;
  useEffect(() => {
    setPage(1);
    setKeyword("");
    setStatus("all");
  }, [resource]);
  useEffect(() => {
    if (page > 1 && !rows.length && total <= (page - 1) * 20)
      setPage(Math.max(1, Math.ceil(total / 20)));
  }, [rows.length, total, page]);
  async function editRow(row: RecordRow) {
    try {
      const full = await request(resource, "GET", row.id);
      setEditor(full.data[0]);
    } catch (e) {
      setToast(String(e));
    }
  }
  const selected = rows.find((x) => x.id === inquiry) || rows[0];
  useEffect(() => {
    if (selected) {
      setNote(selected.data.notes || "");
      setInquiryStatus(selected.data.status || "new");
    }
  }, [selected?.id, selected?.updated_at]);
  function notify(m: string) {
    setToast(m);
  }
  function save(row: any) {
    const onSuccess = () => {
      setEditor(null);
      notify("保存成功，前台数据已更新");
      query.query.refetch();
      categoriesQuery.query.refetch();
    };
    const onError = (e: any) => notify("错误：" + e.message);
    if (row.originalId || (row.id && rows.some((x) => x.id === row.id)))
      update.mutate(
        { resource, id: row.originalId || row.id, values: row },
        { onSuccess, onError },
      );
    else create.mutate({ resource, values: row }, { onSuccess, onError });
  }
  function exportRows() {
    const data = filtered.map((x) => ({
      id: x.id,
      ...x.data,
      enabled: x.enabled,
    }));
    const blob = new Blob(["\uFEFF" + JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      resource + "-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    URL.revokeObjectURL(url);
  }
  const menuItems = [
    ["概览", ["dashboard"]],
    [
      "车辆与库存",
      [
        "vehicles",
        "categories",
        "body_types",
        "brands",
        "fuels",
        "transmissions",
        "drive_types",
        "parts",
        "part_categories",
      ],
    ],
    [
      "客户与内容",
      [
        "inquiries",
        "pages",
        "news",
        "faq",
        "faq_categories",
        "process",
        "media",
      ],
    ],
    ["网站设置", ["contacts", "settings", "translations"]],
  ] as const;
  return (
    <div className="admin-shell">
      <aside className={"admin-sidebar" + (nav ? " open" : "")}>
        <Link href="/admin" className="admin-brand">
          {site.logo ? (
            <img
              src={site.logo}
              alt={site.siteName}
              style={{ maxWidth: 48, maxHeight: 32, objectFit: "contain" }}
            />
          ) : (
            <Car size={28} />
          )}
          <span>
            {site.shortName || site.siteName}
            <small>OPERATIONS CONSOLE</small>
          </span>
        </Link>
        {menuItems.map(([caption, items]) => (
          <div key={caption}>
            <div className="sidebar-caption">{caption}</div>
            {items.map((n) => (
              <Link
                onClick={() => setNav(false)}
                className={resource === n ? "selected" : ""}
                key={n}
                href={n === "dashboard" ? "/admin" : "/admin/" + n}
              >
                {icons[n] || <FileText size={17} />}
                <span>{n === "dashboard" ? "工作台" : labels[n]}</span>
              </Link>
            ))}
          </div>
        ))}
      </aside>
      {nav && <div className="sidebar-overlay" onClick={() => setNav(false)} />}
      <header className="admin-topbar">
        <button
          className="icon-button admin-mobile-toggle"
          aria-label="打开导航"
          onClick={() => setNav(!nav)}
        >
          <Menu size={20} />
        </button>
        <span>
          运营管理{" "}
          <ChevronRight
            size={12}
            style={{ verticalAlign: "middle", margin: "0 8px" }}
          />{" "}
          {title}
        </span>
        <div className="topbar-right">
          <Link
            target="_blank"
            href="/"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <ExternalLink size={14} />
            查看网站
          </Link>
          <span>{email}</span>
          <div className="avatar">G</div>
          <button
            className="text-button"
            onClick={async () => {
              await browserDb().auth.signOut();
              location.href = "/admin/login";
            }}
          >
            <LogOut size={15} />
            退出
          </button>
        </div>
      </header>
      <main className="admin-main">
        <div className="admin-page-title">
          <div>
            <h1>{title}</h1>
            <p>
              {resource === "dashboard"
                ? "掌握库存与询盘动态，安排今天的工作。"
                : resource === "contacts"
                  ? "统一管理社交媒体、联系方式与前台展示位置。"
                  : resource === "inquiries"
                    ? "跟进客户需求，让每一次沟通都有记录。"
                    : "管理" + title + "，所有更新会同步至网站。"}
            </p>
          </div>
          <div className="admin-heading-actions">
            {valid && (
              <>
                <button className="secondary-action" onClick={exportRows}>
                  <Download
                    size={14}
                    style={{ verticalAlign: "middle", marginRight: 7 }}
                  />
                  导出本页
                </button>
                <button className="button" onClick={() => setEditor({})}>
                  <Plus size={16} />
                  新增
                  {resource === "vehicles"
                    ? "车辆"
                    : resource === "contacts"
                      ? "联系方式"
                      : ""}
                </button>
              </>
            )}
            {resource === "dashboard" && (
              <Link className="button" href="/admin/vehicles">
                <Plus size={16} />
                管理车辆
              </Link>
            )}
          </div>
        </div>
        {resource === "dashboard" ? (
          <Dashboard data={stats} />
        ) : !valid ? (
          <div className="admin-empty">页面不存在</div>
        ) : (
          <>
            {resource === "vehicles" && (
              <div className="admin-stats">
                {[
                  ["全部车辆", stats.counts?.vehicles ?? total],
                  ["已发布", stats.counts?.published ?? 0],
                  ["未发布", stats.counts?.draft ?? 0],
                  ["推荐车辆", stats.counts?.featured ?? 0],
                ].map(([k, v]) => (
                  <div className="admin-stat" key={k}>
                    <div>
                      {k}
                      <Car size={16} />
                    </div>
                    <strong>{v}</strong>
                    <small>实时库存数据</small>
                  </div>
                ))}
              </div>
            )}
            <section className="admin-panel">
              <div className="admin-toolbar">
                <label className="search-field">
                  <Search size={16} />
                  <input
                    aria-label="搜索记录"
                    placeholder={
                      resource === "vehicles"
                        ? "搜索品牌、车型或车辆编号…"
                        : "搜索名称、内容或编号…"
                    }
                    value={keyword}
                    onChange={(e) => {
                      setKeyword(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <select
                  aria-label="发布状态"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">全部状态</option>
                  <option value="enabled">已启用 / 已发布</option>
                  <option value="disabled">未启用 / 草稿</option>
                </select>
                <button
                  className="icon-button"
                  aria-label="刷新数据"
                  onClick={() => query.query.refetch()}
                >
                  <RefreshCw size={15} />
                </button>
                <span>共 {total} 条记录</span>
              </div>
              {query.query.isLoading ? (
                <div className="admin-empty" role="status">
                  正在加载数据…
                </div>
              ) : query.query.error ? (
                <div className="admin-empty error" role="alert">
                  加载失败：{String(query.query.error.message)}
                  <button onClick={() => query.query.refetch()}>重试</button>
                </div>
              ) : !filtered.length ? (
                <div className="admin-empty">
                  <Package size={35} />
                  <h3>{keyword ? "没有匹配结果" : "还没有记录"}</h3>
                  <p>
                    {keyword
                      ? "试试其他关键字。"
                      : "点击右上角新增，开始维护内容。"}
                  </p>
                </div>
              ) : resource === "inquiries" ? (
                <div className="inquiry-board">
                  <div className="inquiry-list">
                    {filtered.map((x) => (
                      <button
                        className={selected?.id === x.id ? "selected" : ""}
                        key={x.id}
                        onClick={() => setInquiry(x.id)}
                      >
                        <strong>{x.data.name || x.data.email}</strong>
                        <small>{x.data.vehicle || "通用询盘"}</small>
                        <small>
                          {String(x.data.message || "").slice(0, 75)}
                        </small>
                        <small>
                          {x.created_at?.slice(0, 16).replace("T", " ")} ·{" "}
                          {inquiryLabels[x.data.status] || "新询盘"}
                        </small>
                      </button>
                    ))}
                  </div>
                  {selected && (
                    <div className="inquiry-detail">
                      <span className="eyebrow">CUSTOMER INQUIRY</span>
                      <h2>{selected.data.name || "未填写姓名"}</h2>
                      <a
                        className="social"
                        href={"mailto:" + selected.data.email}
                      >
                        {selected.data.email}
                      </a>
                      <p>
                        {selected.data.phone} {selected.data.country}{" "}
                        {selected.data.company}
                      </p>
                      <p>
                        <strong>{selected.data.vehicle}</strong>
                      </p>
                      <pre>{selected.data.message}</pre>
                      <div className="form-grid">
                        <label>
                          跟进状态
                          <select
                            value={inquiryStatus}
                            onChange={(e) => setInquiryStatus(e.target.value)}
                          >
                            {Object.entries(inquiryLabels).map(([k, v]) => (
                              <option value={k} key={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          客户预算
                          <input
                            readOnly
                            value={selected.data.budget || "未填写"}
                          />
                        </label>
                      </div>
                      <label>
                        内部跟进记录
                        <textarea
                          rows={5}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="记录沟通结果、下一步安排…"
                        />
                      </label>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <button
                          className="text-button"
                          onClick={() => setDeleting(selected)}
                        >
                          <Trash2 size={15} />
                          删除询盘
                        </button>
                        <button
                          className="button"
                          disabled={busy}
                          onClick={() =>
                            update.mutate(
                              {
                                resource,
                                id: selected.id,
                                values: {
                                  ...selected,
                                  data: {
                                    ...selected.data,
                                    status: inquiryStatus,
                                    notes: note,
                                  },
                                },
                              },
                              {
                                onSuccess: () => {
                                  notify("跟进记录已保存");
                                  query.query.refetch();
                                },
                                onError: (e) => notify("错误：" + e.message),
                              },
                            )
                          }
                        >
                          保存跟进
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : resource === "contacts" ? (
                <div style={{ padding: 20 }} className="contact-cards">
                  {pageRows.map((x) => (
                    <ContactCard
                      key={x.id}
                      row={x}
                      onEdit={() => editRow(x)}
                      onDelete={() => setDeleting(x)}
                    />
                  ))}
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>
                          {resource === "vehicles" ? "车辆信息" : "名称 / 内容"}
                        </th>
                        {resource === "vehicles" ? (
                          <>
                            <th>车辆类型</th>
                            <th>里程 / 燃料</th>
                            <th>展示价格</th>
                          </>
                        ) : (
                          <>
                            <th>编号 / 类型</th>
                            <th>排序</th>
                          </>
                        )}
                        <th>状态</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((x) => (
                        <tr key={x.id}>
                          <td>
                            <div className="row-title">
                              {resource === "vehicles" &&
                              x.data.images?.[0]?.url ? (
                                <img src={x.data.images[0].url} alt="" />
                              ) : resource === "media" && x.data.url ? (
                                <img src={x.data.url} alt="" />
                              ) : null}
                              <div>
                                <strong>{rowTitle(x, resource)}</strong>
                                <small>
                                  {resource === "vehicles"
                                    ? `${x.data.year || "—"} · ${x.data.location || "China"} · #${x.id}`
                                    : String(
                                        x.data.description ||
                                          x.data.answer ||
                                          x.data.body ||
                                          x.data.value ||
                                          "",
                                      ).slice(0, 60)}
                                </small>
                              </div>
                            </div>
                          </td>
                          {resource === "vehicles" ? (
                            <>
                              <td>
                                {categoriesQuery.result?.data.find(
                                  (c) => c.id === x.category_id,
                                )?.data.title || x.category_id}
                              </td>
                              <td>
                                {x.data.mileage || "—"}
                                <br />
                                <small className="muted">{x.data.fuel}</small>
                              </td>
                              <td>
                                <strong>{x.data.priceDisplay || "询价"}</strong>
                              </td>
                            </>
                          ) : (
                            <>
                              <td>
                                <small>
                                  {x.id.length > 30
                                    ? x.id.slice(0, 12) + "…"
                                    : x.id}
                                </small>
                                <br />
                                <small className="muted">
                                  {x.data.kind ||
                                    x.data.category ||
                                    x.data.lang ||
                                    ""}
                                </small>
                              </td>
                              <td>{x.sort_order}</td>
                            </>
                          )}
                          <td>
                            <span
                              className={
                                "status-badge" + (!x.enabled ? " off" : "")
                              }
                            >
                              {x.enabled ? "● 已发布" : "○ 草稿 / 停用"}
                            </span>
                          </td>
                          <td>
                            <div className="row-actions">
                              <button
                                aria-label={"编辑 " + rowTitle(x, resource)}
                                onClick={() => editRow(x)}
                              >
                                <Pencil size={15} />
                              </button>
                              {resource === "vehicles" && x.enabled && (
                                <Link
                                  aria-label="查看车辆"
                                  href={"/cars/" + x.id}
                                  target="_blank"
                                >
                                  <ExternalLink size={15} />
                                </Link>
                              )}
                              <button
                                aria-label={"删除 " + rowTitle(x, resource)}
                                onClick={() => setDeleting(x)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {total > 0 && (
                <div className="table-footer">
                  <span>
                    显示 {(page - 1) * 20 + 1}–{Math.min(page * 20, total)}，共{" "}
                    {total} 条
                  </span>
                  <div>
                    <button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      aria-label="上一页"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <span style={{ margin: "0 12px" }}>{page}</span>
                    <button
                      disabled={page * 20 >= total}
                      onClick={() => setPage(page + 1)}
                      aria-label="下一页"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      {editor && (
        <Editor
          resource={resource}
          row={editor as RecordRow}
          categories={categoriesQuery.result?.data || []}
          busy={busy}
          onClose={() => setEditor(null)}
          onSave={save}
          notify={notify}
        />
      )}{" "}
      {deleting && (
        <div className="modal-backdrop">
          <section
            className="confirm-box"
            role="alertdialog"
            aria-modal="true"
            aria-label="确认删除"
          >
            <h2>确认删除这条记录？</h2>
            <p>
              将删除“{rowTitle(deleting, resource)}
              ”。车辆分类如仍被车辆引用，需要先转移车辆。已收到的询盘保留原车辆快照。
            </p>
            {resource === "categories" && (
              <label>
                可选：将该分类下车辆转移到
                <select
                  value={moveTarget}
                  onChange={(e) => setMoveTarget(e.target.value)}
                >
                  <option value="">直接删除（仍有车辆时会阻止）</option>
                  {(categoriesQuery.result?.data || [])
                    .filter((x) => x.id !== deleting.id)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.data.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <div>
              <button onClick={() => setDeleting(null)}>取消</button>
              <button
                className="danger"
                disabled={busy}
                onClick={() =>
                  resource === "categories" && moveTarget
                    ? request("categories", "DELETE", deleting.id, undefined, {
                        moveTo: moveTarget,
                      })
                        .then(() => {
                          setDeleting(null);
                          setMoveTarget("");
                          query.query.refetch();
                          categoriesQuery.query.refetch();
                          notify("车辆已转移，原分类已删除");
                        })
                        .catch((e) => notify("错误：" + e.message))
                    : remove.mutate(
                        { resource, id: deleting.id },
                        {
                          onSuccess: () => {
                            setDeleting(null);
                            notify("已删除");
                            query.query.refetch();
                          },
                          onError: (e) => {
                            setDeleting(null);
                            notify("错误：" + e.message);
                          },
                        },
                      )
                }
              >
                {busy ? "删除中…" : "确认删除"}
              </button>
            </div>
          </section>
        </div>
      )}
      {toast && (
        <div
          role="status"
          className={"toast" + (toast.startsWith("错误") ? " error" : "")}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
const inquiryLabels: Record<string, string> = {
  new: "新询盘",
  contacted: "已联系",
  quoted: "已报价",
  won: "已成交",
  closed: "已关闭",
};
function rowTitle(x: RecordRow, resource: string) {
  const d = x.data;
  if (resource === "settings")
    return (
      (
        {
          site: "品牌与标识",
          naming: "导航与产品名称",
          footer: "页脚内容与链接",
          seo: "SEO 与网站元数据",
          contact: "联系地址与营业时间",
        } as Record<string, string>
      )[x.id] ||
      d.title ||
      x.id
    );
  return resource === "vehicles"
    ? `${d.brand || ""} ${d.model || ""}`
    : d.title ||
        d.name ||
        d.question ||
        d.siteName ||
        d.pageTitle ||
        d.email ||
        (d.lang && `${d.lang} · ${d.page}`) ||
        x.id;
}
function ContactCard({
  row,
  onEdit,
  onDelete,
}: {
  row: RecordRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const d = row.data;
  return (
    <article className="contact-card">
      <header>
        <div className="contact-icon" data-channel={d.kind}>
          <SocialIcon kind={d.kind} size={20} />
        </div>
        <div>
          <h3>{d.title || d.kind}</h3>
          <small>{d.kind}</small>
        </div>
      </header>
      <div className="contact-value">{d.value || d.kind}</div>
      <p className="contact-url">{d.url || "通过号码 / 二维码联系"}</p>
      <small>
        展示位置：
        {(d.positions || [])
          .map(
            (x: string) =>
              ({
                footer: "页脚",
                floating: "浮动入口",
                inquiry: "询盘页",
                header: "页头",
              })[x] || x,
          )
          .join(" · ") || "全部"}
      </small>
      <footer>
        <span className={"status-badge" + (!row.enabled ? " off" : "")}>
          {row.enabled ? "● 已启用" : "○ 停用"}
        </span>
        <div className="row-actions">
          <button aria-label="编辑联系方式" onClick={onEdit}>
            <Pencil size={15} />
          </button>
          <button aria-label="删除联系方式" onClick={onDelete}>
            <Trash2 size={15} />
          </button>
        </div>
      </footer>
    </article>
  );
}
function Dashboard({ data }: { data: any }) {
  const inquiries: RecordRow[] = data.inquiries || [];
  const counts = data.counts || {};
  const days: { label: string; n: number }[] = data.days || [];
  const max = Math.max(1, ...days.map((x) => x.n));
  return (
    <>
      <div className="admin-stats">
        {[
          ["在售车辆", counts.published || 0, <Car key="c" size={17} />],
          ["待跟进询盘", counts.newInquiries || 0, <Inbox key="i" size={17} />],
          ["车辆分类", counts.categories || 0, <Tags key="t" size={17} />],
          ["联系渠道", counts.contacts || 0, <Users key="u" size={17} />],
        ].map(([k, v, icon]) => (
          <div className="admin-stat" key={String(k)}>
            <div>
              {k}
              {icon}
            </div>
            <strong>{v}</strong>
            <small>数据库实时统计</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>最近 7 天询盘</h2>
              <p>按收到日期统计客户需求</p>
            </div>
            <span className="status-badge">实时</span>
          </div>
          <div className="dashboard-chart" style={{ marginBottom: 22 }}>
            {days.map((d) => (
              <div
                key={d.label}
                className="chart-bar"
                style={{ height: Math.max(4, (d.n / max) * 135) }}
                title={`${d.label}: ${d.n} 条`}
              >
                <span>{d.label}</span>
                <small
                  style={{
                    position: "absolute",
                    top: -22,
                    left: "45%",
                    fontSize: 10,
                  }}
                >
                  {d.n}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel">
          <div className="panel-heading">
            <h2>快捷操作</h2>
          </div>
          <div className="quick-links">
            {["vehicles", "inquiries", "contacts", "pages"].map((n) => (
              <Link key={n} href={"/admin/" + n}>
                {icons[n] || <FileText size={18} />}
                <span>{labels[n]}</span>
                <ArrowRight size={13} />
              </Link>
            ))}
          </div>
          <p style={{ padding: "0 22px", fontSize: 12 }}>
            先完善车辆图片和参数，再启用发布。客户询盘会出现在待跟进列表。
          </p>
        </section>
      </div>
      <section className="admin-panel">
        <div className="panel-heading">
          <h2>最新询盘</h2>
          <Link
            href="/admin/inquiries"
            style={{ fontSize: 12, color: "var(--brand)" }}
          >
            查看全部 →
          </Link>
        </div>
        {!inquiries.length ? (
          <div className="admin-empty">
            <Inbox size={30} />
            <h3>等待第一条客户询盘</h3>
            <p>网站收到的询盘会自动出现在这里。</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>客户</th>
                  <th>意向车辆</th>
                  <th>收到时间</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.slice(0, 5).map((x) => (
                  <tr key={x.id}>
                    <td>{x.data.name || x.data.email}</td>
                    <td>{x.data.vehicle || "通用询盘"}</td>
                    <td>{x.created_at?.slice(0, 10)}</td>
                    <td>
                      <span className="status-badge">
                        {inquiryLabels[x.data.status] || "新询盘"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
const contactKinds: Record<string, string> = {
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  wechat: "微信",
  phone: "电话",
  email: "邮箱",
  youtube: "YouTube",
  telegram: "Telegram",
  linkedin: "LinkedIn",
  x: "X / Twitter",
  website: "其他网站",
};
function Editor({
  resource,
  row,
  categories,
  busy,
  onClose,
  onSave,
  notify,
}: {
  resource: string;
  row: RecordRow;
  categories: RecordRow[];
  busy: boolean;
  onClose: () => void;
  onSave: (row: any) => void;
  notify: (s: string) => void;
}) {
  const isNew = !row.id;
  useModalFocus(true, ".editor-panel");
  const [data, setData] = useState<Record<string, any>>(
    structuredClone(
      resource === "settings"
        ? { ...configDefaults[row.id], ...row.data }
        : row.data || {},
    ),
  );
  const [id, setId] = useState(row.id || "");
  const [isPublic, setIsPublic] = useState(row.is_public ?? true);
  const [privatePrice, setPrivatePrice] = useState<string | number>(
    row.privatePrice ?? "",
  );
  const [enabled, setEnabled] = useState(row.enabled ?? false);
  const [order, setOrder] = useState(row.sort_order || 0);
  const [category, setCategory] = useState(
    row.category_id || data.type || categories[0]?.id || "used",
  );
  const [advanced, setAdvanced] = useState(false);
  const [json, setJson] = useState(JSON.stringify(row.data || {}, null, 2));
  const [uploading, setUploading] = useState(false);
  const [dictionaries, setDictionaries] = useState<Record<string, any[]>>({});
  useEffect(() => {
    if (["vehicles", "parts", "faq"].includes(resource))
      fetch("/api/admin/dictionaries")
        .then((r) => r.json())
        .then(setDictionaries)
        .catch(() => {});
  }, [resource]);
  const [formError, setFormError] = useState("");
  const set = (key: string, value: any) =>
    setData((d) => ({ ...d, [key]: value }));
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, busy]);
  function field(key: string, label: string, type = "text", required = false) {
    const dictionaryName: Record<string, string> = {
      brand: "brands",
      category:
        resource === "parts"
          ? "part_categories"
          : resource === "faq"
            ? "faq_categories"
            : "body_types",
      fuel: "fuels",
      transmission: "transmissions",
      driveType: "drive_types",
    };
    return (
      <label key={key}>
        {label}
        {required ? " *" : ""}
        {type === "textarea" ? (
          <textarea
            rows={4}
            value={data[key] ?? ""}
            onChange={(e) => set(key, e.target.value)}
            required={required}
          />
        ) : (
          <input
            type={type}
            list={dictionaryName[key] ? "dict-" + key : undefined}
            value={data[key] ?? ""}
            required={required}
            min={type === "number" ? 0 : undefined}
            onChange={(e) =>
              set(
                key,
                type === "number"
                  ? e.target.value === ""
                    ? ""
                    : Number(e.target.value)
                  : e.target.value,
              )
            }
          />
        )}
        {dictionaries[dictionaryName[key]] && (
          <datalist id={"dict-" + key}>
            {dictionaries[dictionaryName[key]].map((x: any) => (
              <option key={x.value || x.title} value={x.value || x.title}>
                {x.title}
              </option>
            ))}
          </datalist>
        )}
      </label>
    );
  }
  async function upload(files: FileList | null, mode = "images") {
    if (!files) return;
    setUploading(true);
    try {
      for (const f of Array.from(files)) {
        const form = new FormData();
        form.set("file", f);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: form,
        });
        const j = await res.json();
        if (!res.ok) throw Error(j.error);
        if (mode === "images")
          setData((d) => ({
            ...d,
            images: [
              ...(d.images || []),
              {
                url: j.url,
                type: "exterior",
                sortOrder: d.images?.length || 0,
              },
            ],
          }));
        else set(mode, j.url);
      }
      notify("图片已转存到本站 Storage");
    } catch (e) {
      notify("错误：" + (e instanceof Error ? e.message : "上传失败"));
    } finally {
      setUploading(false);
    }
  }
  const knownSetting = resource === "settings" && Boolean(configDefaults[id]);
  const isComplex =
    ["pages", "translations"].includes(resource) ||
    (resource === "settings" &&
      !knownSetting &&
      Object.values(data).some((v) => typeof v === "object" && v !== null));
  return (
    <div className="editor-backdrop">
      <section
        className="editor-panel"
        role="dialog"
        aria-modal="true"
        aria-label={(isNew ? "新增" : "编辑") + labels[resource]}
      >
        <header className="editor-header">
          <div>
            <h2>
              {isNew ? "新增" : "编辑"}
              {labels[resource]}
            </h2>
            <small className="muted">
              {isNew
                ? "填写内容后保存，可选择是否发布。"
                : "修改内容并保存，已发布记录会立即同步前台。"}
            </small>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="关闭编辑"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFormError("");
            try {
              let payload = advanced || isComplex ? JSON.parse(json) : data;
              if (
                !payload ||
                Array.isArray(payload) ||
                typeof payload !== "object"
              )
                throw Error("内容必须为 JSON 对象");
              if (resource === "contacts") {
                const kind = payload.kind || "whatsapp";
                if (
                  [
                    "facebook",
                    "instagram",
                    "tiktok",
                    "youtube",
                    "telegram",
                    "linkedin",
                    "x",
                    "website",
                  ].includes(kind) &&
                  !/^https:\/\//.test(payload.url || "")
                )
                  throw Error("社交媒体链接必须使用 https:// 完整网址");
                if (!payload.title) throw Error("请填写联系方式名称");
              }
              if (resource === "vehicles" && (!payload.brand || !payload.model))
                throw Error("请填写品牌和车型");
              onSave({
                ...(id ? { id } : {}),
                originalId: row.id,
                data:
                  resource === "vehicles"
                    ? { ...payload, type: category }
                    : payload,
                category_id: category,
                enabled,
                is_public: isPublic,
                ...(resource === "vehicles" ? { privatePrice } : {}),
                sort_order: order,
              });
            } catch (e) {
              setFormError(e instanceof Error ? e.message : "JSON 格式无效");
            }
          }}
        >
          <div className="editor-form">
            {resource === "vehicles" ? (
              <>
                <section className="editor-section">
                  <h3>01 · 基本信息</h3>
                  <div className="form-grid">
                    {field("brand", "品牌", "text", true)}
                    {field("model", "车型", "text", true)}
                    {field("year", "年款", "number", true)}
                    <label>
                      业务分类 *
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.data.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field("subtitle", "版本 / 副标题")}
                    {field("location", "车辆所在地")}
                    {field("priceDisplay", "前台展示价格，例如 $12xxx")}
                    {field("mileage", "里程，例如 56000 km")}
                  </div>
                </section>
                <section className="editor-section">
                  <h3>02 · 配置参数</h3>
                  <label>
                    内部精确价格（USD，仅管理员可见）
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={privatePrice}
                      onChange={(e) => setPrivatePrice(e.target.value)}
                    />
                  </label>
                  <p className="editor-help">
                    该值存储在私有价格表，不会出现在前台、分享链接或公开数据中。
                  </p>
                  <div className="form-grid">
                    {[
                      ["category", "车身类型"],
                      ["fuel", "燃料"],
                      ["transmission", "变速箱"],
                      ["engine", "发动机"],
                      ["displacement", "排量"],
                      ["driveType", "驱动方式"],
                      ["color", "外观颜色"],
                      ["interiorColor", "内饰颜色"],
                      ["steering", "方向盘"],
                      ["productionDate", "生产日期"],
                      ["registrationDate", "注册日期"],
                    ].map(([k, l]) =>
                      field(k, l, k.endsWith("Date") ? "date" : "text"),
                    )}
                  </div>
                  <label className="checkbox-field" style={{ marginTop: 18 }}>
                    <input
                      type="checkbox"
                      checked={data.featured || false}
                      onChange={(e) => set("featured", e.target.checked)}
                    />
                    设为推荐车辆
                  </label>
                </section>
                <section className="editor-section">
                  <h3>03 · 车辆图片</h3>
                  <div className="editor-images">
                    {(data.images || []).map((im: any, i: number) => (
                      <div className="editor-image" key={i}>
                        <img src={im.url} alt={"车辆图片 " + (i + 1)} />
                        <button
                          type="button"
                          aria-label="移除图片"
                          onClick={() =>
                            set(
                              "images",
                              data.images.filter(
                                (_: any, n: number) => n !== i,
                              ),
                            )
                          }
                        >
                          <X size={13} />
                        </button>
                        <select
                          aria-label="图片分类"
                          value={im.type || "exterior"}
                          onChange={(e) =>
                            set(
                              "images",
                              data.images.map((x: any, n: number) =>
                                n === i ? { ...x, type: e.target.value } : x,
                              ),
                            )
                          }
                        >
                          <option value="cover">封面</option>
                          <option value="exterior">外观</option>
                          <option value="interior">内饰</option>
                        </select>
                        {i > 0 && (
                          <button
                            type="button"
                            aria-label="设为首图"
                            style={{ left: 4, right: "auto" }}
                            onClick={() =>
                              set("images", [
                                im,
                                ...data.images.filter(
                                  (_: any, n: number) => n !== i,
                                ),
                              ])
                            }
                          >
                            ↑
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <label className="upload-button" style={{ marginTop: 15 }}>
                    <Upload size={17} style={{ marginRight: 8 }} />
                    {uploading ? "正在上传…" : "上传图片（可多选）"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      disabled={uploading}
                      onChange={(e) => upload(e.target.files)}
                    />
                  </label>
                  <p className="editor-help">
                    首张图片作为车辆封面，支持外观与内饰分类。图片直接转存本站
                    Storage。
                  </p>
                </section>
              </>
            ) : resource === "contacts" ? (
              <>
                <section className="editor-section">
                  <h3>联系方式</h3>
                  <div className="form-grid">
                    {field("title", "显示名称 / 负责人", "text", true)}
                    <label>
                      渠道类型 *
                      <select
                        value={data.kind || "whatsapp"}
                        onChange={(e) => set("kind", e.target.value)}
                      >
                        {Object.entries(contactKinds).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field("value", "显示账号 / 号码")}
                    {field("url", "跳转链接（完整 https:// URL）")}
                  </div>
                  <p className="editor-help">
                    Facebook、Instagram、TikTok 等使用主页完整链接。WhatsApp
                    可只填国际号码，电话和邮箱可自动生成链接。
                  </p>
                </section>
                <section className="editor-section">
                  <h3>前台展示</h3>
                  {["header", "footer", "floating", "inquiry"].map((p) => (
                    <label className="checkbox-field" key={p}>
                      <input
                        type="checkbox"
                        checked={(data.positions || []).includes(p)}
                        onChange={(e) =>
                          set(
                            "positions",
                            e.target.checked
                              ? [...(data.positions || []), p]
                              : (data.positions || []).filter(
                                  (x: string) => x !== p,
                                ),
                          )
                        }
                      />
                      {
                        {
                          header: "页头",
                          footer: "页脚",
                          floating: "右下浮动入口",
                          inquiry: "询盘页与车辆详情",
                        }[p]
                      }
                    </label>
                  ))}
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      checked={data.isDefault || false}
                      onChange={(e) => set("isDefault", e.target.checked)}
                    />
                    设为该渠道默认联系人
                  </label>
                  {field("qrCode", "二维码图片链接")}
                  <label className="upload-button" style={{ marginTop: 12 }}>
                    上传二维码
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => upload(e.target.files, "qrCode")}
                    />
                  </label>
                  {data.qrCode && (
                    <img
                      style={{ maxWidth: 160, marginTop: 15 }}
                      src={data.qrCode}
                      alt="二维码预览"
                    />
                  )}
                </section>
              </>
            ) : resource === "categories" ? (
              <section className="editor-section">
                <h3>车辆业务分类</h3>
                <div className="form-grid">
                  <label>
                    分类标识 / URL slug *
                    <input
                      required
                      pattern="[a-z][a-z0-9-]{1,40}"
                      value={id}
                      onChange={(e) => setId(e.target.value)}
                    />
                  </label>
                  {field("title", "分类名称", "text", true)}
                </div>
                <p className="editor-help">
                  标识用于
                  /cars/分类标识。只允许小写字母、数字和短横线，不能使用数字车辆编号。仍有车辆的分类不能删除。
                </p>
                {field("description", "说明", "textarea")}
              </section>
            ) : resource === "faq" ? (
              <section className="editor-section">
                <h3>常见问题</h3>
                {field("question", "问题", "text", true)}
                {field("category", "问题分类")}
                {field("answer", "回答", "textarea", true)}
              </section>
            ) : resource === "process" ? (
              <section className="editor-section">
                <h3>流程步骤</h3>
                {field("stepNumber", "步骤编号", "number")}
                {field("title", "标题", "text", true)}
                {field("description", "步骤说明", "textarea", true)}
              </section>
            ) : resource === "news" ? (
              <section className="editor-section">
                <h3>公司新闻</h3>
                {field("title", "新闻标题", "text", true)}
                {field("date", "发布日期", "date")}
                {field("summary", "摘要", "textarea")}
                {field("content", "正文", "textarea")}
                {field("image", "封面图片链接")}
                <label className="upload-button" style={{ marginTop: 12 }}>
                  上传封面
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => upload(e.target.files, "image")}
                  />
                </label>
              </section>
            ) : resource === "parts" ? (
              <section className="editor-section">
                <h3>配件信息</h3>
                <div className="form-grid">
                  {field("name", "配件名称", "text", true)}
                  {field("oemNumber", "OEM 编号")}
                  {field("category", "分类")}
                  {field("priceDisplay", "展示价格")}
                </div>
                {field("description", "产品说明", "textarea")}
              </section>
            ) : resource === "media" ? (
              <section className="editor-section">
                <h3>媒体信息</h3>
                {field("title", "图片名称")}
                {field("url", "图片链接")}
                <label className="upload-button">
                  上传图片
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => upload(e.target.files, "url")}
                  />
                </label>
                {data.url && (
                  <img
                    src={data.url}
                    alt="媒体预览"
                    style={{ marginTop: 20, maxHeight: 300 }}
                  />
                )}
              </section>
            ) : resource === "inquiries" ? (
              <section className="editor-section">
                <h3>客户询盘</h3>
                <div className="form-grid">
                  {field("name", "姓名")}
                  {field("email", "邮箱", "email", true)}
                  {field("phone", "电话")}
                  {field("vehicle", "意向车辆")}
                </div>
                {field("message", "询盘内容", "textarea", true)}
                {field("notes", "内部跟进记录", "textarea")}
              </section>
            ) : knownSetting ? (
              <SiteSettingsEditor
                id={id}
                data={data}
                set={set}
                upload={upload}
                uploading={uploading}
              />
            ) : isComplex ? (
              <ContentEditor
                data={data}
                json={json}
                setJson={setJson}
                resource={resource}
                id={id}
                setId={setId}
                isNew={isNew}
              />
            ) : (
              <section className="editor-section">
                <h3>内容配置</h3>
                {isNew && resource === "settings" && (
                  <label>
                    配置标识
                    <input
                      value={id}
                      onChange={(e) => setId(e.target.value)}
                      required
                      placeholder="如 site、contact、seo"
                    />
                  </label>
                )}
                {Object.keys(data).length
                  ? Object.entries(data)
                      .filter(([k]) => !["id", "updatedAt"].includes(k))
                      .map(([k, v]) =>
                        field(
                          k,
                          fieldLabels[k] || k,
                          typeof v === "string" && v.length > 150
                            ? "textarea"
                            : typeof v === "number"
                              ? "number"
                              : "text",
                        ),
                      )
                  : field("title", "名称", "text", true)}
              </section>
            )}
            <section className="editor-section">
              <h3>发布与排序</h3>
              {resource === "settings" && (
                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  允许公开读取（关闭后仅后台可见）
                </label>
              )}
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                启用 / 发布到前台
              </label>
              <label>
                排序权重（较小的优先）
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                />
              </label>
            </section>
            {!isComplex && (
              <details>
                <summary
                  onClick={() => {
                    if (!advanced) setJson(JSON.stringify(data, null, 2));
                    setAdvanced(!advanced);
                  }}
                >
                  高级结构化内容
                </summary>
                {advanced && (
                  <textarea
                    aria-label="高级 JSON 内容"
                    style={{ fontFamily: "monospace" }}
                    rows={14}
                    value={json}
                    onChange={(e) => setJson(e.target.value)}
                  />
                )}
              </details>
            )}
            {formError && (
              <p className="error" role="alert">
                {formError}
              </p>
            )}
          </div>
          <footer className="editor-footer">
            <button type="button" onClick={onClose}>
              取消
            </button>
            <button
              type="submit"
              className="button"
              disabled={busy || uploading}
            >
              {busy ? "正在保存…" : "保存" + (enabled ? "并发布" : "草稿")}
              <Check size={16} />
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
const fieldLabels: Record<string, string> = {
  siteName: "网站名称",
  logo: "Logo 图片链接",
  favicon: "网站图标",
  copyright: "版权信息",
  brandColor: "品牌颜色",
  pageTitle: "SEO 标题",
  description: "说明",
  keywords: "SEO 关键词",
  ogImage: "社交分享图片",
  title: "名称",
  phone: "电话",
  email: "邮箱",
  address: "地址",
  workHoursWeekday: "工作日营业时间",
  workHoursSaturday: "周六营业时间",
  workHoursSunday: "周日营业时间",
};
function ContentEditor({
  data,
  json,
  setJson,
  resource,
  id,
  setId,
  isNew,
}: {
  data: any;
  json: string;
  setJson: (s: string) => void;
  resource: string;
  id: string;
  setId: (s: string) => void;
  isNew: boolean;
}) {
  const [view, setView] = useState("form");
  let parsed: any;
  try {
    parsed = JSON.parse(json);
  } catch {
    parsed = data;
  }
  function change(path: string[], value: any) {
    const root = structuredClone(parsed);
    let ref = root;
    for (const k of path.slice(0, -1)) ref = ref[k];
    ref[path.at(-1)!] = value;
    setJson(JSON.stringify(root, null, 2));
  }
  function fields(value: any, path: string[] = []): React.ReactNode {
    if (!value || typeof value !== "object") return null;
    return Object.entries(value)
      .filter(([k]) => !["id", "updatedAt", "createdAt"].includes(k))
      .map(([k, v]) => {
        const p = [...path, k];
        if (v !== null && typeof v === "object")
          return (
            <details key={k} open={path.length === 0}>
              <summary>
                {fieldLabels[k] || k}
                {Array.isArray(v) ? `（${v.length} 项）` : ""}
              </summary>
              <div style={{ paddingTop: 15 }}>
                {fields(v, p)}
                {Array.isArray(v) && (
                  <button
                    type="button"
                    onClick={() =>
                      change(p, [
                        ...v,
                        typeof v[0] === "object"
                          ? Object.fromEntries(
                              Object.keys(v[0]).map((k) => [k, ""]),
                            )
                          : "",
                      ])
                    }
                  >
                    新增条目
                  </button>
                )}
              </div>
            </details>
          );
        return (
          <label key={k} style={{ marginBottom: 16, fontSize: 12 }}>
            {fieldLabels[k] || k}
            {typeof v === "string" && v.length > 100 ? (
              <textarea
                rows={4}
                value={v}
                onChange={(e) => change(p, e.target.value)}
              />
            ) : (
              <input
                value={String(v ?? "")}
                onChange={(e) =>
                  change(
                    p,
                    typeof v === "number"
                      ? Number(e.target.value)
                      : e.target.value,
                  )
                }
              />
            )}
          </label>
        );
      });
  }
  return (
    <section className="editor-section">
      <h3>{labels[resource]}</h3>
      {isNew && (
        <label>
          记录标识
          <input required value={id} onChange={(e) => setId(e.target.value)} />
        </label>
      )}
      <div className="category-tabs">
        <button
          type="button"
          className={view === "form" ? "selected" : ""}
          onClick={() => setView("form")}
        >
          内容表单
        </button>
        <button
          type="button"
          className={view === "json" ? "selected" : ""}
          onClick={() => setView("json")}
        >
          JSON 编辑
        </button>
      </div>
      {view === "form" ? (
        fields(parsed)
      ) : (
        <textarea
          rows={24}
          aria-label="结构化内容 JSON"
          style={{ fontFamily: "monospace", fontSize: 12 }}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
      )}
      <p className="editor-help">
        保留原站内容结构；文字和图片链接均可编辑。图片请通过媒体库上传到本站
        Storage 后使用。
      </p>
    </section>
  );
}

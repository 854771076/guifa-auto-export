import { test, expect, type BrowserContext } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
const fixtureSessions: string[] = [];
function fixtureSql(sql: string) {
  if (schema !== "car_site_preview")
    throw Error(
      "Trusted session fixtures are restricted to the preview schema",
    );
  execFileSync(
    process.execPath,
    [
      resolve(
        dirname(process.execPath),
        "node_modules/supabase/dist/supabase.js",
      ),
      "db",
      "query",
      "--remote=dnxsksdoipdctstpqtsa",
      "--yes",
      sql,
      "-o",
      "json",
    ],
    { stdio: "pipe" },
  );
}
test.afterAll(() => {
  if (fixtureSessions.length)
    fixtureSql(
      `delete from car_site_preview_private.google_sessions where session_id in (${fixtureSessions.map((x) => `'${x}'`).join(",")})`,
    );
});
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const schema = process.env.SUPABASE_SCHEMA || "car_site_preview";
const service = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  db: { schema },
  auth: { persistSession: false },
});
async function login(
  context: BrowserContext,
  email = "fuyang854771076@gmail.com",
  trustedFixture = true,
) {
  const { data, error } = await service.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (error) throw error;
  const cookies: any[] = [];
  const auth = createServerClient(url, key, {
    cookieOptions: { name: "car-site-auth" },
    cookies: {
      getAll: () => [],
      setAll: (items) => {
        cookies.push(...items);
      },
    },
  });
  const result = await auth.auth.verifyOtp({
    token_hash: data.properties.hashed_token,
    type: "magiclink",
  });
  if (result.error) throw result.error;
  // Exercise downstream admin workflows with a DB-controlled session fixture.
  // This does not emulate or claim to test a real Google OAuth exchange.
  if (trustedFixture) {
    const claims = JSON.parse(
      Buffer.from(
        result.data.session!.access_token.split(".")[1],
        "base64url",
      ).toString(),
    );
    if (
      !/^[a-f0-9-]{36}$/.test(claims.session_id) ||
      !/^[a-f0-9-]{36}$/.test(claims.sub)
    )
      throw Error("Invalid fixture claims");
    fixtureSql(
      `insert into car_site_preview_private.google_sessions(session_id,user_id) values('${claims.session_id}','${claims.sub}')`,
    );
    fixtureSessions.push(claims.session_id);
  }
  const base = new URL(process.env.TEST_BASE_URL || "http://localhost:3000");
  await context.addCookies(
    cookies.map((c) => ({
      name: c.name,
      value: c.value,
      domain: base.hostname,
      path: "/",
      httpOnly: false,
      sameSite: "Lax" as const,
      secure: base.protocol === "https:",
    })),
  );
  return auth;
}

test("admin pagination, database search and cache invalidation reflect publication changes", async ({
  context,
  request,
  page,
}) => {
  await login(context);
  const first = await (
    await context.request.get("/api/admin/vehicles?limit=5&offset=0")
  ).json();
  const second = await (
    await context.request.get("/api/admin/vehicles?limit=5&offset=5")
  ).json();
  expect(first.data).toHaveLength(5);
  expect(second.data).toHaveLength(5);
  expect(first.total).toBe(second.total);
  expect(
    first.data.some((x: any) => second.data.some((y: any) => x.id === y.id)),
  ).toBe(false);
  for (const row of first.data)
    expect(row.data.images.length).toBeLessThanOrEqual(1);
  const id = "pagination-" + Date.now(),
    brand = "CacheTest" + Date.now();
  try {
    expect(
      (await (await request.get("/api/catalog?q=" + brand)).json()).total,
    ).toBe(0);
    const created = await context.request.post("/api/admin/vehicles", {
      data: {
        id,
        data: { brand, model: "Cache lifecycle", images: [] },
        category_id: "used",
        enabled: true,
      },
    });
    expect(created.ok()).toBe(true);
    expect(
      (await (await request.get("/api/catalog?q=" + brand)).json()).total,
    ).toBe(1);
    expect(await (await request.get("/cars/" + id)).text()).toContain(brand);
    const search = await (
      await context.request.get("/api/admin/vehicles?limit=5&q=" + brand)
    ).json();
    expect(search.total).toBe(1);
    expect(search.data[0].id).toBe(id);
    expect(
      (
        await context.request.patch("/api/admin/vehicles?id=" + id, {
          data: {
            data: { brand, model: "Cache lifecycle", images: [] },
            category_id: "used",
            enabled: false,
          },
        })
      ).ok(),
    ).toBe(true);
    expect(
      (await (await request.get("/api/catalog?q=" + brand)).json()).total,
    ).toBe(0);
    expect(await (await request.get("/cars/" + id)).text()).not.toContain(
      brand,
    );
    await page.goto("/cars");
    await expect(page.locator(".car-grid .car-card")).toHaveCount(20);
    const next = page.waitForResponse(
      (r) =>
        r.url().includes("/api/catalog?") &&
        new URL(r.url()).searchParams.get("offset") === "20",
    );
    await page.getByRole("button", { name: "Load more", exact: true }).click();
    await next;
    await expect(page.locator(".car-grid .car-card")).toHaveCount(40);
  } finally {
    await context.request.delete("/api/admin/vehicles?id=" + id);
  }
});

test("private draft media publishes correctly, exact prices and private settings stay confidential", async ({
  context,
  request,
}) => {
  await login(context);
  const stamp = Date.now();
  let vehicle = "";
  let assetPath = "";
  let setting = "";
  const bucket = schema.replaceAll("_", "-");
  try {
    const image = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5GQAAAAASUVORK5CYII=",
      "base64",
    );
    const upload = await context.request.post("/api/admin/upload", {
      multipart: {
        file: { name: "e2e.png", mimeType: "image/png", buffer: image },
      },
    });
    expect(upload.status()).toBe(200);
    const uploaded = await upload.json();
    assetPath = new URL(uploaded.url, "http://local").searchParams.get("path")!;
    expect((await request.get(uploaded.url)).status()).toBe(401);
    const created = await context.request.post("/api/admin/vehicles", {
      data: {
        data: {
          brand: "MediaE2E",
          model: "Private " + stamp,
          year: 2026,
          images: [{ url: uploaded.url, type: "cover" }],
          priceDisplay: "$12xxx",
        },
        category_id: "used",
        enabled: false,
        privatePrice: 12345.67,
      },
    });
    expect(created.status()).toBe(200);
    vehicle = (await created.json()).data[0].id;
    const anon = createClient(url, key, {
      db: { schema },
      auth: { persistSession: false },
    });
    expect(
      (await anon.from("vehicles").select("*").eq("id", vehicle)).data,
    ).toEqual([]);
    const denied = await anon.storage
      .from(bucket + "-drafts")
      .download(assetPath);
    expect(denied.error).toBeTruthy();
    const deniedWrite = await anon.storage
      .from(bucket + "-media")
      .upload("e2e-denied.png", image, { contentType: "image/png" });
    expect(deniedWrite.error).toBeTruthy();
    const row = (
      await service.from("vehicles").select("*").eq("id", vehicle).single()
    ).data!;
    const published = await context.request.patch(
      "/api/admin/vehicles?id=" + vehicle,
      { data: { ...row, enabled: true, privatePrice: 12345.67 } },
    );
    expect(published.status()).toBe(200);
    const updated = (await published.json()).data[0];
    expect(updated.data.images[0].url).toContain(
      "/storage/v1/object/public/" + bucket + "-media/",
    );
    expect((await request.get(updated.data.images[0].url)).status()).toBe(200);
    const catalog = await request.get("/api/catalog?q=MediaE2E");
    const raw = await catalog.text();
    expect(raw).toContain(vehicle);
    expect(raw).not.toContain("12345.67");
    expect(raw).not.toContain("privatePrice");
    const privateConfig = await context.request.post("/api/admin/settings", {
      data: {
        data: { title: "Private test", value: "secret-config-" + stamp },
        enabled: true,
        is_public: false,
      },
    });
    setting = (await privateConfig.json()).data[0].id;
    expect(
      (await anon.from("settings").select("*").eq("id", setting)).data,
    ).toEqual([]);
  } finally {
    if (vehicle) await service.from("vehicles").delete().eq("id", vehicle);
    if (setting) await service.from("settings").delete().eq("id", setting);
    if (assetPath) {
      await service
        .from("media")
        .delete()
        .contains("data", { storagePath: assetPath });
      await service.storage.from(bucket + "-drafts").remove([assetPath]);
      await service.storage.from(bucket + "-media").remove([assetPath]);
    }
  }
});

test("category rename redirects, reference migration and dictionary restrictions are transactional", async ({
  context,
  request,
}) => {
  await login(context);
  const stamp = Date.now();
  const first = "qa-" + stamp;
  const renamed = first + "-new";
  let vehicle = "";
  let dictionary = "";
  try {
    expect(
      (
        await context.request.post("/api/admin/categories", {
          data: { id: first, data: { title: "QA category" }, enabled: true },
        })
      ).status(),
    ).toBe(200);
    const dict = await context.request.post("/api/admin/body_types", {
      data: { data: { title: "QA body " + stamp }, enabled: true },
    });
    dictionary = (await dict.json()).data[0].id;
    const v = await context.request.post("/api/admin/vehicles", {
      data: {
        data: { brand: "QA", model: "Migration", category: "QA body " + stamp },
        category_id: first,
        enabled: true,
      },
    });
    vehicle = (await v.json()).data[0].id;
    expect(
      (
        await context.request.delete("/api/admin/body_types?id=" + dictionary)
      ).status(),
    ).toBe(400);
    expect(
      (
        await context.request.patch("/api/admin/body_types?id=" + dictionary, {
          data: { data: { title: "QA body renamed " + stamp }, enabled: true },
        })
      ).status(),
    ).toBe(200);
    expect(
      (await service.from("vehicles").select("data").eq("id", vehicle).single())
        .data!.data.category,
    ).toBe("QA body renamed " + stamp);
    const changed = await context.request.patch(
      "/api/admin/categories?id=" + first,
      { data: { id: renamed, data: { title: "Renamed QA" }, enabled: true } },
    );
    expect(changed.status()).toBe(200);
    const old = await request.get("/cars/" + first, { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(old.headers().location).toContain(renamed);
    expect(
      (
        await context.request.delete(
          "/api/admin/categories?id=" + renamed + "&moveTo=used",
        )
      ).status(),
    ).toBe(200);
    expect(
      (
        await service
          .from("vehicles")
          .select("category_id")
          .eq("id", vehicle)
          .single()
      ).data!.category_id,
    ).toBe("used");
  } finally {
    if (vehicle) await service.from("vehicles").delete().eq("id", vehicle);
    if (dictionary)
      await service.from("body_types").delete().eq("id", dictionary);
    await service.from("categories").delete().in("id", [first, renamed]);
  }
});

test("administrator revocation blocks an existing session and storage access immediately", async ({
  browser,
}) => {
  const email = `car-revoke-${Date.now()}@example.com`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    email_confirm: true,
    password: crypto.randomUUID() + "A1!",
  });
  if (error) throw error;
  const userId = data.user.id;
  const context = await browser.newContext();
  try {
    await service
      .from("admin_members")
      .insert({ user_id: userId, active: true });
    const auth = await login(context, email);
    expect(
      (
        await context.request.get(
          (process.env.TEST_BASE_URL || "http://localhost:3000") +
            "/api/admin/categories",
        )
      ).status(),
    ).toBe(200);
    await service
      .from("admin_members")
      .update({ active: false })
      .eq("user_id", userId);
    expect(
      (
        await context.request.get(
          (process.env.TEST_BASE_URL || "http://localhost:3000") +
            "/api/admin/categories",
        )
      ).status(),
    ).toBe(403);
    const { error: storage } = await auth.storage
      .from(schema.replaceAll("_", "-") + "-drafts")
      .upload("admin/revoked.png", Buffer.from("test"), {
        contentType: "image/png",
      });
    expect(storage).toBeTruthy();
    const { error: outside } = await auth.storage
      .from("shotloom-media")
      .upload("car-isolation-denied.png", Buffer.from("test"), {
        contentType: "image/png",
      });
    expect(outside).toBeTruthy();
  } finally {
    await context.close();
    await service.auth.admin.deleteUser(userId);
  }
});

test("language choice persists and Arabic uses RTL", async ({ page }) => {
  await page.goto("/cars");
  await page.getByLabel("Language", { exact: true }).selectOption("zh");
  await expect(page.locator(".page-head h1")).toContainText("车辆");
  await page.reload();
  await expect(page.getByLabel("Language", { exact: true })).toHaveValue("zh");
  await page.getByLabel("Language", { exact: true }).selectOption("ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("public pages, category filtering, gallery and mobile layout", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/cars",
    "/cars/used",
    "/cars/new",
    "/cars/special",
    "/parts",
    "/about",
    "/process",
    "/faq",
    "/inquiry",
    "/privacy",
    "/terms",
    "/cookies",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  await page.goto("/cars");
  await page
    .getByRole("textbox", { name: "Search brand, model", exact: true })
    .fill("Camry");
  await expect(page.locator(".car-card").first()).toContainText("Camry");
  await page.locator(".car-card").first().click();
  await expect(
    page.getByRole("button", { name: "Send an Inquiry", exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Enlarge vehicle photo" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/cars", "/cars/519", "/about", "/inquiry", "/faq"]) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path + " overflow",
    ).toBe(true);
  }
  await page.goto("/cars/unknown-slug");
  expect(await page.locator("body").innerText()).toContain("404");
});
test("unauthenticated admin API and Supabase private records are blocked", async ({
  request,
}) => {
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    const res = await request.fetch("/api/admin/vehicles", {
      method,
      data: method === "GET" ? undefined : { data: { brand: "Denied" } },
    });
    expect(res.status()).toBe(401);
  }
  const anon = createClient(url, key, {
    db: { schema },
    auth: { persistSession: false },
  });
  for (const name of ["inquiries", "vehicle_prices", "admin_members"]) {
    const { data } = await anon.from(name).select("*");
    expect(data || []).toEqual([]);
  }
  const { error } = await anon
    .from("vehicles")
    .insert({ data: { brand: "Denied" }, category_id: "used" });
  expect(error).toBeTruthy();
  const { error: rpc } = await anon.rpc("submit_inquiry", {
    p_id: crypto.randomUUID(),
    p_ip: "test",
    p_data: {},
  });
  expect(rpc).toBeTruthy();
});
test("authenticated shared-project user cannot gain site administrator privileges", async ({
  browser,
}) => {
  const email = `car-isolation-${Date.now()}@example.com`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    email_confirm: true,
    password: crypto.randomUUID() + "Aa1!",
  });
  if (error) throw error;
  const context = await browser.newContext();
  try {
    const auth = await login(context, email);
    const response = await context.request.get(
      (process.env.TEST_BASE_URL || "http://localhost:3000") +
        "/api/admin/categories",
    );
    expect(response.status()).toBe(403);
    const { error: e } = await auth
      .schema(schema)
      .from("admin_members")
      .insert({ user_id: data.user.id, active: true });
    expect(e).toBeTruthy();
    const { error: write } = await auth
      .schema(schema)
      .from("contacts")
      .insert({ data: { title: "denied" } });
    expect(write).toBeTruthy();
  } finally {
    await context.close();
    await service.auth.admin.deleteUser(data.user.id);
  }
});
test("administrator publishes vehicle, buyer filters and inquires, administrator follows up", async ({
  page,
  context,
  browser,
}) => {
  await login(context);
  const suffix = Date.now().toString();
  const category = "e2e-" + suffix;
  let vehicle = "";
  let inquiry = "";
  try {
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "新增", exact: true }).click();
    await page.getByLabel("分类标识 / URL slug").fill(category);
    await page.getByLabel("分类名称").fill("E2E 分类 " + suffix);
    await page.getByLabel("启用 / 发布到前台").check();
    await page.getByRole("button", { name: "保存并发布" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto("/admin/vehicles");
    await page.getByRole("button", { name: "新增车辆" }).click();
    await page.getByLabel("品牌 *", { exact: true }).fill("E2EBrand");
    await page.getByLabel("车型 *", { exact: true }).fill("Roadster " + suffix);
    await page.getByLabel("年款 *").fill("2026");
    await page.getByLabel("业务分类 *").selectOption(category);
    await page.getByLabel("前台展示价格").fill("$12xxx");
    await page.getByLabel("里程，例如").fill("100 km");
    await page.getByLabel("启用 / 发布到前台").check();
    await page.getByRole("button", { name: "保存并发布" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const { data: v } = await service
      .from("vehicles")
      .select("id")
      .eq("category_id", category)
      .single();
    vehicle = v!.id;
    const deniedDelete = await context.request.delete(
      "/api/admin/categories?id=" + category,
    );
    expect(deniedDelete.status()).toBe(400);
    const ip = Date.now() % 65536;
    const buyer = await browser.newContext({
      extraHTTPHeaders: {
        "x-forwarded-for": `198.18.${Math.floor(ip / 256)}.${ip % 256}`,
      },
    });
    const publicPage = await buyer.newPage();
    await publicPage.goto(
      (process.env.TEST_BASE_URL || "http://localhost:3000") +
        "/cars/" +
        category,
    );
    await expect(publicPage.locator(".car-card")).toHaveCount(1);
    await publicPage.getByLabel("Language", { exact: true }).selectOption("zh");
    await expect(publicPage.locator(".page-head h1")).toContainText("E2E 分类");
    await expect(publicPage.locator(".car-card")).toHaveCount(1);
    await publicPage.getByLabel("Language", { exact: true }).selectOption("en");
    await publicPage.locator(".car-card").click();
    await publicPage
      .getByRole("button", { name: "Send an Inquiry", exact: true })
      .first()
      .click();
    await expect(publicPage.getByRole("dialog")).toBeVisible();
    await expect(publicPage).toHaveURL(new RegExp("/cars/" + vehicle + "$"));
    await expect(publicPage.locator(".inquiry-form")).toHaveAttribute(
      "data-ready",
      "true",
    );
    await expect(
      publicPage.getByRole("dialog").locator(".inquiry-vehicle-card"),
    ).toContainText("E2EBrand Roadster " + suffix + " 2026");
    await publicPage.getByLabel("Your Name").fill("Integration Buyer");
    await publicPage
      .getByLabel("Email Address")
      .fill("e2e-" + suffix + "@example.com");
    await publicPage
      .getByLabel("Your Message")
      .fill("Integration inquiry " + suffix + " for destination testing.");
    await publicPage.getByRole("button", { name: "Send Inquiry" }).click();
    await expect(
      publicPage.getByRole("heading", { name: "Inquiry sent" }),
    ).toBeVisible();
    await buyer.close();
    await page.goto("/admin/inquiries");
    await page
      .getByRole("button")
      .filter({ hasText: "Integration Buyer" })
      .first()
      .click();
    await page.getByLabel("跟进状态").selectOption("quoted");
    await page.getByLabel("内部跟进记录").fill("E2E quote confirmed");
    await page.getByRole("button", { name: "保存跟进" }).click();
    await expect(page.getByRole("status")).toContainText("跟进记录已保存");
    const { data: inq } = await service
      .from("inquiries")
      .select("*")
      .contains("data", { email: "e2e-" + suffix + "@example.com" })
      .single();
    inquiry = inq!.id;
    expect(inq!.vehicle_id).toBe(vehicle);
    expect(inq!.data.vehicleSnapshot.id).toBe(vehicle);
    expect(inq!.data.vehicleSnapshot.title).toContain("Roadster " + suffix);
    expect(inq!.data.status).toBe("quoted");
    expect(inq!.data.notes).toBe("E2E quote confirmed");
  } finally {
    if (inquiry) await service.from("inquiries").delete().eq("id", inquiry);
    if (vehicle) await service.from("vehicles").delete().eq("id", vehicle);
    await service.from("categories").delete().eq("id", category);
  }
});
test("social media contacts CRUD and actual public display", async ({
  page,
  context,
}) => {
  await login(context);
  const suffix = Date.now().toString();
  let id = "";
  try {
    await page.goto("/admin/contacts");
    await page.getByRole("button", { name: "新增联系方式" }).click();
    await page.getByLabel("显示名称 / 负责人").fill("Facebook E2E " + suffix);
    await page.getByLabel("渠道类型").selectOption("facebook");
    await page.getByLabel("显示账号 / 号码").fill("Guifa FB " + suffix);
    await page
      .getByLabel("跳转链接")
      .fill("https://www.facebook.com/guifa-test");
    await page.getByLabel("页脚", { exact: true }).check();
    await page.getByLabel("启用 / 发布到前台").check();
    await page.getByRole("button", { name: "保存并发布" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const { data } = await service
      .from("contacts")
      .select("id")
      .contains("data", { title: "Facebook E2E " + suffix })
      .single();
    id = data!.id;
    await page.goto("/");
    await expect(
      page.locator('footer a[href="https://www.facebook.com/guifa-test"]'),
    ).toBeVisible();
    await page.goto("/admin/contacts");
    await page
      .locator(".contact-card")
      .filter({ hasText: "Facebook E2E " + suffix })
      .getByRole("button", { name: "编辑联系方式" })
      .click();
    await page.getByLabel("显示账号 / 号码").fill("Updated Social");
    await page.getByRole("button", { name: "保存并发布" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page
      .locator(".contact-card")
      .filter({ hasText: "Facebook E2E " + suffix })
      .getByRole("button", { name: "删除联系方式" })
      .click();
    await page.getByRole("button", { name: "确认删除", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    expect(
      (await service.from("contacts").select("id").eq("id", id)).data,
    ).toEqual([]);
  } finally {
    if (id) await service.from("contacts").delete().eq("id", id);
  }
});

test("published website configuration updates branding, footer and metadata", async ({
  context,
  page,
}) => {
  await login(context);
  const ids = ["site", "naming", "footer", "seo"];
  const originals = await Promise.all(
    ids.map(async (id) => {
      const result = await context.request.get("/api/admin/settings?id=" + id);
      const body = await result.json();
      return { id, row: Array.isArray(body.data) ? body.data[0] : body.data };
    }),
  );
  const marker = "Config " + Date.now();
  try {
    for (const { id, row } of originals) {
      const data = { ...row.data };
      if (id === "site") {
        data.siteName = marker;
        data.logo = "";
        data.shortName = marker;
        data.copyright = marker + " copyright";
      }
      if (id === "naming") data.parts = marker + " parts";
      if (id === "footer") {
        data.tagline = marker + " footer";
        data.links = [{ label: marker + " policy", href: "/privacy" }];
      }
      if (id === "seo") {
        data.pageTitle = marker + " home";
        data.titleTemplate = "%s | " + marker;
        data.description = marker + " description";
      }
      const result = await context.request.patch(
        "/api/admin/settings?id=" + id,
        { data: { id, originalId: id, data, enabled: true, is_public: true } },
      );
      expect(result.ok()).toBeTruthy();
    }
    await page.goto("/");
    await expect(page.locator(".logo")).toHaveText(marker);
    await expect(page.locator("footer")).toContainText(marker + " footer");
    await expect(
      page.getByRole("link", { name: marker + " policy", exact: true }),
    ).toHaveAttribute("href", "/privacy");
    await expect(page).toHaveTitle(new RegExp(marker + " home"));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      marker + " description",
    );
    await page.goto("/parts");
    await expect(page.locator("header nav")).toContainText(marker + " parts");
    await expect(page).toHaveTitle(new RegExp(marker + " parts"));
  } finally {
    for (const { id, row } of originals) {
      const result = await context.request.patch(
        "/api/admin/settings?id=" + id,
        { data: { ...row, id, originalId: id } },
      );
      expect(result.ok()).toBeTruthy();
    }
  }
});

test("navigation retains the same public header and footer", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("header.site-header")
    .evaluate((el) => el.setAttribute("data-persistent-test", "yes"));
  await page.locator("header nav a[href='/faq']").click();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("header.site-header")).toHaveAttribute(
    "data-persistent-test",
    "yes",
  );
  await expect(page.locator("header.site-header")).toHaveCount(1);
  await expect(page.locator("footer")).toHaveCount(1);
});

test("inquiry picker and modal preserve drafts, focus and mobile layout", async ({
  page,
}) => {
  await page.goto("/inquiry");
  await page
    .getByRole("button", { name: "Select a vehicle", exact: true })
    .click();
  await page.getByRole("searchbox", { name: "Search vehicles" }).fill("519");
  await page.locator(".vehicle-picker-results > button").first().click();
  await expect(page.locator(".vehicle-picker-selected")).toContainText("519");
  await page.goto("/inquiry?carId=519");
  await expect(page.locator(".vehicle-picker-selected")).toContainText("519");
  await page.goto("/cars/519");
  const trigger = page
    .getByRole("button", { name: "Send an Inquiry", exact: true })
    .first();
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await page.getByLabel("Your Name").fill("Draft buyer");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(page.getByLabel("Your Name")).toHaveValue("Draft buyer");
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 812, height: 375 },
  ]) {
    await page.setViewportSize(viewport);
    const size = await dialog.evaluate((element) => ({
      width: element.clientWidth,
      scroll: element.scrollWidth,
    }));
    expect(size.scroll).toBeLessThanOrEqual(size.width + 1);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(dialog).toHaveCSS("animation-name", "none");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "reports/inquiry-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "reports/inquiry-modal.png" });
});

test("inquiry APIs reject unavailable vehicles and admin associations retain history", async ({
  page,
  context,
  request,
}) => {
  await login(context);
  const suffix = Date.now().toString();
  let id = "";
  const vehicles: string[] = [];
  try {
    for (const enabled of [true, false]) {
      const result = await service
        .from("vehicles")
        .insert({
          data: {
            brand: "InquiryTest",
            model: "Tourer " + suffix,
            year: "2026",
            images: [],
          },
          category_id: "used",
          enabled,
        })
        .select("id")
        .single();
      if (result.error) throw result.error;
      vehicles.push(result.data.id);
    }
    for (const carId of ["does-not-exist-" + suffix, vehicles[1]]) {
      const result = await request.post("/api/inquiry", {
        data: {
          email: "unavailable@example.com",
          message: "Please quote this vehicle for export.",
          carId,
          idempotencyKey: crypto.randomUUID(),
        },
      });
      expect(result.status()).toBe(400);
    }
    await page.goto("/admin/inquiries");
    await page.getByRole("button", { name: "新增询盘", exact: true }).click();
    const editor = page.getByRole("dialog");
    await expect(editor.getByText("发布与排序")).toHaveCount(0);
    await editor
      .getByLabel("姓名", { exact: true })
      .fill("CRM Buyer " + suffix);
    await editor.getByLabel("邮箱").fill(`crm-${suffix}@example.com`);
    await editor.getByLabel("WhatsApp").fill("+12025550123");
    await editor
      .getByRole("button", { name: "搜索并选择车辆", exact: true })
      .click();
    await editor.getByRole("searchbox", { name: "搜索车辆" }).fill(vehicles[0]);
    await editor.locator(".vehicle-picker-results > button").first().click();
    await editor
      .getByLabel("询盘内容")
      .fill("Please provide a shipping quote for this vehicle.");
    await editor.getByRole("button", { name: "保存询盘" }).click();
    await expect(editor).toHaveCount(0);
    const original = await service
      .from("inquiries")
      .select("*")
      .contains("data", { email: `crm-${suffix}@example.com` })
      .single();
    if (original.error) throw original.error;
    id = original.data.id;
    expect(original.data.vehicle_id).toBe(vehicles[0]);
    expect(original.data.data.vehicleSnapshot.title).toContain("InquiryTest");
    await page
      .locator(".inquiry-queue > button")
      .filter({ hasText: "CRM Buyer " + suffix })
      .click();
    await expect(page.getByRole("link", { name: "查看车辆" })).toHaveAttribute(
      "href",
      "/cars/" + vehicles[0],
    );
    await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/12025550123",
    );
    await page.getByLabel("跟进状态").selectOption("quoted");
    await page
      .getByLabel("内部跟进记录")
      .fill("Shipping quote sent, awaiting customer response.");
    await page.getByRole("button", { name: "保存跟进" }).click();
    await expect(page.getByRole("status")).toContainText("跟进记录已保存");
    const filtered = page.waitForResponse(
      (r) =>
        r.url().includes("/api/admin/inquiries?") &&
        r.url().includes("status=quoted"),
    );
    await page.getByLabel("询盘状态筛选").selectOption("quoted");
    await filtered;
    await expect(page.locator(".inquiry-queue")).toContainText(
      "CRM Buyer " + suffix,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: "reports/inquiry-admin.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("button", { name: "返回询盘列表" }).click();
    await page
      .locator(".inquiry-queue > button")
      .filter({ hasText: "CRM Buyer " + suffix })
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "返回询盘列表" }),
    ).toBeVisible();
    await page.screenshot({ path: "reports/inquiry-admin-mobile.png" });
    const removed = await service
      .from("vehicles")
      .delete()
      .eq("id", vehicles[0]);
    expect(removed.error).toBeNull();
    const history = await context.request.get("/api/admin/inquiries?id=" + id);
    const row = (await history.json()).data[0];
    expect(row.vehicle_id).toBeNull();
    expect(row.data.vehicleSnapshot.title).toContain("InquiryTest");
    const followup = await context.request.patch(
      "/api/admin/inquiries?id=" + id,
      {
        data: {
          ...row,
          data: {
            ...row.data,
            notes: "Vehicle removed, offered an alternative.",
          },
        },
      },
    );
    expect(followup.ok()).toBeTruthy();
  } finally {
    if (id) await service.from("inquiries").delete().eq("id", id);
    await service
      .from("inquiries")
      .delete()
      .contains("data", { email: `crm-${suffix}@example.com` });
    if (vehicles.length)
      await service.from("vehicles").delete().in("id", vehicles);
  }
});

import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

test("Google-only login rejects email sessions at API, database and Storage layers", async ({
  page,
  context,
}) => {
  await page.goto("/admin/login");
  await expect(
    page.getByRole("button", { name: "使用 Google 登录" }),
  ).toBeVisible();
  await expect(
    page.locator("input[type=password],input[type=email]"),
  ).toHaveCount(0);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const service = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await service.auth.admin.generateLink({
    type: "magiclink",
    email: "fuyang854771076@gmail.com",
  });
  if (error) throw error;
  const cookies: any[] = [];
  const db = createServerClient(url, key, {
    db: { schema: process.env.SUPABASE_SCHEMA || "car_site_preview" },
    cookieOptions: { name: "car-site-auth" },
    cookies: { getAll: () => [], setAll: (items) => { cookies.push(...items); } },
  });
  const auth = await db.auth.verifyOtp({
    token_hash: data.properties.hashed_token,
    type: "magiclink",
  });
  if (auth.error) throw auth.error;
  const base = new URL(process.env.TEST_BASE_URL || "http://localhost:3000");
  await context.addCookies(
    cookies.map((c) => ({
      name: c.name,
      value: c.value,
      domain: base.hostname,
      path: "/",
      sameSite: "Lax",
      secure: base.protocol === "https:",
    })),
  );
  expect((await context.request.get("/api/admin/vehicles")).status()).toBe(403);
  expect((await db.rpc("admin_session_allowed")).data).toBe(false);
  expect(
    (await db.from("contacts").insert({ data: { title: "denied" } })).error,
  ).toBeTruthy();
  expect(
    (
      await db.storage
        .from("car-site-preview-drafts")
        .upload("denied.png", Buffer.from("denied"))
    ).error,
  ).toBeTruthy();
  expect(
    (await db.rpc("authorize_google_session", { p_secret: "incorrect" })).error,
  ).toBeTruthy();
  expect(
    (
      await db.rpc("authorize_google_session", {
        p_secret: process.env.INQUIRY_RPC_TOKEN!,
      })
    ).error,
  ).toBeTruthy();
  await page.goto("/auth/callback?code=invalid");
  await expect(page).toHaveURL(/\/admin\/login\?error=oauth_failed/);
});

test("Google button reaches the configured Google OAuth provider", async ({
  page,
}) => {
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  await page.goto("/admin/login");
  const provider = page.waitForRequest((r) =>
    r.url().startsWith("https://accounts.google.com/"),
  );
  await page
    .getByRole("button", { name: "使用 Google 登录", exact: true })
    .click();
  const target = new URL((await provider).url());
  expect(target.searchParams.get("redirect_uri")).toContain(
    "/auth/v1/callback",
  );
  expect(target.searchParams.get("scope")).toContain("email");
});

test('an administrator password session cannot manage this application',async({context})=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const schema=process.env.SUPABASE_SCHEMA||'car_site_preview';
  if(schema!=='car_site_preview')throw Error('Password isolation fixture requires Preview');
  const service=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY!,{db:{schema},auth:{persistSession:false}});
  const email=`car-password-${Date.now()}@example.com`,password=crypto.randomUUID()+'Aa1!';
  const user=await service.auth.admin.createUser({email,password,email_confirm:true});if(user.error)throw user.error;
  try{
    const member=await service.from('admin_members').insert({user_id:user.data.user.id,active:true});if(member.error)throw member.error;
    const cookies:any[]=[];
    const db=createServerClient(url,key,{db:{schema},cookieOptions:{name:'car-site-auth'},cookies:{getAll:()=>[],setAll:items=>{cookies.push(...items);}}});
    const auth=await db.auth.signInWithPassword({email,password});expect(auth.error).toBeNull();
    const base=new URL(process.env.TEST_BASE_URL||'http://localhost:3000');
    await context.addCookies(cookies.map(c=>({name:c.name,value:c.value,domain:base.hostname,path:'/',sameSite:'Lax',secure:base.protocol==='https:'})));
    expect((await context.request.get('/api/admin/session')).status()).toBe(403);
    expect((await db.rpc('admin_session_allowed')).data).toBe(false);
    expect((await db.from('contacts').insert({data:{title:'Password denied'}})).error).toBeTruthy();
    expect((await db.storage.from('car-site-preview-drafts').upload('password-denied.png',Buffer.from('denied'))).error).toBeTruthy();
    await db.auth.signOut({scope:'local'});
  }finally{await service.auth.admin.deleteUser(user.data.user.id);}
});

test("public catalog returns distinct bounded pages with cover images only", async ({
  request,
}) => {
  const a = await request.get("/api/catalog?limit=5&offset=0");
  const b = await request.get("/api/catalog?limit=5&offset=5");
  expect(a.ok()).toBe(true);
  expect(b.ok()).toBe(true);
  const first = await a.json(),
    second = await b.json();
  expect(first.items).toHaveLength(5);
  expect(second.items).toHaveLength(5);
  expect(first.total).toBe(second.total);
  expect(first.total).toBeGreaterThan(10);
  const ids = new Set(first.items.map((x: any) => x.id));
  expect(second.items.some((x: any) => ids.has(x.id))).toBe(false);
  for (const row of [...first.items, ...second.items])
    expect(row.data.images.length).toBeLessThanOrEqual(1);
  expect(a.headers()["cache-control"]).toContain("must-revalidate");
});

test("social channels have separate SVG marks and accessible labels", async ({
  page,
}) => {
  await page.goto("/");
  const whatsapp = page.locator("footer [data-channel=whatsapp]").first();
  const wechat = page.locator("footer [data-channel=wechat]").first();
  await expect(whatsapp).toBeVisible();
  await expect(wechat).toBeVisible();
  expect(await whatsapp.locator("svg").innerHTML()).not.toBe(
    await wechat.locator("svg").innerHTML(),
  );
  expect(await whatsapp.getAttribute("aria-label")).toBeTruthy();
});

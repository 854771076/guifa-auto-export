import { chromium } from "@playwright/test";
import fs from "node:fs";
const base = process.env.AUDIT_BASE_URL || "http://localhost:4179";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
await context.addInitScript(() => {
  window.__audit = { lcp: 0, cls: 0, longTasks: 0 };
  new PerformanceObserver((list) => {
    for (const item of list.getEntries()) window.__audit.lcp = item.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const item of list.getEntries())
      if (!item.hadRecentInput) window.__audit.cls += item.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    window.__audit.longTasks += list
      .getEntries()
      .reduce((sum, x) => sum + x.duration, 0);
  }).observe({ type: "longtask", buffered: true });
});
const page = await context.newPage();
const paths = [
  "/",
  "/cars",
  "/cars/used",
  "/cars/new",
  "/cars/special",
  "/cars/519",
  "/parts",
  "/about",
  "/process",
  "/inquiry",
  "/faq",
  "/privacy",
  "/terms",
  "/cookies",
  "/admin/login",
];
const pages = [];
for (const path of paths) {
  const response = await page.goto(base + path, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(1200);
  const value = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    return {
      ttfb: nav.responseStart - nav.startTime,
      domContentLoaded: nav.domContentLoadedEventEnd,
      htmlBytes: nav.decodedBodySize,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      ...window.__audit,
      jsBytes: resources
        .filter((x) => x.initiatorType === "script")
        .reduce((s, x) => s + x.decodedBodySize, 0),
      requests: resources.length,
    };
  });
  pages.push({ path, status: response.status(), ...value });
}
const navigations = [];
await page.goto(base + "/cars");
await page.waitForTimeout(2500);
for (const [name, path] of [
  ["About Us", "/about"],
  ["How to Buy", "/process"],
  ["FAQ", "/faq"],
  ["Vehicles", "/cars"],
  ["Inquiry", "/inquiry"],
  ["Home", "/"],
]) {
  const start = Date.now();
  await page
    .locator("header nav")
    .getByRole("link", { name, exact: true })
    .click();
  await page.waitForURL(base + path);
  await page.waitForFunction(
    (path) =>
      document.querySelector("header nav a.active")?.getAttribute("href") === path &&
      document.querySelector("main[data-route]")?.getAttribute("data-route") === path,
    path,
  );
  navigations.push({ path, ms: Date.now() - start });
  await page.waitForTimeout(800);
}
await page.goto(base + "/cars/519");
await page.waitForTimeout(700);
fs.mkdirSync("reports", { recursive: true });
await page.screenshot({ path: "reports/vehicle-detail.png", fullPage: false });
await page.goto(base + "/admin/login");
await page.waitForTimeout(700);
await page.screenshot({ path: "reports/google-login.png", fullPage: false });
await context.close();
await browser.close();
const result = {
  capturedAt: new Date().toISOString(),
  base,
  environment:
    "Desktop Chromium, no CPU/network throttle; 1.2s observation per page, remote images may load later",
  pages,
  navigations,
};
fs.writeFileSync(
  process.env.AUDIT_REPORT || "reports/performance-audit.json",
  JSON.stringify(result, null, 2),
);
console.log(JSON.stringify({ pages: pages.length, navigations }, null, 2));

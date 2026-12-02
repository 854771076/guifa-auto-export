import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const script = path.resolve("scripts/init-data.mjs");

test("initial import paginates, isolates schema and transfers images before registering media", async () => {
  const writes = [],
    pages = [],
    uploads = [];
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "car-import-"));
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://local");
    const send = (data) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(data));
    };
    if (url.pathname === "/api/public/cars") {
      const page = Number(url.searchParams.get("page"));
      pages.push(page);
      return send({
        data: {
          cars: [
            {
              id: page,
              type: "used",
              brand: "Test",
              model: "Car " + page,
              fuel: "Petrol",
              transmission: "Automatic",
              driveType: "FWD",
              price: 12000,
              images: [{ url: "/uploads/car.jpg" }],
            },
          ],
          filters: { categories: ["SUV"] },
          pagination: { total: 2 },
        },
      });
    }
    if (url.pathname === "/uploads/car.jpg") {
      res.setHeader("content-type", "image/jpeg");
      return res.end(Buffer.from("fixture image"));
    }
    if (url.pathname.startsWith("/api/public/")) {
      const page = url.pathname.split("/").at(-1);
      return send({
        data:
          page === "settings"
            ? {
                site: { siteName: "Test", logo: "/uploads/car.jpg" },
                contact: { phones: [], whatsappNumbers: [], wechatIds: [] },
              }
            : page === "faq"
              ? [{ id: 1, category: "shipping", question: "Q", answer: "A" }]
              : page === "process"
                ? [{ id: 1, title: "Order" }]
                : page === "parts"
                  ? { parts: [{ id: 1, image: "/uploads/car.jpg" }] }
                  : { title: page, news: [] },
      });
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (url.pathname.startsWith("/storage/v1/object/")) {
      uploads.push(url.pathname);
      return send({ Key: url.pathname });
    }
    if (url.pathname.startsWith("/rest/v1/")) {
      writes.push({
        table: url.pathname.split("/").at(-1),
        schema: req.headers["content-profile"],
        data: JSON.parse(Buffer.concat(chunks).toString()),
      });
      res.statusCode = 201;
      return send([]);
    }
    res.statusCode = 404;
    send({ error: "Unexpected request" });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(
      process.execPath,
      [script, "--schema=car_site_preview", `--source=${base}`],
      {
        cwd: directory,
        env: {
          ...process.env,
          NEXT_PUBLIC_SUPABASE_URL: base,
          SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
          SUPABASE_SCHEMA: "car_site",
        },
      },
    );
    assert.deepEqual(pages, [1, 2]);
    assert.ok(writes.length > 10);
    assert.ok(writes.every((x) => x.schema === "car_site_preview"));
    const vehicles = writes.find((x) => x.table === "vehicles").data;
    assert.equal(vehicles.length, 2);
    assert.ok(
      vehicles.every(
        (x) =>
          !("price" in x.data) &&
          x.data.images[0].url.includes("/car-site-preview-media/"),
      ),
    );
    assert.ok(
      uploads.length > 0 &&
        uploads.every((x) => x.includes("/car-site-preview-media/")),
    );
    const media = writes.find((x) => x.table === "media").data;
    assert.ok(media.every((x) => x.data.bucket === "car-site-preview-media"));
    assert.ok(
      writes
        .find((x) => x.table === "parts")
        .data[0].data.image.includes("/car-site-preview-media/"),
    );
    const report = JSON.parse(
      await fs.readFile(
        path.join(directory, "reports/source-sync-car_site_preview.json"),
        "utf8",
      ),
    );
    assert.deepEqual(report.errors, []);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("help needs no credentials and invalid schema never starts import", async () => {
  const help = await run(process.execPath, [script, "--help"]);
  assert.match(help.stdout, /Usage:/);
  await assert.rejects(
    run(process.execPath, [script, "--schema=public"]),
    (error) => error.stderr.includes("Set SUPABASE_SCHEMA"),
  );
});

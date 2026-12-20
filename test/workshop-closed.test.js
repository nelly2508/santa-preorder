"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const test = require("node:test");
const { createServer } = require("../server");
const { workshopClosed } = require("../lib/workshop");
const { createWaitlistStore, normaliseEmail, normaliseFirstName } = require("../lib/waitlist");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function close(server) {
  server.closeAllConnections();
  return new Promise((resolve) => server.close(resolve));
}

test("WORKSHOP_CLOSED defaults on, and false opens the shop", () => {
  assert.strictEqual(workshopClosed({}), true);
  assert.strictEqual(workshopClosed({ WORKSHOP_CLOSED: "" }), true);
  assert.strictEqual(workshopClosed({ WORKSHOP_CLOSED: "true" }), true);
  assert.strictEqual(workshopClosed({ WORKSHOP_CLOSED: "false" }), false);
  assert.strictEqual(workshopClosed({ WORKSHOP_CLOSED: "0" }), false);
  assert.strictEqual(workshopClosed({ WORKSHOP_CLOSED: "off" }), false);
  assert.strictEqual(normaliseEmail("  Elves@Example.COM "), "elves@example.com");
  assert.strictEqual(normaliseEmail("not-an-email"), "");
  assert.strictEqual(normaliseFirstName("  Ada  "), "Ada");
  assert.strictEqual(normaliseFirstName("ada@example.com"), "");
});

test("closed landing pages hide checkout, keep health and order continue, and save the waitlist", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "santa-waitlist-"));
  const filePath = path.join(dir, "waitlist-2027.json");
  const secret = "waitlist-test-secret";
  const server = createServer({
    log() {},
    visitsFile: null,
    funnelFile: null,
    paypalOrdersFile: null,
    waitlistFile: filePath,
    env: { VISITS_SECRET: secret },
    countryLookup: () => "GB",
  });
  const port = await listen(server);
  const origin = `http://127.0.0.1:${port}`;
  try {
    const home = await fetch(`${origin}/`);
    assert.strictEqual(home.status, 200);
    const html = await home.text();
    assert.match(html, /Santa's workshop is closed for 2026/);
    assert.match(html, /Santa and the elves are busy delivering this year's Christmas videos/);
    assert.match(html, /2027 early bird list/);
    assert.match(html, /id="waitlist-form"/);
    assert.doesNotMatch(html, /data-sales-page/);
    assert.doesNotMatch(html, /Order now/);
    assert.doesNotMatch(html, /—/);

    const us = await fetch(`${origin}/us`);
    assert.strictEqual(us.status, 200);
    const usHtml = await us.text();
    assert.match(usHtml, /data-market="us"/);
    assert.match(usHtml, /id="waitlist-market" value="us"/);

    const index = await fetch(`${origin}/index.html`);
    assert.strictEqual(index.status, 200);
    assert.match(await index.text(), /workshop is closed for 2026/);

    const health = await fetch(`${origin}/health`);
    assert.strictEqual(health.status, 200);
    assert.strictEqual(await health.text(), "ok");
    const healthz = await fetch(`${origin}/healthz`);
    assert.strictEqual(healthz.status, 200);

    const privacy = await fetch(`${origin}/privacy`);
    assert.strictEqual(privacy.status, 200);
    assert.match(await privacy.text(), /2027 early bird list/);

    const terms = await fetch(`${origin}/terms`);
    assert.strictEqual(terms.status, 200);

    const pay = await fetch(`${origin}/order/pay?package=magicBundle`, { redirect: "manual" });
    assert.strictEqual(pay.status, 302);
    assert.strictEqual(pay.headers.get("location"), "/");

    const paypal = await fetch(`${origin}/api/paypal/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ package: "magicBundle" }),
    });
    assert.strictEqual(paypal.status, 403);

    const continued = await fetch(`${origin}/order/continue?session_id=cs_live_closedshop`);
    assert.strictEqual(continued.status, 200);
    assert.match(await continued.text(), /Payment received|order form/i);

    const bad = await fetch(`${origin}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: "not-an-email" }),
    });
    assert.strictEqual(bad.status, 400);

    const saved = await fetch(`${origin}/api/waitlist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Forwarded-For": "81.2.69.142",
      },
      body: JSON.stringify({
        email: "Parent@Example.com",
        firstName: "Ada",
        path: "/us",
        market: "us",
      }),
    });
    assert.strictEqual(saved.status, 200);
    assert.deepStrictEqual(await saved.json(), { ok: true, already: false });

    const again = await fetch(`${origin}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: "parent@example.com", firstName: "Ada" }),
    });
    assert.strictEqual(again.status, 200);
    assert.deepStrictEqual(await again.json(), { ok: true, already: true });

    const form = await fetch(`${origin}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "email=second%40example.com&firstName=Sam&path=%2F&market=uk",
      redirect: "manual",
    });
    assert.strictEqual(form.status, 303);
    assert.strictEqual(form.headers.get("location"), "/?joined=1");

    const missing = await fetch(`${origin}/admin/waitlist`);
    assert.strictEqual(missing.status, 401);

    const report = await fetch(`${origin}/admin/waitlist`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    assert.strictEqual(report.status, 200);
    const body = await report.json();
    assert.strictEqual(body.total, 2);
    assert.strictEqual(body.signups[0].email, "parent@example.com");
    assert.strictEqual(body.signups[0].firstName, "Ada");
    assert.strictEqual(body.signups[0].market, "us");
    assert.strictEqual(body.signups[0].path, "/us");
    assert.strictEqual(body.signups[0].country, "GB");
    assert.strictEqual(body.signups[1].email, "second@example.com");

    const csv = await fetch(`${origin}/admin/waitlist?format=csv`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    assert.strictEqual(csv.status, 200);
    assert.match(csv.headers.get("content-type"), /text\/csv/);
    const csvText = await csv.text();
    assert.match(csvText, /email,firstName,market,country,path,createdAt/);
    assert.match(csvText, /parent@example.com,Ada,us,GB,\/us,/);

    const stored = JSON.parse(fs.readFileSync(filePath, "utf8"));
    assert.strictEqual(stored.total, 2);
  } finally {
    await close(server);
  }
});

test("WORKSHOP_CLOSED=false serves the 2026 landing page again", async () => {
  const server = createServer({
    log() {},
    visitsFile: null,
    funnelFile: null,
    env: { WORKSHOP_CLOSED: "false" },
    now: "2026-11-20T12:00:00Z",
  });
  const port = await listen(server);
  try {
    const home = await fetch(`http://127.0.0.1:${port}/`);
    assert.strictEqual(home.status, 200);
    const html = await home.text();
    assert.match(html, /data-sales-page/);
    assert.match(html, /Order now/);
    assert.doesNotMatch(html, /2027 early bird list/);
  } finally {
    await close(server);
  }
});

test("waitlist store reloads sign-ups from disk", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "santa-waitlist-reload-"));
  const filePath = path.join(dir, "waitlist-2027.json");
  const first = createWaitlistStore(filePath);
  const saved = await first.add({ email: "reload@example.com", firstName: "Rel", market: "uk", path: "/", country: "GB" });
  assert.strictEqual(saved.ok, true);
  const second = createWaitlistStore(filePath);
  const list = await second.list();
  assert.strictEqual(list.total, 1);
  assert.strictEqual(list.signups[0].email, "reload@example.com");
});

"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const test = require("node:test");
const { createServer } = require("../server");
const { normalisePage, pageShare, resolvePage } = require("../lib/page-variant");
const { arrivalLabel, daysLeftLabel, urgencyBanner } = require("../public/js/checkout-choice");

const BROWSER = {
  "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
  Accept: "text/html",
};

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function close(server) {
  server.closeAllConnections();
  return new Promise((resolve) => server.close(resolve));
}

function cookiesOf(response) {
  if (typeof response.headers.getSetCookie === "function") return response.headers.getSetCookie();
  const one = response.headers.get("set-cookie");
  return one ? [one] : [];
}

test("the B share is one number, and 0 does not stick a cookie", () => {
  assert.strictEqual(pageShare(undefined), 0);
  assert.strictEqual(pageShare("0"), 0);
  assert.strictEqual(pageShare("50"), 0.5);
  assert.strictEqual(pageShare("0.5"), 0.5);
  assert.strictEqual(pageShare("100"), 1);
  assert.deepStrictEqual(resolvePage({ share: "0", random: () => 0 }), { page: "a", write: false });
  assert.deepStrictEqual(resolvePage({ share: "50", random: () => 0 }), { page: "b", write: true });
  assert.deepStrictEqual(resolvePage({ share: "50", random: () => 0.5 }), { page: "a", write: true });
  assert.deepStrictEqual(resolvePage({ query: "b", share: "0", assign: true }), { page: "b", write: true });
  assert.deepStrictEqual(resolvePage({ query: "B", cookie: "a", share: "0" }), { page: "b", write: true });
  assert.deepStrictEqual(resolvePage({ cookie: "b", share: "0" }), { page: "b", write: true });
  assert.deepStrictEqual(resolvePage({ share: "50", assign: false, random: () => 0 }), { page: "a", write: false });
  assert.strictEqual(normalisePage("parents"), "");
  assert.strictEqual(
    urgencyBanner({ price: "£19.99", latePrice: "£24.98" }),
    "Orders close Sat 19 Dec at 23:59 — Magic bundle £19.99 until Sun 13 Dec, then £24.98."
  );
  assert.strictEqual(daysLeftLabel("2026-12-08T12:00:00Z"), "12 days left to order");
  assert.strictEqual(daysLeftLabel("2026-12-19T18:00:00Z"), "Last day to order");
  assert.strictEqual(daysLeftLabel("2026-12-20T00:00:00Z"), "");
  assert.strictEqual(arrivalLabel("2026-12-08T12:00:00Z"), "Order now — your video arrives by Thu 10 Dec.");
});

test("UK visitors stay on A until the share is raised, and ?variant=b is the preview", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "santa-page-"));
  const server = createServer({
    log() {},
    now: "2026-12-08T12:00:00Z",
    visitsFile: null,
    funnelFile: path.join(dir, "funnel.json"),
    env: { PAGE_B_SHARE: "0", VISITS_SECRET: "page-secret" },
  });
  const port = await listen(server);
  const origin = `http://127.0.0.1:${port}`;
  try {
    const home = await fetch(`${origin}/`, { headers: BROWSER });
    const homeHtml = await home.text();
    assert.match(homeHtml, /data-page="a"/);
    assert.ok(!cookiesOf(home).some((row) => row.startsWith("ssmn_page=")));
    assert.doesNotMatch(homeHtml, /Tracey S|Hear Santa say a name|Watch how it works/);
    assert.match(homeHtml, /id="see-example"[^>]*>See an example</);
    assert.doesNotMatch(homeHtml, /Black Friday|£16\.99|Emily, Pontefract|Santa's on his way/);

    const preview = await fetch(`${origin}/?variant=b`, {
      headers: { ...BROWSER, Cookie: "ssmn_variant=explainer" },
    });
    const html = await preview.text();
    assert.match(html, /data-page="b"/);
    assert.match(html, /data-variant="explainer"/);
    assert.match(html, /data-src="\/assets\/uk-explainer-4x5-v7\.mp4"/);
    assert.match(html, /hero-sample-uk\.mp4/);
    assert.ok(cookiesOf(preview).some((row) => /^ssmn_page=b;/.test(row)));
    assert.match(html, /id="offer-banner"[^>]*data-choice-open[^>]*>Orders close Sat 19 Dec at 23:59 — Magic bundle £19\.99 until Sun 13 Dec, then £24\.98\.</);
    assert.match(html, /id="pricing-countdown"[^>]*>12 days left to order</);
    assert.match(html, /id="sheet-countdown"[^>]*>12 days left to order</);
    assert.match(html, /id="delivery-by"[^>]*>Order now — your video arrives by Thu 10 Dec\.</);
    assert.match(html, /The 48 hours start once we've got your payment and your completed order form\./);
    assert.match(html, /The message from Santa for my granddaughter brought me to tears\. Beautiful\. Something she'll remember for years, and lovely to keep\./);
    assert.match(html, /— Tracey S\., grandmother, ordered the £19\.99 Magic bundle/);
    assert.match(html, /aria-label="5 stars"/);
    assert.match(html, /Just £5 more gets the named sleigh video, the letter and the Nice List certificate\./);
    assert.match(html, /Pay with PayPal or card — no PayPal account needed/);
    assert.doesNotMatch(html, /id="pay-label"[^>]*hidden/);
    assert.match(html, /id="see-example"[^>]*>Watch how it works \(1 min\)</);
    assert.match(html, /🔊 Hear Santa say a name/);
    assert.match(html, /class="btn header-order"/);
    assert.match(html, /id="sticky-order"[^>]*>Magic bundle £19\.99 — Order now</);
    assert.match(html, /Love it or your money back — wrong name remade free within 24 hours\./);
    assert.doesNotMatch(html, /Emily, Pontefract|Pay with Stripe|id="stripe-button"/);

    const stuck = await fetch(`${origin}/`, { headers: { ...BROWSER, Cookie: "ssmn_page=b" } });
    assert.match(await stuck.text(), /data-page="b"/);

    const us = await fetch(`${origin}/us?variant=b`, { headers: BROWSER });
    const usHtml = await us.text();
    assert.doesNotMatch(usHtml, /data-page="b"|Tracey S/);
    assert.ok(!cookiesOf(us).some((row) => row.startsWith("ssmn_page=")));

    const bot = await fetch(`${origin}/?variant=b`, { headers: { "User-Agent": "curl/8.0" } });
    assert.match(await bot.text(), /data-page="b"/);
    assert.ok(!cookiesOf(bot).some((row) => row.startsWith("ssmn_page=")));

    const report = await fetch(`${origin}/admin/funnel`, {
      headers: { Authorization: "Bearer page-secret", Accept: "application/json" },
    });
    const body = await report.json();
    assert.strictEqual(body.pages.a.view, 1);
    assert.strictEqual(body.pages.b.view, 2);
    assert.strictEqual(body.pages.b.order_tap, 0);

    const tap = await fetch(`${origin}/api/funnel`, {
      method: "POST",
      headers: { ...BROWSER, "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ event: "order_tap", page: "b", variant: "explainer", package: "magicBundle" }),
    });
    assert.strictEqual(tap.status, 204);
    const after = await (await fetch(`${origin}/admin/funnel`, {
      headers: { Authorization: "Bearer page-secret", Accept: "application/json" },
    })).json();
    assert.strictEqual(after.pages.b.order_tap, 1);
    assert.strictEqual(after.pages.a.order_tap, 0);
    assert.strictEqual(after.variants.explainer.order_tap, 1);
  } finally {
    await close(server);
  }
});

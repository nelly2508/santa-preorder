"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const test = require("node:test");
const { createServer } = require("../server");
const { normalisePage, resolvePage } = require("../lib/page-variant");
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

test("the UK page is B for every visitor, and the old page cookie is cleared", () => {
  assert.deepStrictEqual(resolvePage({ share: "0", query: "a", cookie: "a", random: () => 0 }), { page: "b", write: false });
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

test("UK visitors, old A cookies, ?variant=a and crawlers all get B", async () => {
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
    assert.match(homeHtml, /data-page="b"/);
    assert.ok(cookiesOf(home).some((row) => /^ssmn_page=;/.test(row) && /Max-Age=0/.test(row)));
    assert.match(homeHtml, /Tracey S/);
    assert.match(homeHtml, /id="see-example"[^>]*>Watch how it works \(1 min\)</);
    assert.match(homeHtml, /Debit or Credit Card/);
    assert.match(homeHtml, /No PayPal account required/);
    assert.match(homeHtml, /id="card-pay"[^>]*>Pay £19\.99</);
    assert.ok(homeHtml.indexOf('id="card-checkout"') < homeHtml.indexOf('id="paypal-only"'));
    assert.doesNotMatch(homeHtml, /Black Friday|£16\.99|Emily, Pontefract|Santa's on his way/);

    const forcedA = await fetch(`${origin}/?variant=a`, {
      headers: { ...BROWSER, Cookie: "ssmn_page=a" },
    });
    const forcedHtml = await forcedA.text();
    assert.match(forcedHtml, /data-page="b"/);
    assert.match(forcedHtml, /Tracey S/);
    assert.doesNotMatch(forcedHtml, /data-page="a"/);

    const preview = await fetch(`${origin}/?variant=b`, {
      headers: { ...BROWSER, Cookie: "ssmn_variant=explainer" },
    });
    const html = await preview.text();
    assert.match(html, /data-page="b"/);
    assert.match(html, /data-variant="explainer"/);
    assert.match(html, /data-src="\/assets\/uk-explainer-4x5-v7\.mp4"/);
    assert.match(html, /hero-sample-uk\.mp4/);
    assert.ok(cookiesOf(preview).some((row) => /^ssmn_page=;/.test(row) && /Max-Age=0/.test(row)));
    assert.match(html, /id="offer-banner"[^>]*data-choice-open[^>]*>Orders close Sat 19 Dec at 23:59 — Magic bundle £19\.99 until Sun 13 Dec, then £24\.98\.</);
    assert.match(html, /id="pricing-countdown"[^>]*>12 days left to order</);
    assert.match(html, /id="sheet-countdown"[^>]*>12 days left to order</);
    assert.match(html, /id="delivery-by"[^>]*>Order now — your video arrives by Thu 10 Dec\.</);
    assert.match(html, /The 48 hours start once we've got your payment and your completed order form\./);
    assert.match(html, /The message from Santa for my granddaughter brought me to tears\. Beautiful\. Something she'll remember for years, and lovely to keep\./);
    assert.match(html, /— Tracey S\., grandmother, ordered the £19\.99 Magic bundle/);
    assert.match(html, /aria-label="5 stars"/);
    assert.match(html, /Just £5 more gets the named sleigh video, the letter and the Nice List certificate\./);
    assert.match(html, /No PayPal account required/);
    assert.match(html, /id="card-checkout"/);
    assert.ok(html.indexOf('id="card-pay"') < html.indexOf('id="paypal-only"'));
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

    const google = await fetch(`${origin}/`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    });
    const googleHtml = await google.text();
    assert.match(googleHtml, /data-page="b"/);
    assert.match(googleHtml, /Tracey S/);
    const facebook = await fetch(`${origin}/?variant=a`, {
      headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" },
    });
    assert.match(await facebook.text(), /data-page="b"/);

    const report = await fetch(`${origin}/admin/funnel`, {
      headers: { Authorization: "Bearer page-secret", Accept: "application/json" },
    });
    const body = await report.json();
    assert.strictEqual(body.pages.a.view, 0);
    assert.strictEqual(body.pages.b.view, 4);
    assert.strictEqual(body.pages.b.order_tap, 0);

    const tap = await fetch(`${origin}/api/funnel`, {
      method: "POST",
      headers: { ...BROWSER, "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ event: "order_tap", page: "a", variant: "explainer", package: "magicBundle" }),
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

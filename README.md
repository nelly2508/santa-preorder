# Santa Says My Name

Order site for a personalised Santa video. Plain HTML, CSS and JavaScript, served by a tiny Node server so Railway can deploy it with no extra config.

## PayPal checkout

Live payments use PayPal Checkout on the order page: the PayPal button and guest debit or credit card. The price is calculated on the server from `public/js/config.js`. The browser cannot set the amount. Currency is GBP.

Set these on the Railway service (never commit them):

- `PAYPAL_CLIENT_ID` — PayPal REST app client id
- `PAYPAL_CLIENT_SECRET` — PayPal REST app secret
- `PAYPAL_ENV` — `live` or `sandbox`
- `PAYPAL_WEBHOOK_ID` — id of the webhook below

`PAYMENT_PROVIDER` defaults to `paypal`. Set `PAYMENT_PROVIDER=stripe` only to use the old Stripe Checkout path. The public site URLs stay the same.

In the PayPal app, add a webhook for `PAYMENT.CAPTURE.COMPLETED`:

```
https://santasaysmyname.com/paypal/webhook
```

If the PayPal variables are missing, the page shows a friendly message and the server answers 503. It does not crash. Optional: `PAYPAL_ORDERS_FILE` on a Railway volume so a paid order is still marked as emailed after a new deploy (same idea as `VISITS_FILE`).

## Swap the Stripe and Tally links

This section applies when `PAYMENT_PROVIDER=stripe`. Live payments use PayPal, above.

The live URLs are in [`public/js/config.js`](public/js/config.js). There are five Payment Links. A sibling is £11.99 per extra child, up to 4 siblings (5 children in one order), and is an optional item on every link. The named sleigh video (£4.99, voice only) is an optional item on the single-video links only, because the Magic bundle already includes it. Rush is not an optional add-on. The page shows those prices and has no separate pay buttons for the extras. Order now opens one sheet. The Magic bundle is selected, the customer sets how many children, and the PayPal buttons (or the Stripe continue button) are on that same sheet. The page does not scroll to a second order box. The total on the sheet is the amount PayPal charges. A named-sleigh tick is shown only for video only. With Stripe, a Payment Link optional item whose price metadata `sku` is `addon_sibling` or `addon_sleigh` is given that quantity, so the card page starts on the same total. Items without that metadata are copied as they are on the link.

### Payment Links

1. `magicBundleEarlyBird` — Magic bundle early bird £16.99. Optional items: Sibling £11.99 per extra child (up to 4 siblings).  
   https://buy.stripe.com/5kQaEYfzNeFI4gq1fD1wY00
2. `magicBundleFullPrice` — Magic bundle £19.99. Optional items: Sibling £11.99 per extra child (up to 4 siblings).  
   https://buy.stripe.com/eVq5kE0ET2X0dR03nL1wY01
3. `singleVideo` — Single video £14.99. Optional items: Sibling £11.99 per extra child (up to 4 siblings), Named sleigh video £4.99 (voice only).  
   https://buy.stripe.com/8x29AUdrFcxA28i6zX1wY02
4. `lateBundle` — unused. Live checkout does not use this link.  
   https://buy.stripe.com/4gMaEYevJfJM7sCf6t1wY03
5. `lateSingle` — unused. Live checkout does not use this link.  
   https://buy.stripe.com/dRmcN6aft69cfZ87E11wY04

Sandbox copies of the two late links, for testing only. Do not put these on the live page:

- late bundle: https://buy.stripe.com/test_dRm8wQ81eaOFeUL03U8og03
- late single: https://buy.stripe.com/test_4gM5kEchu5ul7sjcQG8og04

### After payment

Each Payment Link must redirect to the site, not straight to Tally:

```
https://santasaysmyname.com/order/continue?session_id={CHECKOUT_SESSION_ID}
```

Leave `{CHECKOUT_SESSION_ID}` as written. Stripe fills it in. The server then sends the customer on to the order form. The steps are in [After payment: the redirect](#after-payment-the-redirect) below.

The order form is https://tally.so/r/Dq25LE. The free-video email form is no longer linked from the site.

The contact email is `trader.email`, set to `hello@santasaysmyname.com` so you can change it in one place. The trader identity, including the postal address, is `trader.identity`. It is shown only on `/privacy` and `/terms`.

## Privacy and terms

- `/privacy` — privacy policy (UK GDPR)
- `/terms` — terms of sale

The footer links to both. A trailing slash works too (`/privacy/`, `/terms/`). Child details used to make a video, and the video files, are deleted about 90 days after delivery. A basic sales record is kept for 6 years for tax.

The page charges £16.99 for the Magic bundle until the end of Monday 30 November 2026 (Black Friday: the early-bird price is back), then switches the bundle buttons to the £19.99 link. The single video stays at £14.99. Set `earlyBird` to `false` to end the £16.99 offer sooner. The switch on 1 December is automatic.

The Christmas-week rise is cancelled. `lateOrders` is `false`, so 13 December does not change the price. The Magic bundle stays £19.99 and the single video stays £14.99 through the close on Saturday 19 December. `?asof=` does not raise the price while `lateOrders` is false. Orders still close at 23:59 UK on Saturday 19 December (`2026-12-20T00:00:00Z`). Every order is delivered within 48 hours of payment and the completed order form, whatever the date.

## United States page

`/us` is a separate page. The UK homepage does not link to it. A normal browser whose address looks like the United States is sent from `/` to `/us`, and the query string is kept. `?market=uk` stays on the pound page. That choice is stored in a first-party cookie, `ssmn_market`, for 180 days, so a link back to `/` (the logo on the privacy and terms pages, for example) does not send them to `/us` again. Search crawlers and other bots are never redirected. Search engines may index both pages. Both pages advertise `en-GB` for `/`, `en-US` for `/us`, and `x-default` for `/`. It uses the same film, including the British Santa voice.

Railway does not add a visitor-country header. `X-Railway-Edge` is the edge city that accepted the connection, not the visitor, and it is ignored. If Cloudflare is in front it sends `CF-IPCountry`, and that code is used. This site is not behind Cloudflare, so the server uses the local geo-IP database on the first address in `X-Forwarded-For`, or `X-Real-IP` when that header has no address. If neither header is present, there is no redirect. The socket address is not used, because on Railway it belongs to the proxy. A UK visitor on a VPN that looks American gets the dollar page unless they open `/?market=uk`.

Prices are the `usd` block in [`public/js/config.js`](public/js/config.js). PayPal charges those amounts in USD. The browser cannot set the amount. No new Railway variable is required, and `PUBLIC_APP_URL` stays as it is.

The early-bird clock is the same as the UK (`earlyBirdEnds`, through 30 November 2026 inclusive). Until then the Magic bundle is `usd.magicBundleEarly` ($19.99). After that it is `usd.magicBundleFull` ($24.99). Confirm $24.99 before relying on it. The US page does not rise on 13 December: it keeps those standard amounts, single video $19.99, sibling $14.99, rush and named sleigh $4.99.

Clarity and the Meta pixel run on `/us` unless the visitor uses Do Not Sell or Share My Personal Information, or the browser sends Global Privacy Control. The UK page still waits for Accept. `/admin/funnel` still reports `total` for everyone and `total_uk` for geo country `GB`. The US page is a separate `market` (`markets.us`), not a change to those country totals.

The hero is the full v4 explainer, 4:5: `public/assets/hero-uk-v4-full.mp4` with `hero-uk-v4-full.jpg` on `/`, and `public/assets/hero-us-v4-full.mp4` with `hero-us-v4-full.jpg` on `/us`. It does not autoplay. The poster shows at once (`preload="metadata"`) with a “Tap to hear Santa” button over the whole frame. That tap plays with sound from the start. Pause keeps the place and brings the play button back. The film does not loop; at the end the button reads “Watch again”. If either hero file is missing, the page falls back to the Saoirse sample: `public/assets/santa-preview-v3.mp4` on `/`, and `public/assets/us-sample-saoirse-4x5-usd.mp4` on `/us`. The UK sample poster is `public/assets/santa-preview-poster-v3.jpg`, also served at `/assets/review-poster-v3.jpg`, and the captions are `public/assets/santa-preview.vtt`. Letter and certificate samples are display-only images in `public/assets`: a letter to William and a Nice List certificate for Ole, each as WebP with a JPEG fallback. They are not the files sent with an order.

The UK landing page is the December audit layout. The A/B test is over, and page A is no longer served. An old `ssmn_page=a` cookie, `?variant=a`, and search or link-preview crawlers all get that same page. The server deletes `ssmn_page` instead of assigning it. `?variant=explainer` and `?variant=parents` still force the film, below. `PAGE_B_SHARE` is ignored. The US page is unchanged.

`/admin/funnel` still has `pages.a` and `pages.b` so earlier counts stay readable. New UK events are recorded as `b`. The Meta events `OrderClick`, `BeginCheckout` and `Purchase` include `page_variant` (`b` on the UK page). `Purchase` is sent with the order amount, and the payment page and the PayPal approval use the same event id so the amount is not counted twice.

The order sheet asks for a debit or credit card first. PayPal's own card fields sit in the sheet, with the total still on screen and a Pay button that names that total. The gold PayPal button is underneath, for someone who wants to sign in. Payment stays on PayPal. There is no Stripe button.

The explainer is a 50/50 test, shown below the hero and not requested until Play. Variant `explainer` is the v7 ad: `public/assets/uk-explainer-4x5-v7.mp4` on `/` and `public/assets/us-explainer-4x5-v7.mp4` on `/us`. Variant `parents` uses `public/assets/exit-sales-v4.mp4` on `/` and `public/assets/us-grownups-4x5-usd.mp4` on `/us` (the grown-ups film, “Psst... grown-ups only”). The 9:16 cuts `us-grownups-9x16-usd.mp4` and `us-sample-saoirse-9x16-usd.mp4` are stored beside them and are not used by a player. The server sets a first-party cookie, `ssmn_variant`, so the same visitor keeps the same film. `?variant=explainer` or `?variant=parents` forces one for a preview and updates the cookie. `/admin/funnel` includes `variants.explainer` and `variants.parents`, each with `view`, `sheet_open`, `order_tap`, `pay_click`, `example_tap`, `checkout_start` and `checkout_complete`. A browser that asks for HTML gets those steps in a short table. `sheet_open` is one open of the order sheet. `order_tap` is one intent for that open sheet, when the pay buttons are first shown, and it also keeps counts from before this change. `choice_open` is the older sheet-open count. `example_tap` is the “See an example” button. Older counts have no variant and stay in the overall totals only. Each bucket also has a `variant` field, so a campaign can be read on its own. The same variant is sent to Clarity as `clarity('set','variant',...)` when Clarity is loaded.

An exit popup on the sales page plays the same grown-ups film: `public/assets/exit-sales-v4.mp4` on `/` and `public/assets/us-grownups-4x5-usd.mp4` on `/us` (both 4:5). It stays closed until a desktop visitor leaves toward the top of the window, or a phone visitor has been on the page for about 25 seconds and flicks upward. It shows at most once every 7 days, waits until the cookie banner is dismissed, and does not load the video until it opens. Open the sales page with `?exitpopup=1` to show it straight away for a test. That test visit does not use up the 7 days.

## After payment: the redirect

`GET /order/continue?session_id={CHECKOUT_SESSION_ID}` runs on the Node server Railway already starts. It looks up that Checkout Session with the Stripe API, counts the children, and shows a short page that sends the customer on to:

```
https://tally.so/r/Dq25LE?order=<session_id>&children=<n>&rush=<0|1>&sleigh=<0|1>&package=<bundle_early_bird|bundle|single>&email=<address>
```

`email` is the address on the Checkout Session (`customer_details.email`), URL-encoded. It is left off when Stripe has no email. `children` is 1 plus the quantity of the Sibling add-on. Each sibling is one extra child at £11.99, up to 4 siblings. A Magic bundle, early bird or full price, counts as including the named sleigh. The single video counts the sleigh only when that add-on was bought. Rush is 1 only when the Checkout Session includes the rush line (`sku` `addon_rush`). The late links include that line, so a late order is `rush=1` with package `bundle` or `single`.

The query string is unchanged. The page exists so that, if this browser has already accepted the Meta cookie and Stripe reports `amount_total` in pounds, the Meta pixel can record a Purchase for that amount in GBP before the browser moves on. If the amount is missing, or the visitor has not accepted, no purchase is sent. The pixel is not loaded until Accept.

If the session is missing, unpaid, or Stripe returns an error, the customer still goes to Tally with only `order` set, and the error is logged. They are never left on a dead page.

The server chooses the key from the session id. `cs_live_…` uses `STRIPE_SECRET_KEY`. `cs_test_…` uses `STRIPE_TEST_SECRET_KEY` when that is set, and otherwise `STRIPE_SECRET_KEY`.

A paid session also sends the order emails below. A mail failure never changes where the customer is sent.

## Order emails

When `/order/continue` has confirmed the Checkout Session is paid, the server sends two messages from the site mailbox. Refreshing the page does not send them again.

- `BREVO_API_KEY`: when set, mail goes through Brevo's HTTPS API (`POST https://api.brevo.com/v3/smtp/email`). Railway Hobby blocks outbound SMTP, so this is the live path. SMTP below is used only when this is unset.
- `STRIPE_WEBHOOK_SECRET`: signing secret for `POST /stripe/webhook` (`checkout.session.completed`). Without it the route answers 503 and `/order/continue` still sends.
- `SMTP_HOST` defaults to `secure244.inmotionhosting.com`
- `SMTP_PORT` defaults to `465` (SSL)
- `SMTP_USER` defaults to `elvesworkshop@santasaysmyname.com`
- `SMTP_PASS` is the mailbox password. Railway already has it. It is never written to the log.
- `ORDER_ALERT_TO` defaults to `neilcarroll2508@gmail.com`

From and Reply-To are `Santa's Elves <elvesworkshop@santasaysmyname.com>` (the address follows `SMTP_USER`).

1. A sale alert to `ORDER_ALERT_TO`, with a copy to the workshop mailbox. The subject looks like `🎄 New Santa order – £19.99 – Magic bundle`. It includes the package, amount, children, rush, sleigh, customer email, Stripe session id, the UK time, and the delivery window.
2. A confirmation to the buyer. The Tally link is built by `tallyOrderUrl`, the same helper as the redirect, so it carries `order`, `children`, `rush`, `sleigh`, `package`, and `email` when Stripe has an address. The message keeps the existing wording and adds a line for anyone who paid and did not submit the form, plus a “Finish your order details” button. The delivery sentence is the same whatever the UK date of the payment: delivered within 48 hours of the order, once both the payment and the completed order form are in. The line shown to the buyer calls the late price the Christmas week price. The sale alert still says rush, which is the internal add-on flag.

The once-only mark is metadata on the PaymentIntent (`ssm_email_alert` and `ssm_email_buyer`). The route writes it with the Stripe key it already uses. A second visit sees the mark and does not send. If a send fails, the mark is left unset for that message so the next visit can try again. Two overlapping visits share one claim, and the one that does not win the claim does not send.

To preview the emails without a purchase, on a machine that has `SMTP_PASS`:

```bash
npm run email:sample
```

That sends only to `elvesworkshop@santasaysmyname.com`. Subjects start with `[Test]`. To try the real path, pay on a test Payment Link (or a live one) and refund it in Stripe. Open the continue page again and a second pair of emails should not arrive.

## Orders close on 19 December

After 23:59 UK time on Saturday 19 December 2026 the shop stops taking orders, including rush. That instant is `ORDERS_CLOSE_AT` (`2026-12-20T00:00:00Z`) in `public/js/checkout-choice.js`. The order page says Santa's workshop is closed. `GET /order/pay` will not redirect to Stripe. The site does not create Checkout Sessions itself; payment still happens on the existing Payment Links, and this route is what sends a customer there.

### 1. Create the restricted key

In Stripe:

1. Developers
2. API keys
3. Create restricted key
4. Name it something like “Santa order redirect”
5. Set **Checkout Sessions** to **Read**
6. Set **PaymentIntents** to **Read** and **Write**, so a paid order can be marked as emailed
7. Leave every other permission off
8. Create the key and copy the secret (`rk_live_…`)

A restricted key is enough. It does not need to create charges. Checkout Sessions Read is what loads the order. PaymentIntents Write is what stops a second email. If PaymentIntents cannot be written, Checkout Sessions Write is used instead, for the same mark on the session.

For sandbox payments, create the same kind of key in test mode (`rk_test_…`).

### 2. Add the key in Railway

1. Open the Railway project for this site
2. Variables
3. Add `STRIPE_SECRET_KEY` and paste the live restricted key
4. Optional: add `STRIPE_TEST_SECRET_KEY` with the test restricted key
5. Save. Railway restarts the service with the new variables

Never put these keys in the repo or in `public/js/config.js`.

### 3. Point the Payment Links at this route

On each Payment Link, including the two late-order links, set the after-payment redirect to:

```
https://santasaysmyname.com/order/continue?session_id={CHECKOUT_SESSION_ID}
```

Leave the `{CHECKOUT_SESSION_ID}` placeholder exactly like that. Stripe replaces it. Do this for the early-bird Magic bundle, the full-price Magic bundle, the single video, and both late-order links.

### 4. Add the hidden fields in Tally

On https://tally.so/r/Dq25LE, keep the hidden field named `order` and add these hidden fields:

- `children`
- `rush`
- `sleigh`
- `package`
- `email`

Tally fills a hidden field from the query string when the names match. The names are case-sensitive. `children` is how many children the order is for (1 to 5). `rush` and `sleigh` are `1` or `0`. `package` is `bundle_early_bird`, `bundle`, or `single`. `email` is the buyer’s address from Stripe.

A visible Email question is not filled by the URL on its own. Add the hidden field `email`, then on the Email question open the block menu (`⠿`), turn on Default answer, and choose the hidden field `email`. Publish the form. The address then shows in that question, and the buyer can change it before they submit.

### How the products are recognised

Put this metadata on the Stripe objects so live and test mode are unambiguous:

- Each Payment Link: metadata `package` = `bundle_early_bird`, `bundle`, or `single`
- Sibling price or product: metadata `sku` = `addon_sibling`
- Rush price or product: metadata `sku` = `addon_rush`
- Named sleigh price or product: metadata `sku` = `addon_sleigh`

If the metadata is missing, the route also recognises product names that contain “Sibling”, “Rush”, “sleigh”, “early bird”, “bundle”, or “single”, and the base prices £16.99, £19.99 and £14.99.

## Visit counts

Meta's pixel still loads only after Accept. Separately, the server counts openings of the pre-order page and groups them by `utm_source`, `utm_campaign` and `utm_content`. The count is a total for each trio. It does not store an IP address, a cookie, or any other personal data. A value that contains `@`, or characters that are not part of a short campaign name, is left blank rather than saved.

`GET /admin/visits` returns the totals as JSON. Set `VISITS_SECRET` to a long random string and send it as `Authorization: Bearer`, or as the `X-Visits-Secret` header. Do not put the secret in the query string. If `VISITS_SECRET` is unset, the route answers 503. A wrong secret answers 401. The secret is never written to the log.

Counts are kept in memory and, unless you pass `visitsFile: null` in code, written to `data/visit-counts.json`. On Railway set `VISITS_FILE` to a path on a volume if the totals should survive a new deploy. The file holds only the campaign names and the counts.

The same secret also protects the fuller funnel at `GET /admin/funnel`. That count is still aggregate only: no cookie, no IP address, and no personal data. A page view is recorded on the server when a person opens the UK pre-order page or `/us`. Prefetches are skipped. So are link-preview scanners, search crawlers, script clients, and requests with no user agent. A redirect from `/` to `/us` is not itself a view; the `/us` page is. Opening the order sheet is recorded by `POST /api/funnel` with `{ "event": "sheet_open" }`. The first time the pay buttons are shown in that open sheet is `{ "event": "order_tap" }`, once only, with the campaign labels from the page address. Changing package does not send another tap. The browser sends that with credentials omitted, so it does not attach cookies, and the server refuses the call from another site. Checkout starts are recorded when this server creates a Stripe Checkout Session or a PayPal order. Checkout completions are recorded once when a paid GBP order is confirmed, or when a paid USD PayPal order from `/us` is confirmed, on the success page, the capture call, or the provider webhook.

Each event is grouped by those campaign labels and by country. The country is a two-letter code from a local copy of the geo-IP database (`geoip-lite`). The server uses the first address in `X-Forwarded-For`, skipping a value that is not an IP address. If that header has none, it uses `X-Real-IP`, then the socket address. It looks the country up and drops the address. It does not call a geo-IP website, and it does not write the address to the count file or the log. `GB` is the UK. `XX` means the country could not be worked out. The posted body cannot set the country.

`total` is everyone, the same four numbers as before: `view`, `order_tap`, `checkout_start`, `checkout_complete`. `total_uk` is those four numbers for `GB` only. `countries` adds the four numbers up for each country. Counts saved before country was recorded have no country. They stay inside `total` and show as `XX`. They are not added to `total_uk`, so the UK figures start from the deploy of this change.

The country for a checkout completion is the one stored when checkout started: on the PayPal order record, or in the Stripe Checkout Session metadata, next to the campaign labels. A later capture, webhook, or success page keeps that country. A PayPal checkout start is counted when this server creates the order, and the completion is counted once, on the first successful capture or webhook. Each row also has `market`: `uk` for the UK page and `us` for `/us`. `markets.uk` and `markets.us` are those page totals. They do not change `total_uk` or `countries`.

The counts are written to `FUNNEL_FILE` when that is set. If it is not, and `VISITS_FILE` or `PAYPAL_ORDERS_FILE` is a path on a volume, the funnel file is saved in that same directory as `funnel-counts.json`. Otherwise it is `data/funnel-counts.json` on the container disk, which a Railway redeploy replaces, and the in-memory copy goes with it. Set `FUNNEL_FILE`, or one of those other two paths, on a volume if the totals should survive a new deploy. The completion guard is a hash in that same file, so a capture and a webhook still count as one after a restart.

`/order/pay` still sends the customer to the existing Payment Link when it cannot create a session (no secret key, or Stripe rejects the call). When `STRIPE_SECRET_KEY` can read Payment Links and create Checkout Sessions, `/order/pay` creates a session from that link's current prices and optional items, then redirects to it. The prices and products are the ones already on the Payment Link. A link whose currency is not GBP is left on the Payment Link, so a draft US checkout is not turned on. `success_url` is `https://santasaysmyname.com/order/continue?session_id={CHECKOUT_SESSION_ID}`. `cancel_url` is the order page on that same host, with the package and any siblings filled back in (`?package=…&siblings=…#checkout`). Campaign labels are included when they are safe short tokens. Set `PUBLIC_ORIGIN` only if the public site is not `https://santasaysmyname.com`. The restricted key needs Payment Links Read and Checkout Sessions Write, as well as the PaymentIntents Write it already uses to mark an order as counted once (`ssm_funnel`). A failed mark never stops the customer, and the secret is never written to the log.

## Workshop closed for 2026

After Christmas 2026 the public shop is hidden behind a holding page. `WORKSHOP_CLOSED` defaults to on, so `/`, `/us` and `/index.html` show “Santa's workshop is closed for 2026” and a 2027 early bird waitlist. The 2026 landing page, checkout scripts and payment code stay in the repo. They are not deleted.

These routes keep working while the workshop is closed:

- `/health` and `/healthz` for Railway health checks
- `/order/continue` so a 2026 customer can still finish the order form
- `/paypal/webhook` and `/stripe/webhook`
- PayPal capture for a payment that already started
- `/admin/visits`, `/admin/funnel` and `/admin/waitlist`
- `/privacy`, `/terms`, CSS, fonts and other static files

New checkouts are refused. `GET /order/pay` sends the visitor back to the closed homepage. `POST /api/paypal/orders` answers 403.

### Reopen the shop

On the Railway service, set:

```
WORKSHOP_CLOSED=false
```

Save. Railway restarts the service. The 2026 landing pages and checkout come back without a rebuild. Unset the variable, or set it to `true`, to close the shop again.

The old order-close clock in `public/js/checkout-choice.js` is unchanged. If you reopen after 19 December 2026, also move `ORDERS_CLOSE_AT` forward, otherwise checkout will still refuse new orders.

### View or export the 2027 waitlist

Each sign-up stores the email, optional first name, market (`uk` or `us`), country code, path and time. Duplicate emails are kept once.

Set `VISITS_SECRET` as for the other admin pages, then:

```
curl -H "Authorization: Bearer $VISITS_SECRET" https://santasaysmyname.com/admin/waitlist
```

A browser that asks for HTML gets a short table. Add `?format=csv` to download a spreadsheet.

The file is `WAITLIST_FILE` when that is set. If it is not, and `VISITS_FILE` or `PAYPAL_ORDERS_FILE` is a path on a volume, the waitlist is saved in that same directory as `waitlist-2027.json`. Otherwise it is `data/waitlist-2027.json` on the container disk, which a Railway redeploy replaces. Set `WAITLIST_FILE` on a volume if the list should survive a new deploy.

On a machine that can read the file:

```
npm run waitlist:export
npm run waitlist:export -- --json
```

## Run it locally

```bash
npm start
```

The server listens on `PORT` (default 3000). Open `http://localhost:3000`.

## Deploy on Railway

1. New Project
2. Deploy from GitHub repo
3. santa-preorder
4. Generate domain

Railway sees `package.json`, runs `npm start`, and injects `PORT`. No Dockerfile, Procfile or Railway config file is required.

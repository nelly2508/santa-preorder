"use strict";

// The UK landing-page test. A is the current page. B is the audit layout.
// This is separate from the film cookie (ssmn_variant, explainer or parents).
// Both pages keep the same hero and explainer films.
const COOKIE = "ssmn_page";
const MAX_AGE = 60 * 60 * 24 * 180;

const TRACEY_QUOTE = "The message from Santa for my granddaughter brought me to tears. Beautiful. Something she'll remember for years, and lovely to keep.";
const TRACEY_BY = "Tracey S., grandmother, ordered the £19.99 Magic bundle";

function normalisePage(value) {
  const name = String(value == null ? "" : value).trim().toLowerCase();
  if (name === "a" || name === "b") return name;
  return "";
}

// PAGE_B_SHARE is the share of new UK visitors who see B.
// 0 (the default) is preview only. 50 is a half split. 0.5 is the same half.
// 100 sends everyone to B. Anything else below 0 stays at 0.
function pageShare(value) {
  if (value == null || String(value).trim() === "") return 0;
  const n = Number(String(value).trim());
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n <= 1) return n;
  if (n >= 100) return 1;
  return n / 100;
}

// query a or b always wins, and is written so a preview sticks.
// An existing cookie sticks, including while the share is 0.
// assign false (bots, prefetch, and the US page) does not roll and does not
// write a cookie. Share 0 serves A and does not write a cookie, so turning
// the share up later still splits visitors who have not been assigned.
function resolvePage(options) {
  const source = options || {};
  const forced = normalisePage(source.query);
  if (forced) return { page: forced, write: source.assign !== false };
  const saved = normalisePage(source.cookie);
  if (saved) return { page: saved, write: source.assign !== false };
  if (source.assign === false) return { page: "a", write: false };
  const share = pageShare(source.share);
  if (share <= 0) return { page: "a", write: false };
  const roll = typeof source.random === "function" ? Number(source.random()) : Math.random();
  const page = Number.isFinite(roll) && roll < share ? "b" : "a";
  return { page, write: true };
}

function pageCookie(page, secure) {
  const name = normalisePage(page);
  if (!name) return "";
  const bits = [`${COOKIE}=${name}`, `Max-Age=${MAX_AGE}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (secure) bits.push("Secure");
  return bits.join("; ");
}

function reviewFigure(id, short) {
  const by = short ? "Tracey S." : TRACEY_BY;
  return `<figure class="parent-quote review-tracey" id="${id}"><p class="review-stars" aria-label="5 stars">★★★★★</p><blockquote><p>“${TRACEY_QUOTE}”</p></blockquote><figcaption>— ${by}</figcaption></figure>`;
}

function applyPageCopy(html, page) {
  let next = String(html || "");
  if (normalisePage(page) !== "b") return next;
  next = next.replace('<div id="hero-review"></div>', reviewFigure("hero-review", false));
  next = next.replace('<div id="pricing-review"></div>', reviewFigure("pricing-review", true));
  next = next.replace('<div id="sheet-review"></div>', reviewFigure("sheet-review", true));
  next = next.replace('id="see-example">See an example', 'id="see-example">Watch how it works (1 min)');
  next = next.replace(
    '<span class="fold-sound-label">Tap for sound</span>',
    '<span class="fold-sound-label">🔊 Hear Santa say a name</span>'
  );
  next = next.replace(
    'id="hero-sound" aria-controls="hear-santa" aria-pressed="false" aria-label="Turn the sound on"',
    'id="hero-sound" aria-controls="hear-santa" aria-pressed="false" aria-label="Hear Santa say a name"'
  );
  next = next.replace(
    'id="pay-label" hidden>Pay with PayPal or card',
    'id="pay-label">Pay with PayPal or card — no PayPal account needed'
  );
  next = next.replace(
    '<p class="promise-line"><a href="#promise">Nice List Promise</a>: love it or your money back.</p>',
    '<p class="promise-line"><a href="#promise">Love it or your money back — wrong name remade free within 24 hours.</a></p>'
  );
  return next;
}

module.exports = {
  COOKIE,
  MAX_AGE,
  TRACEY_QUOTE,
  TRACEY_BY,
  normalisePage,
  pageShare,
  resolvePage,
  pageCookie,
  reviewFigure,
  applyPageCopy,
};

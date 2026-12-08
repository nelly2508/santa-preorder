"use strict";

// The UK landing page is the audit layout (formerly B). The A/B test is over.
// This is separate from the film cookie (ssmn_variant, explainer or parents).
const COOKIE = "ssmn_page";

const TRACEY_QUOTE = "The message from Santa for my granddaughter brought me to tears. Beautiful. Something she'll remember for years, and lovely to keep.";
const TRACEY_BY = "Tracey S., grandmother, ordered the £19.99 Magic bundle";

function normalisePage(value) {
  const name = String(value == null ? "" : value).trim().toLowerCase();
  if (name === "a" || name === "b") return name;
  return "";
}

// The test is finished. Every UK visitor gets B, including a saved A cookie,
// ?variant=a, and crawlers. Nothing is written except a deletion of the old
// ssmn_page cookie.
function resolvePage() {
  return { page: "b", write: false };
}

function clearPageCookie(secure) {
  const bits = [`${COOKIE}=`, "Max-Age=0", "Path=/", "HttpOnly", "SameSite=Lax"];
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
    'id="pay-label" hidden>No PayPal account required'
  );
  next = next.replace(
    '<p class="promise-line"><a href="#promise">Nice List Promise</a>: love it or your money back.</p>',
    '<p class="promise-line"><a href="#promise">Love it or your money back — wrong name remade free within 24 hours.</a></p>'
  );
  return next;
}

module.exports = {
  COOKIE,
  TRACEY_QUOTE,
  TRACEY_BY,
  normalisePage,
  resolvePage,
  clearPageCookie,
  reviewFigure,
  applyPageCopy,
};

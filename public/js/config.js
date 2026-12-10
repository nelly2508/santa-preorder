/* =============================================================================
   Santa Says My Name — prices and, when PAYMENT_PROVIDER=stripe, checkout links
   -----------------------------------------------------------------------------
   Live payments use PayPal on the order page. These Payment Links are the
   Stripe fallback only. Sibling and named sleigh stay as optional items
   inside a Stripe checkout. Rush is not an optional add-on.

   Optional items
   - Sibling £11.99 per extra child, up to 4 siblings: on every Payment Link.
   - Named sleigh video £4.99, voice only: on the single-video links only.
     Both Magic bundles already include the named sleigh clip.

   Payment Links (live)
   1. magicBundleEarlyBird — Magic bundle early bird £16.99
      Optional items: Sibling.
   2. magicBundleFullPrice — Magic bundle £19.99
      Optional items: Sibling.
   3. singleVideo — Single video £14.99
      Optional items: Sibling, Named sleigh video.
   4. lateBundle — unused. The Christmas-week rise is cancelled.
      Optional items: Sibling.
   5. lateSingle — unused. The Christmas-week rise is cancelled.
      Optional items: Sibling, Named sleigh video.

   After-payment redirect, set on each Payment Link:
   https://santasaysmyname.com/order/continue?session_id={CHECKOUT_SESSION_ID}
   Stripe replaces {CHECKOUT_SESSION_ID}. The server reads the Checkout
   Session and sends the customer to Tally with order, children, rush, sleigh,
   package, and email when Stripe has one. See the README. Child details stay
   on Tally, never on the card page, and are deleted about 90 days after delivery.

   Early bird
   The £16.99 Black Friday price has ended. earlyBird is false, so the
   buttons use magicBundleFullPrice (£19.99). The single video is £14.99.
   The early price and earlyBirdEnds stay in this file so the old phase
   can still be checked.

   Late orders
   The Christmas-week rise is cancelled. lateOrders is false, so the
   Magic bundle stays £19.99 and the single video stays £14.99. The date
   in lateOrdersFrom is not followed, and ?asof= does not raise the price
   while lateOrders is false. Orders still close at 23:59 UK on Sat 19 Dec.

   Tally
   tallyOrderForm  — https://tally.so/r/Dq25LE
                     Hidden fields: order, children, rush, sleigh, package, email.
                     Preview link. The paid redirect fills them in.
   tallyFreeVideo  — removed from the page. The address is kept so an old
                     link in a sent email still resolves on Tally. The site
                     does not offer that video.
   ============================================================================= */
window.SANTA_CONFIG = {
  earlyBird: false,
  earlyBirdEnds: "2026-11-30T23:59:59+00:00",
  lateOrders: false,
  lateOrdersFrom: "2026-12-13T00:00:00Z",

  prices: {
    magicBundleFull: "£19.99",
    magicBundleEarly: "£16.99",
    magicBundleLate: "£24.98",
    singleVideo: "£14.99",
    singleVideoLate: "£19.98",
    sibling: "£11.99",
    rush: "£4.99",
    namedSleigh: "£4.99",
  },

  // United States page (/us). The standard prices convert as before:
  // Magic bundle £19.99 is magicBundleFull ($24.99), single video £14.99
  // is singleVideo ($19.99). The page does not rise on 13 December.
  usd: {
    magicBundleEarly: "$19.99",
    magicBundleFull: "$24.99",
    magicBundleLate: "$29.98",
    singleVideo: "$19.99",
    singleVideoLate: "$24.98",
    sibling: "$14.99",
    rush: "$4.99",
    namedSleigh: "$4.99",
  },

  stripe: {
    magicBundleEarlyBird: "https://buy.stripe.com/5kQaEYfzNeFI4gq1fD1wY00",
    magicBundleFullPrice: "https://buy.stripe.com/eVq5kE0ET2X0dR03nL1wY01",
    singleVideo: "https://buy.stripe.com/8x29AUdrFcxA28i6zX1wY02",
    lateBundle: "https://buy.stripe.com/4gMaEYevJfJM7sCf6t1wY03",
    lateSingle: "https://buy.stripe.com/dRmcN6aft69cfZ87E11wY04",
  },

  tallyAfterPayment: "https://santasaysmyname.com/order/continue?session_id={CHECKOUT_SESSION_ID}",

  tallyOrderForm: "https://tally.so/r/Dq25LE",
  tallyFreeVideo: "https://tally.so/r/aON07Z",

  // The full identity is shown only on /privacy and /terms.
  // Change the email here and it updates everywhere those pages use it.
  trader: {
    name: "Neil Carroll trading as Santa Says My Name",
    address: "Dunholme, Thornes Road, Wakefield WF2 8QN",
    identity: "Neil Carroll trading as Santa Says My Name, Dunholme, Thornes Road, Wakefield WF2 8QN",
    email: "hello@santasaysmyname.com",
  },
};

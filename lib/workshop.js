"use strict";

// Default on. Neil can reopen the 2026 shop, or open 2027, by setting
// WORKSHOP_CLOSED to false, 0, off or no. Unset means closed.
function workshopClosed(env) {
  const raw = env && env.WORKSHOP_CLOSED != null ? String(env.WORKSHOP_CLOSED).trim().toLowerCase() : "";
  if (!raw) return true;
  return !(raw === "0" || raw === "false" || raw === "off" || raw === "no" || raw === "open");
}

function isClosedLandingPath(pathname) {
  return pathname === "/"
    || pathname === "/index.html"
    || pathname === "/us"
    || pathname === "/us/"
    || pathname === "/closed"
    || pathname === "/closed/";
}

function closedMarket(pathname) {
  if (pathname === "/us" || pathname === "/us/") return "us";
  return "uk";
}

module.exports = {
  workshopClosed,
  isClosedLandingPath,
  closedMarket,
};

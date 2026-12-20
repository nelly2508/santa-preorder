"use strict";

const fs = require("fs");
const path = require("path");
const { createWaitlistStore } = require("../lib/waitlist");

function waitlistPath() {
  if (process.env.WAITLIST_FILE) return String(process.env.WAITLIST_FILE);
  const anchored = String(process.env.VISITS_FILE || process.env.PAYPAL_ORDERS_FILE || process.env.FUNNEL_FILE || "").trim();
  if (anchored.includes("/") || anchored.includes("\\")) {
    return path.join(path.dirname(anchored), "waitlist-2027.json");
  }
  return path.join(__dirname, "..", "data", "waitlist-2027.json");
}

async function main() {
  const filePath = waitlistPath();
  if (!fs.existsSync(filePath)) {
    console.error(`No waitlist file at ${filePath}`);
    process.exitCode = 1;
    return;
  }
  const store = createWaitlistStore(filePath);
  const data = await store.list();
  const format = process.argv.includes("--json") ? "json" : "csv";
  if (format === "json") {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    return;
  }
  process.stdout.write(store.toCsv(data));
}

main().catch((error) => {
  console.error(error && error.message ? error.message : "export failed");
  process.exitCode = 1;
});

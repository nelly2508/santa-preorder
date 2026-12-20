"use strict";

const fs = require("fs");
const path = require("path");

const MAX_ENTRIES = 20000;
const MAX_EMAIL = 254;
const MAX_NAME = 40;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function writeAtomic(filePath, body) {
  return new Promise((resolve) => {
    if (!filePath) {
      resolve();
      return;
    }
    fs.mkdir(path.dirname(filePath), { recursive: true }, (mkdirErr) => {
      if (mkdirErr) {
        resolve();
        return;
      }
      const tmp = `${filePath}.${process.pid}.tmp`;
      fs.writeFile(tmp, body, (writeErr) => {
        if (writeErr) {
          resolve();
          return;
        }
        fs.rename(tmp, filePath, () => resolve());
      });
    });
  });
}

function normaliseEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!email || email.length > MAX_EMAIL) return "";
  if (!EMAIL_RE.test(email)) return "";
  if (email.includes("..")) return "";
  return email;
}

function normaliseFirstName(value) {
  const raw = String(value || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!raw) return "";
  if (raw.includes("@")) return "";
  return raw.slice(0, MAX_NAME);
}

function normaliseMarket(value) {
  return value === "us" ? "us" : "uk";
}

function normalisePath(value) {
  const raw = String(value || "").trim();
  if (raw === "/us" || raw === "/us/") return "/us";
  if (raw === "/closed" || raw === "/closed/") return "/closed";
  return "/";
}

function normaliseCountry(value) {
  const code = String(value || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) return code;
  return "XX";
}

function csvEscape(value) {
  const text = String(value == null ? "" : value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function createWaitlistStore(filePath) {
  const records = new Map();
  let loaded = false;
  let chain = Promise.resolve();

  function exclusive(fn) {
    const run = chain.then(fn, fn);
    chain = run.then(() => {}, () => {});
    return run;
  }

  async function load() {
    if (loaded) return;
    loaded = true;
    if (!filePath) return;
    let raw = "";
    try {
      raw = fs.readFileSync(filePath, "utf8");
    } catch (error) {
      if (error && error.code !== "ENOENT") return;
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const list = parsed && Array.isArray(parsed.signups) ? parsed.signups : [];
      for (const row of list) {
        if (!row || typeof row !== "object") continue;
        const email = normaliseEmail(row.email);
        if (!email || records.has(email)) continue;
        records.set(email, {
          email,
          firstName: normaliseFirstName(row.firstName),
          market: normaliseMarket(row.market),
          country: normaliseCountry(row.country),
          path: normalisePath(row.path),
          createdAt: typeof row.createdAt === "string" ? row.createdAt : "",
        });
        if (records.size >= MAX_ENTRIES) break;
      }
    } catch {
      // A missing or unreadable file starts empty. The next save replaces it.
    }
  }

  function snapshot() {
    const signups = [...records.values()];
    return { total: signups.length, signups };
  }

  async function persist() {
    if (!filePath) return;
    await writeAtomic(filePath, JSON.stringify(snapshot(), null, 2));
  }

  async function add(entry) {
    return exclusive(async () => {
      await load();
      const email = normaliseEmail(entry && entry.email);
      if (!email) return { ok: false, error: "email" };
      if (records.has(email)) {
        return { ok: true, already: true, entry: { ...records.get(email) } };
      }
      if (records.size >= MAX_ENTRIES) return { ok: false, error: "full" };
      const row = {
        email,
        firstName: normaliseFirstName(entry && entry.firstName),
        market: normaliseMarket(entry && entry.market),
        country: normaliseCountry(entry && entry.country),
        path: normalisePath(entry && entry.path),
        createdAt: new Date().toISOString(),
      };
      records.set(email, row);
      await persist();
      return { ok: true, already: false, entry: { ...row } };
    });
  }

  async function list() {
    return exclusive(async () => {
      await load();
      return snapshot();
    });
  }

  function toCsv(data) {
    const rows = data && Array.isArray(data.signups) ? data.signups : [];
    const lines = ["email,firstName,market,country,path,createdAt"];
    for (const row of rows) {
      lines.push([
        csvEscape(row.email),
        csvEscape(row.firstName),
        csvEscape(row.market),
        csvEscape(row.country),
        csvEscape(row.path),
        csvEscape(row.createdAt),
      ].join(","));
    }
    return `${lines.join("\n")}\n`;
  }

  return { add, list, toCsv, snapshot };
}

module.exports = {
  createWaitlistStore,
  normaliseEmail,
  normaliseFirstName,
  normaliseMarket,
  normalisePath,
};

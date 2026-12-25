// Run from repository root. All page requests are intercepted, including provider tags.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright-core");
const esbuild = require("esbuild");
const app = "https://www.youtoo.tech";
const site = "https://review-ads.vercel.app";
const base = process.env.SPONSOR_TEST_BASE || "bb2573522b319f8b394072b11081a38d7b459dbd";
const old = path => execFileSync("git", ["show", base + ":" + path], { encoding: "utf8" });
const oldModule = path => import("data:text/javascript;base64," + Buffer.from(old(path)).toString("base64"));

async function run(browser, mode) {
  const before = mode === "baseline";
  const origin = mode === "fallback" ? "" : site;
  process.env.NEXT_PUBLIC_SPONSOR_ORIGIN = origin;
  const config = before ? await oldModule("next.config.mjs") : await import("../next.config.mjs?" + mode);
  const rules = await config.default.headers();
  const headers = list => Object.fromEntries(list.map(h => [h.key, h.value]));
  const mainHeaders = headers(rules[0].headers);
  const localHeaders = { ...mainHeaders, ...headers(rules[1].headers) };
  const dedicated = headers(JSON.parse(fs.readFileSync("sponsor-site/dist/vercel.json")).headers[0].headers);
  const path = "app/sponsor-frame/[slot]/route.js";
  const { GET } = before ? await oldModule(path) : await import("../" + path);
  const source = before ? old("components/Sponsors.js") : fs.readFileSync("components/Sponsors.js", "utf8");
  const bundle = esbuild.buildSync({
    stdin: { contents: source + `
      import {createRoot} from "react-dom/client";
      createRoot(document.getElementById("root")).render(<><SponsorSlot/><SponsoredOffers/></>);`,
      loader: "jsx", resolveDir: process.cwd() + "/components" },
    nodePaths: require.resolve.paths("react"), bundle: true, write: false, jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SPONSOR_ORIGIN": JSON.stringify(origin) },
  }).outputFiles[0].text;
  const context = await browser.newContext({});
  const page = await context.newPage();
  if (mode === "blocked") {
    const session = await context.newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCookieControls", {
      enableThirdPartyCookieRestriction: true,
      disableThirdPartyCookieMetadata: true,
      disableThirdPartyCookieHeuristics: true,
    });
  }
  page.setDefaultTimeout(5000);
  const errors = [], tags = [], unexpected = [];
  page.on("pageerror", e => errors.push(e.name + ": " + e.message));
  await context.route("**/*", async route => {
    const u = new URL(route.request().url());
    const send = (body, headers = {}, contentType = "text/html") => route.fulfill({ body, headers, contentType });
    if (u.origin === app && u.pathname === "/") return send('<div id="root"></div><script src="/test.js"></script>', mainHeaders);
    if (u.origin === app && u.pathname === "/test.js") return send(bundle, {}, "application/javascript");
    if (u.origin === app && u.pathname.startsWith("/sponsor-frame/")) {
      const res = await GET(null, { params: { slot: u.pathname.split("/").pop() } });
      return route.fulfill({ status: res.status, body: await res.text(), headers: localHeaders, contentType: "text/html" });
    }
    if (u.origin === site && /^\/(728x90|offers|native)\.html$/.test(u.pathname)) {
      return send(fs.readFileSync("sponsor-site/dist" + u.pathname), dedicated);
    }
    if (["bicea.org", "afders.org"].includes(u.hostname)) {
      const tag = u.pathname.split("/")[1];
      tags.push(tag);
      // Mimic only the reported API operations, never fetch or execute live ads.
      const js = tag === "22" ? `"use strict";
        const opts = window.atOptions;
        delete window.atOptions;
        document.body.append("banner " + opts.width);
      ` : tag === "21" ? `
        void document.cookie;
        document.cookie = "fixture=1; SameSite=None; Secure";
        document.querySelector("[id^=container-]").textContent =
          "native " + (document.cookie.includes("fixture=1") ? "stored" : "blocked");
      ` : "";
      return send(js, {}, "application/javascript");
    }
    unexpected.push(u.href);
    return route.abort();
  });
  try {
    await page.goto(app);
    if (before) {
      if (errors.length < 2) await page.waitForEvent("pageerror", { predicate: () => errors.length >= 2, timeout: 2000 }).catch(() => {});
      assert(errors.some(e => /Cannot delete property 'atOptions'/.test(e)), errors.join("\n"));
      assert(errors.some(e => /SecurityError.*read.*cookie/.test(e)), errors.join("\n"));
      console.log(mode, errors);
    } else {
      await page.frameLocator("iframe").first().getByText("banner 728").waitFor();
      if (!origin) {
        assert.equal(await page.locator("iframe").count(), 1);
        assert.equal(await page.locator("button").count(), 0);
      } else {
        const native = page.frameLocator("iframe").nth(1);
        await native.getByText(/^native /).waitFor();
        const result = await native.locator("body").innerText();
        console.log(mode, result);
        if (mode === "blocked") assert.equal(result, "native blocked");
        assert.deepEqual([...tags].sort(), ["21","22"]);
        for (const f of page.frames().slice(1)) {
          assert.equal(await f.evaluate(() => {
            try { return parent.document.title; } catch (e) { return e.name; }
          }), "SecurityError");
        }
        await page.getByRole("button").click();
        await page.waitForSelector('iframe[src$="/offers.html"]');
        await native.getByText(/^native /).waitFor();
        await page.waitForFunction(() => document.querySelector("button").ariaPressed === "true");
        await page.getByRole("button").click();
        await page.waitForSelector('iframe[src$="/native.html"]');
        await native.getByText(/^native /).waitFor();
        for (const tag of ["14", "1"]) assert.equal(tags.filter(t => t === tag).length, 1);
      }
      assert.deepEqual(errors, []);
    }
    assert.deepEqual(unexpected, []);
    console.log("PASS", mode, tags);
  } finally { await context.close(); }
}

(async () => {
  await import("./build.mjs");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    console.log("Chrome", browser.version());
    for (const mode of ["baseline", "fallback", "dedicated", "blocked"]) await run(browser, mode);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GET } from "../app/sponsor-frame/[slot]/route.js";
import { adPolicy, frameProps, parents, siteOrigin } from "./policy.mjs";
import { renderSlot, slots } from "./slots.mjs";
import "./build.mjs";

const site = "https://review-ads.vercel.app";
const parent = parents[0];
for (const bad of [parent, "https://ads.youtoo.tech", "http://demo.vercel.app",
  site + "/", site + ":443", site + " https:", site + ".invalid", "https://x@y.vercel.app"]) {
  assert.throws(() => siteOrigin(bad));
}
assert.equal(siteOrigin(undefined), "");
assert.equal(siteOrigin(site), site);
assert.equal(frameProps("native", parent, ""), null);
assert.equal(frameProps("offers", site, site), null);
assert.equal(frameProps("native", "https://preview.vercel.app", site), null);
assert.doesNotMatch(adPolicy(false), /allow-same-origin/);
assert.match(adPolicy(true), /frame-ancestors https:\/\/www.youtoo.tech https:\/\/youtoo.tech;/);
assert.equal(slots.length, 8);
for (const slot of [...slots, "constructor", "../offers"]) {
  const res = await GET(null, { params: Promise.resolve({ slot }) });
  if (!slots.includes(slot)) {
    assert.equal(res.status, 404);
    assert.equal(renderSlot(slot), null);
    continue;
  }
  const html = readFileSync(new URL("./dist/" + slot + ".html", import.meta.url), "utf8");
  assert.equal(html, renderSlot(slot));
  assert.equal(html.includes("afders.org/1/"), slot === "offers");
  assert.equal(html.includes("bicea.org/14/"), slot === "offers");
  if (!slot.includes("x")) {
    assert.equal(res.status, 404);
    continue;
  }
  assert.equal(await res.text(), html);
  const fallback = frameProps(slot, parent, "");
  assert.doesNotMatch(fallback.sandbox, /allow-same-origin/);
  const options = JSON.parse(html.match(/window\.atOptions = (.+?)<\/script>/)[1]);
  assert.equal(options.width + "x" + options.height, slot);
  assert.ok(html.includes("https://bicea.org/22/" + options.key));
}
process.env.NEXT_PUBLIC_SPONSOR_ORIGIN = site;
const rules = await (await import("../next.config.mjs")).default.headers();
const csp = rules[0].headers.find(h => h.key === "Content-Security-Policy").value;
assert.equal(csp.split("; ").filter(d => d.includes(site)).length, 1);
assert.ok(csp.split("; ").find(d => d.startsWith("frame-src ")).endsWith(" " + site));
assert.doesNotMatch(csp, /afders|bicea/);
assert.equal(rules[1].headers[0].value, adPolicy(false));
console.log("PASS: 8 generated slots, fallback routes, origin validation, CSP, offer gating");

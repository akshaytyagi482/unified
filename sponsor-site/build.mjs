import { mkdir, writeFile } from "node:fs/promises";
import { renderSlot, slots } from "./slots.mjs";
import { adPolicy } from "./policy.mjs";

// Publish ONLY this generated directory as a separate static project.
const out = new URL("./dist/", import.meta.url);
await mkdir(out, { recursive: true });
for (const slot of slots) {
  await writeFile(new URL(slot + ".html", out), renderSlot(slot));
}
const headers = {
  "Content-Security-Policy": adPolicy(true),
  "Referrer-Policy": "origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Content-Type-Options": "nosniff",
};
await writeFile(new URL("vercel.json", out), JSON.stringify({
  framework: null,
  headers: [{ source: "/(.*)", headers: Object.entries(headers).map(([key, value]) => ({ key, value })) }],
}, null, 2));

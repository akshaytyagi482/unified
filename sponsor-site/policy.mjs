export const parents = ["https://www.youtoo.tech", "https://youtoo.tech"];
export const opaque = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
export const isolated = opaque + " allow-same-origin";

// Accept a single dedicated static Vercel site, never an app subdomain,
// wildcard, arbitrary CSP token, port, userinfo, or redirect path.
export function siteOrigin(value) {
  if (!value) return "";
  if (!/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.vercel\.app$/.test(value)) {
    throw new Error("NEXT_PUBLIC_SPONSOR_ORIGIN must be a dedicated https://<project>.vercel.app origin");
  }
  return value;
}

export function frameProps(slot, parent, site) {
  if (site && parents.includes(parent) && siteOrigin(site) !== parent) {
    return { src: site + "/" + slot + ".html", sandbox: isolated };
  }
  if (slot === "native" || slot === "offers") return null;
  return { src: "/sponsor-frame/" + slot, sandbox: opaque };
}

export function adPolicy(dedicated) {
  return [
    "sandbox " + (dedicated ? isolated : opaque),
    "default-src 'none'",
    "script-src 'unsafe-inline' https://bicea.org" + (dedicated ? " https://afders.org" : ""),
    "style-src 'unsafe-inline' https:",
    "img-src data: https:",
    "font-src data: https:",
    "connect-src https:",
    "frame-src https:",
    "frame-ancestors " + (dedicated ? parents.join(" ") : "'self'"),
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

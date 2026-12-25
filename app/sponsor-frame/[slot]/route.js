const banners = {
  "160x300": "9f36b2e7230d81f96b19ba4ed8cb6b41",
  "160x600": "57e8d957b94bf04dc8eac8ebad5012f6",
  "300x250": "7e6a239e2ee57312d5f007a977f97080",
  "320x50": "e9febd9f72601c4d4f8a213b78896d3a",
  "468x60": "2490f92c7c78325458daf01e85301ce6",
  "728x90": "bbc77f0da20dc906058ad38e900fb76b",
};
const nativeKey = "f014ea9b1008fd254b35eef82f84c957";

// Give each synchronous tag its own document and atOptions global.
export async function GET(request, { params }) {
  const { slot } = await params;
  let html;
  if (Object.hasOwn(banners, slot)) {
    const key = banners[slot];
    const [width, height] = slot.split("x").map(Number);
    html = `<script>var atOptions = ${JSON.stringify({ key, format: "iframe", height, width, params: {} })}</script>
      <script data-cfasync="false" src="https://bicea.org/22/${key}"></script>`;
  } else if (slot === "native" || slot === "offers") {
    html = `<div id="container-${nativeKey}"></div>
      <script async fetchpriority="high" data-cfasync="false" src="https://bicea.org/21/${nativeKey}"></script>`;
    if (slot === "offers") {
      html += `<script data-cfasync="false" src="https://afders.org/1/e7dc204c05b09859ce4dedc5c54e83df"></script>
        <script data-cfasync="false" src="https://bicea.org/14/3dcc3afaaa877b031e06f1408ee3b940"></script>`;
    }
  } else {
    return new Response(null, { status: 404 });
  }

  return new Response(`<!doctype html><meta charset="utf-8"><title>Advertisement</title>
    <style>body{margin:0}iframe{display:block;border:0}</style><body>${html}</body>`, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

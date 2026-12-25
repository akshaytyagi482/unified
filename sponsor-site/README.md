# Sponsor rendering review

Based on akshaytyagi482/unified bb2573522b319f8b394072b11081a38d7b459dbd.

## Deployment boundary

The banner global is now an ordinary window property. A classic script's global
var declaration prevented strict deletion. Both iframe sandbox and response CSP
made the old documents opaque, so even reading document.cookie could throw.
Chrome blocking third-party cookies is a separate condition.

With no configuration, only banners use the opaque app route. Native and extra
offers are unavailable and their old app routes return 404. The labeled
Smartlink remains. Banners that also require storage may still need the site.
On previews and unrecognized parents the same fallback applies.

For a future approved rollout, build with node sponsor-site/build.mjs in a
clean checkout. Publish ONLY sponsor-site/dist as a separate static Vercel
project with its generated vercel.json. Use a stable, dedicated project URL
without a redirect. Never use the app project, a shared login domain, a
preview containing app code, or an origin with secrets, cookies or other
trusted content. Keep ownership of this hostname while any app build uses it.
No new service is created by the patch.

Set NEXT_PUBLIC_SPONSOR_ORIGIN to that project's exact HTTPS origin
(https://<project>.vercel.app without a trailing slash) at YouToo build time.
Rebuild YouToo. Only the two production parents can select it. The site CSP
and HTML sandbox grant same-origin privileges there, never on the app route.
Provider JS may use that site's permitted storage and share it across its
slots. Third-party cookie restrictions still apply. Existing popup permissions
are retained for ad links. The offer toggle gates loading the two extra tags,
not all behavior of external scripts. Turning it off replaces the document,
but cannot revoke previously opened windows or erase stored data.

## Checks before rollout

Run from the project root with Node 22.12+ and installed app dependencies.
The browser check additionally uses playwright-core, esbuild and local Chrome.
Use a disposable checkout with those dependencies and the base commit present.

    node sponsor-site/check.mjs
    node sponsor-site/chrome.cjs

Both commands generate ignored dist files. The browser harness uses real
React components, mocked providers and intercepted origins. There is no live
ad traffic. It runs baseline, fallback, configured and cookie-blocked cases.

After approval, verify the served headers, inspect browser console and network
for secondary script CSP violations, redirects and failed creative requests,
and confirm actual visible creatives and dimensions in signed-out regular
and private Chrome. Verify Adsterra accepts the separate rendering hostname
for the existing placement keys. A successful loader response alone does
not establish delivery. Do not broaden the script allowlist without evidence.
For rollback, remove the build variable and rebuild before retiring the site.

# Anti-Slop audit 003 follow-up: YouToo website

Implementation completed: 2026-11-04  
Scope: Implementation of the approved findings from `audit-003-2026-11-03.md`, plus OpenSEO-informed landing-page edits. The homepage “Recommended for you” finding (R-38 item 3) was excluded by the owner and left unchanged.

## Implemented

1. **R-02: Copy and encoding.** Replaced authored em dashes in app and component source with readable punctuation and repaired mojibake strings in the watch guide and shared styles.
2. **R-17/R-38: Illustrative social previews.** Replaced invented live labels, viewer counts, timestamps, names, and chat with clearly marked example content on the welcome, YouTube watch-party, and Watch2Gether-alternative pages.
3. **R-25: Text contrast.** Raised midnight `--brand` to `#a47cff`, set its ink to `#1a102e`, and lightened both themes’ `--muted-2`. Calculated contrast on the midnight panel: brand 5.89:1, muted-2 7.46:1. Gold theme: muted-2 7.13:1 on its panel and 7.62:1 on its page background. The brand button ink remains dark for readable button text.
4. **R-32: Keyboard focus.** Added a shared `:focus-visible` outline for links, buttons, inputs, textareas, selects, and tabindex controls.
5. **R-39: Field labels.** Added visible labels to the placeholder-only search, message, party, comment, community, bounty, profile, and video-submission fields reviewed in the audit. Existing visible labels in sign-in, sign-up, and feedback were retained.
6. **R-03: Touch targets.** Raised the homepage carousel labels and demo-room reaction controls to 44px square.
7. **R-04: Decorative icons.** Removed sparkle icons from the welcome, watch-party, and competitor landing-page headings and used feature-specific icons.
8. **R-15/R-16: Copy and CTAs.** Replaced broad claims and repeated generic calls to action with descriptions of room links, shared playback, chat, public parties, and browser joining.
9. **R-05: Landing-page differentiation.** Reworked the watch-party page around shared playback behavior, the how-to page around troubleshooting and comparison, and alternative pages around their respective searcher decisions. Added contextual links between the product overview and step-by-step guide.
10. **OpenSEO crawl issue: multiple homepage H1s.** The carousel keeps one H1 and uses H2s for its other slides. The `/page.js` “Recommended for you” section was not edited.

## OpenSEO evidence used

- Connected project: `youtoo.tech`, default market US / English.
- Search Console, Oct 4–31, 2026: `/welcome` had 6,205 impressions, 11 clicks, 0.18% CTR, and average position 5.5. The homepage had 1,381 impressions, 5 clicks, 0.36% CTR, and average position 6.1.
- Search Console’s visible query sample was mostly brand and spelling variants. `youtube together` had 5 impressions for `/welcome` at average position 19.6. This is too little evidence to justify stuffing broad keyword variants into copy.
- Live US desktop SERPs, checked Nov 3, 2026: YouToo did not appear in the first 20 organic results for `watch youtube together` or `youtube watch party`. The first query showed a mix of an app, a question, videos, guides, and watch-together tools. The second showed a watch-party tool, a question, and competitor/product results. The pages now lead with direct room instructions, joining requirements, and playback behavior.
- Teleparty comparison claims link to Teleparty’s official YouTube and support pages. The displayed comparison is dated Nov 3, 2026.
- GA4 is not connected, so no organic landing-page engagement or conversion claims were available. Keyword discovery was not run: one seed costs about 54 credits and the account had 12 before the two SERP checks. OpenSEO showed 2 credits remaining afterward.

## Verification limits

No test suite or production build was run in this implementation turn. The earlier local production build attempt in the audit record failed with an `EPERM` error while Next.js created `.next` output. The Search Console and SERP observations predate deployment of these source changes; they are a baseline, not evidence of impact.

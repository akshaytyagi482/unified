# PostHog post-wizard report

The wizard completed a Next.js App Router integration with browser and server PostHog SDKs. Browser analytics initializes through `instrumentation-client.js` using environment variables, preserves default autocapture and session recording, identifies authenticated users on login and returning visits, and resets identity on logout. Server-side route handlers use `posthog-node` with immediate flushing for durable business-operation events. PostHog exception capture was added to the global error boundary.

| Event name | Description | File(s) |
| --- | --- | --- |
| `user_signed_in` | Successful handle/password sign-in after browser identification. | `components/LoginForm.js` |
| `user_signed_up` | Successful handle/password sign-up after browser identification. | `components/LoginForm.js` |
| `user_authenticated` | Successful server authentication through handle/password or Google OAuth. | `app/api/auth/login/route.js`, `app/api/auth/google/callback/route.js` |
| `user_registered` | Successful account creation with authentication method and invitation context. | `app/api/auth/register/route.js` |
| `video_added` | A signed-in user adds a YouTube video link, classified by category. | `app/api/videos/route.js` |
| `channel_subscription_toggled` | A signed-in user subscribes or unsubscribes from a channel. | `app/api/subscribe/route.js` |
| `watch_party_started` | A viewer starts a watch party with visibility and authentication context. | `components/WatchPlayer.js` |
| `video_reaction_added` | A viewer adds an emoji reaction at a video timestamp. | `components/WatchPlayer.js` |
| `feedback_submitted` | Feedback is successfully submitted, classified by kind. | `app/api/feedback/route.js` |

## Next steps

- [Analytics basics (wizard) dashboard](https://us.posthog.com/project/514554/dashboard/1856224)
- [New registrations (wizard)](https://us.posthog.com/project/514554/insights/iCdlYGVs)
- [Video additions by category (wizard)](https://us.posthog.com/project/514554/insights/FFETMohi)
- [Channel subscription changes (wizard)](https://us.posthog.com/project/514554/insights/Cnk2oqqM)
- [Watch party and reaction engagement (wizard)](https://us.posthog.com/project/514554/insights/ipoQsWFq)
- [Feedback submissions by kind (wizard)](https://us.posthog.com/project/514554/insights/THcz6S7s)

## Verify before merging

- [ ] Run a full production build (the wizard only verified the files it touched) and fix any lint or type errors introduced by the generated code.
- [ ] Run the test suite — call sites that were rewritten or instrumented may need updated mocks or fixtures.
- [ ] Add `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST` to `.env.example` and any monorepo/bootstrap scripts so collaborators know what to set.
- [ ] Wire source-map upload (`posthog-cli sourcemap` or the bundler upload step) into CI so production stack traces de-minify.
- [ ] Confirm the returning-visitor path also calls `identify` — the navigation component now identifies an existing authenticated session.

### Agent skill

An agent skill folder remains under `.claude/skills/integration-nextjs-app-router` for future analytics work with up-to-date integration guidance.

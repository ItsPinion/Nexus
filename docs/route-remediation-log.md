# Nexus UI remediation log

| Field              | Value                                                                |
| ------------------ | -------------------------------------------------------------------- |
| Date               | 20 December 2026                                                     |
| Repository         | ItsPinion/Nexus                                                      |
| Verification build | Local web app at http://localhost:5190, API at http://localhost:3110 |
| Capture viewport   | 1440 × 1000 CSS pixels; full-page PNG screenshots                    |
| Browser            | Brave Chromium via Playwright                                        |
| Authentication     | Existing Clerk Development E2E test identity                         |

This log records the ordered fixes made after the 14-route UI audit. Each step has a post-change screenshot in [the remediation evidence directory](evidence/screenshots/route-remediation-2026-12-20/). The public README preview now uses the updated Overview screenshot.

## Executive summary

The changes address the audit's functional, usability and visual findings. The app now has a recoverable organization-task state, a branded 404, display-name chat search, a data-led Overview, a collapsible planner calendar, an SSO timeout recovery path, more specific authentication copy, distinct mock-provider markers, a useful profile ID copy action, a less promotional shared navigation shell, and more compact Analytics/Chat empty states.

## Step-by-step fixes

### Step 1 — Clerk organization task recovery

**Problem:** Sign-in could reach Clerk's organization-selection task even though this Nexus instance is configured for personal workspaces and Clerk Organizations is not enabled.

**Change:** Replaced the unsupported provider widget with an explanatory Nexus screen. It explains the configuration boundary and offers a sign-out-and-return-to-sign-in action through the existing Clerk logout method. It does not skip a required identity task or create an organization.

**Verification:** The recovery heading and sign-out action rendered on the organization-task route.

**Screenshot:** [step-01-organization-task-recovery.png](evidence/screenshots/route-remediation-2026-12-20/step-01-organization-task-recovery.png)

**Boundary:** This makes the personal-workspace configuration recoverable. If Nexus later supports organizations, Clerk Organizations must be configured deliberately.

### Step 2 — Branded 404

**Problem:** The wildcard route displayed unstyled text at the top-left with no app identity or prominent recovery action.

**Change:** Added a centered Nexus-branded panel with a clear explanation, primary Overview action and secondary sign-in link.

**Verification:** The browser reached the new 404 heading and confirmed the Overview action was visible.

**Screenshot:** [step-02-branded-404.png](evidence/screenshots/route-remediation-2026-12-20/step-02-branded-404.png)

### Step 3 — Searchable chat participants

**Problem:** Creating a conversation required users to locate and paste participant UUIDs from Profile settings.

**Change:** Added an authenticated API people-directory route. It requires a 2–80 character query, searches display names only, excludes the requesting user, limits results to 20, and returns only IDs and display names—never email addresses. The chat dialog now searches by display name, supports selected-person chips, one person for direct chats and multiple people for groups. The inbox empty state also opens the new picker directly.

**Verification:** The isolated PostgreSQL/API suite tested the positive and negative endpoint behavior. Unauthenticated access is rejected, short queries are rejected, the current user is excluded, and the response contains only ID/display name. The current browser test workspace contains only the signed-in E2E identity, so the UI correctly displays a no-match message. No conversation was created and no message was sent.

**Screenshots:**

- [step-03-chat-empty-state.png](evidence/screenshots/route-remediation-2026-12-20/step-03-chat-empty-state.png)
- [step-03-chat-people-search.png](evidence/screenshots/route-remediation-2026-12-20/step-03-chat-people-search.png)

**Boundary:** The full browser selection/create journey still needs a second legitimate test identity. The positive directory result is covered by the isolated two-user API integration test.

### Step 4 — Data-led Overview

**Problem:** The Overview was dominated by an orbital promotional hero, generic slogans and navigation cards; actual workspace activity was not visible.

**Change:** Replaced the hero with live summary tiles sourced from the current user's API data: saved drafts, planned posts, connected demo profiles and queued jobs. Rewrote feature descriptions around real Nexus workflows. Removed decorative orbital art and numbered decoration. Neutralized card surfaces and removed radial glow effects.

**Verification:** All four summary cards rendered. A computed-style check confirmed the cards use a neutral background and the decorative pseudo-element is disabled. Values are sourced from the workspace APIs, not hard-coded.

**Screenshot:** [step-04-overview-activity.png](evidence/screenshots/route-remediation-2026-12-20/step-04-overview-activity.png)

### Step 5 — Planner length and duplicate action

**Problem:** The full month grid was expanded by default and the header's New draft action duplicated the form immediately below.

**Change:** Removed the duplicate header action. The month grid is now collapsed by default, with a Show month / Hide month toggle and a short explanation of the planned-item state.

**Verification:** Browser interaction confirmed that both expanded and collapsed states work. The final screenshot shows the collapsed calendar and a settled empty draft list.

**Screenshot:** [step-05-planner-collapsed.png](evidence/screenshots/route-remediation-2026-12-20/step-05-planner-collapsed.png)

### Step 6 — SSO callback timeout recovery

**Problem:** A callback opened without a complete provider response could remain on the spinner indefinitely.

**Change:** Added a 20-second timeout. If Clerk has not completed the callback, Nexus shows an interrupted-sign-in explanation and a Return to sign in action. Normal Clerk callback navigation remains unchanged.

**Verification:** Direct navigation without OAuth callback parameters reached the timeout state and displayed the recovery link after the deadline.

**Screenshot:** [step-06-sso-callback-recovery.png](evidence/screenshots/route-remediation-2026-12-20/step-06-sso-callback-recovery.png)

**Boundary:** This verifies the incomplete-callback recovery path, not a full Google OAuth round trip with an actual provider response.

### Step 7 — Authentication copy and recovery layout

**Problem:** Login, registration and password recovery repeated the same generic promotional panel. The one-field recovery task consumed half the viewport with marketing content.

**Change:** Replaced broad slogans with concrete references to Nexus drafts, planning dates and team conversations. Removed the marketing panel from password recovery and centered that form. Reduced gradient emphasis on the shared authentication visual.

**Verification:** Login and registration forms rendered after Clerk initialization. Password recovery rendered without the marketing panel.

**Screenshots:**

- [step-07-login.png](evidence/screenshots/route-remediation-2026-12-20/step-07-login.png)
- [step-07-register.png](evidence/screenshots/route-remediation-2026-12-20/step-07-register.png)
- [step-07-reset-password.png](evidence/screenshots/route-remediation-2026-12-20/step-07-reset-password.png)

**Boundary:** Screenshots cover initial forms. Sign-up email verification and password-reset code submission were not exercised in this read-only visual pass.

### Step 8 — Distinct mock social providers

**Problem:** Every mock provider used the same globe icon, and the available-profile directory sat below a large connected-empty state.

**Change:** Added distinct IG, YT and X text marks with accessible demo-provider labels. When there are no connected profiles, the available directory is shown before the empty connected section. Sandbox and disabled-capability disclosures remain visible.

**Verification:** The screenshot shows three visually distinct mock-provider marks and the available profiles before the connected-empty state.

**Screenshot:** [step-08-social-accounts.png](evidence/screenshots/route-remediation-2026-12-20/step-08-social-accounts.png)

**Boundary:** These are simulated identities. No third-party OAuth, live metrics or publishing was added.

### Step 9 — Profile identity and account ID utility

**Problem:** The profile card repeated the orbital cover decoration and showed an account UUID without a copy action.

**Change:** Replaced the orbital art with a simple Personal workspace label. Added a Copy button and Copied/Copy failed feedback, including a fallback for restricted clipboard contexts.

**Verification:** One browser interaction confirmed Copied feedback and verified that clipboard contents exactly matched the account ID. A later headless retry was intermittent, so the evidence includes both the successful copy-state screenshot and a separate final layout screenshot.

**Screenshots:**

- [step-09-profile-copy-id.png](evidence/screenshots/route-remediation-2026-12-20/step-09-profile-copy-id.png)
- [step-09-profile-layout.png](evidence/screenshots/route-remediation-2026-12-20/step-09-profile-layout.png)

### Step 10 — Shared shell identity

**Problem:** The sidebar repeated generic promotional copy, and the sparkle logo reinforced the same AI-template motif used throughout the original UI.

**Change:** Replaced the sparkle with an N lettermark, changed the descriptor to Social workspace, removed the repeat sidebar promo card and switched key eyebrow labels to normal title case.

**Verification:** The screenshot shows the N lettermark, new descriptor and absence of the promo card.

**Screenshot:** [step-10-shared-shell-branding.png](evidence/screenshots/route-remediation-2026-12-20/step-10-shared-shell-branding.png)

### Step 11 — Analytics empty state

**Problem:** The zero-profile Analytics route had a tall empty panel and did not clearly say what the user would get by connecting a demo profile.

**Change:** Reduced the empty panel's height and icon emphasis. The new heading says “Connect a demo profile to see sample metrics,” the description explains that values are deterministic demo snapshots, and the action is “Browse demo profiles.”

**Verification:** Browser reached the new heading and captured the shorter Analytics screen.

**Screenshot:** [step-11-analytics-empty-state.png](evidence/screenshots/route-remediation-2026-12-20/step-11-analytics-empty-state.png)

### Step 12 — First-use chat state and remaining glow reduction

**Problem:** The empty chat thread still used the shared sparkle placeholder, and Overview feature cards retained radial glow treatments.

**Change:** Replaced the chat pane placeholder with a neutral message icon, clearer first-use instructions and a Find a teammate action. Removed radial card glow effects and made the Overview support cards neutral.

**Verification:** Browser confirmed the Find a teammate button is visible. The people-search dialog opens from this action, and the no-match state explains that only registered Nexus users appear. Computed styles confirmed the Overview glow pseudo-element is disabled.

**Screenshots:**

- [step-03-chat-empty-state.png](evidence/screenshots/route-remediation-2026-12-20/step-03-chat-empty-state.png)
- [step-04-overview-activity.png](evidence/screenshots/route-remediation-2026-12-20/step-04-overview-activity.png)

## Additional issue found during verification — favicon

Chromium was implicitly requesting /favicon.ico and logging a console 404 even though an SVG favicon had been declared. Added both SVG and ICO Nexus lettermarks. The ICO now returns HTTP 200 with image/x-icon content type. A fresh browser diagnostic recorded no failed responses and no console errors after the ICO addition. Clerk's Development-key warning is expected for this demo environment.

## Verification summary

| Check                                   | Result                                                                                  |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| Isolated PostgreSQL/API Phase 2 harness | 20/20 gates passed                                                                      |
| API/database integration tests          | 44/44 passed, including the directory authorization/privacy test                        |
| Workspace TypeScript type-check         | Passed after final route changes                                                        |
| Production build                        | Passed for web, API, DB and shared packages; existing Vite large-chunk advisory remains |
| Changed-file Prettier check             | Passed                                                                                  |
| git diff --check                        | Passed                                                                                  |
| Targeted route screenshots              | Captured at 1440px desktop width                                                        |
| Final local route HTTP checks           | No failed HTTP responses in the targeted browser run                                    |
| Favicon                                 | HTTP 200                                                                                |
| Final browser console diagnostic        | No console errors after favicon ICO fix                                                 |

The Phase 2 harness used a fresh disposable PostgreSQL database and cleaned up its container, volume and network. The visual checks did not create a conversation, send a message, edit a profile, create a draft or connect a social account.

## Remaining verification boundaries

1. The active chat browser identity has no second registered teammate. The UI correctly shows no matches; the positive two-user directory response is covered by the API integration test. Run the full browser search → select → create journey after a second controlled test user exists.
2. A full Google OAuth round trip with a provider response was not performed. The SSO timeout/recovery path was verified directly.
3. Clerk Organizations is not part of the current personal-workspace configuration. The task now has a safe recovery path; organization membership is not implemented.
4. The profile copy interaction succeeded in one browser run with exact clipboard equality; a later headless retry was intermittent.
5. This was a desktop visual pass. Repeat the capture matrix at 390px, 768px and 1024px before calling responsive review complete.
6. Social profiles, metrics and publishing remain demo/mocked features; no live provider integration was implied or added.

## Recommended remaining release checks

- Add a second controlled test identity and complete the browser chat search/create flow.
- Run real Google OAuth and pending Clerk MFA/reset session tasks with an approved test account.
- Repeat the screenshots at mobile and tablet widths.
- Continue treating the current Clerk Development instance as demonstration/testing only.

### Step 13 — Sharp-edge and oblique geometry

**Problem:** The visual system still used rounded corners across native CSS declarations and generated Tailwind/shadcn utility classes. This left cards, controls, dialogs, avatars, navigation and other interface elements visually inconsistent with a sharp-edged design direction.

**Change:** Added a central geometry override that sets every rendered element and pseudo-element to border-radius: 0. Replaced rounded card/control silhouettes with angular clipped polygons featuring diagonal cuts. Added slanted page-edge rules and skewed micro-label accents while keeping body text upright. Applied the treatment to cards, panels, dialogs, inputs, buttons, badges, navigation, avatars and the main workspace surfaces.

**Verification:** Playwright scanned all rendered DOM elements on Overview, Planner, Chat, Analytics, Social Accounts and Profile settings. It found zero elements with a non-zero computed border radius. The open New conversation dialog also measured 0px. Six desktop routes and three 390px mobile routes were captured; mobile document width equalled viewport width on all three. The browser run had zero failed HTTP responses and zero JavaScript page errors.

**Screenshots:**

- [sharp-overview.png](evidence/screenshots/route-remediation-2026-12-20/sharp-overview.png)
- [sharp-planner.png](evidence/screenshots/route-remediation-2026-12-20/sharp-planner.png)
- [sharp-chat.png](evidence/screenshots/route-remediation-2026-12-20/sharp-chat.png)
- [sharp-chat-dialog.png](evidence/screenshots/route-remediation-2026-12-20/sharp-chat-dialog.png)
- [sharp-analytics.png](evidence/screenshots/route-remediation-2026-12-20/sharp-analytics.png)
- [sharp-social-accounts.png](evidence/screenshots/route-remediation-2026-12-20/sharp-social-accounts.png)
- [sharp-profile.png](evidence/screenshots/route-remediation-2026-12-20/sharp-profile.png)
- [sharp-mobile-overview.png](evidence/screenshots/route-remediation-2026-12-20/sharp-mobile-overview.png)
- [sharp-mobile-planner.png](evidence/screenshots/route-remediation-2026-12-20/sharp-mobile-planner.png)
- [sharp-mobile-chat.png](evidence/screenshots/route-remediation-2026-12-20/sharp-mobile-chat.png)

**Verification data:** [sharp-edge-verification.json](evidence/screenshots/route-remediation-2026-12-20/sharp-edge-verification.json)

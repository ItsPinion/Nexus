# Phase 11 — Browser E2E test plan

## Purpose

Verify complete application journeys in real browsers against a disposable PostgreSQL database. Existing API/database tests do not prove that UI routing, refresh-cookie lifecycle, realtime client and backend operate together.

## Coverage

| Journey             | Assertions                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| Registration/login  | Account creation, authentication and workspace navigation                                                       |
| Session restoration | Refresh cookie restores session after reload                                                                    |
| Profile             | Self-profile update persists; protected identity fields remain read-only                                        |
| Sign-out            | Server session revoked; anonymous route redirects                                                               |
| Planner             | Create, edit, planned date, external image URL reference and delete                                             |
| Direct chat         | Authenticated Socket.IO conversation, message send and persistence                                              |
| Group chat          | Group creation, group message send and persistence                                                              |
| Realtime receipts   | Second browser context receives a message and causes delivery/read updates                                      |
| Social accounts     | Connect a deterministic demo identity and fetch fixture metrics                                                 |
| Analytics           | Fetch metrics across connected accounts and render metric details                                               |
| Responsive UI       | At 390x844, workspace, chat, planner and analytics have no horizontal page overflow; capture mobile screenshots |

## Browser projects

- Chromium-compatible local run uses Brave via PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.
- Firefox uses Playwright's managed Firefox build.
- CI can provision pinned browsers using the Playwright browser installer for Chromium and Firefox.

## Evidence

Screenshots use synthetic accounts and content only. The Chromium run captures desktop and 390x844 mobile screenshots for workspace, chat, planner and analytics in docs/evidence/screenshots/. Mobile captures assert that the document does not overflow horizontally. Traces, videos and screenshots are retained on failure. Never capture real user data, private messages, cookies or tokens.

## Execution

Run corepack pnpm test:phase11:e2e. The runner creates an isolated Docker Compose database, API and Vite server, then executes Chromium and Firefox journeys. It never resets or reuses the normal Nexus database volume. On this development machine, set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to the installed Brave binary.

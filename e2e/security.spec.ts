import { expect, test } from "@playwright/test";
import {
  primaryClerkCredentials,
  secondaryClerkCredentials,
  getClerkToken,
  signInWithClerk,
} from "./helpers";

const api = process.env.E2E_API_URL ?? "http://127.0.0.1:3000";
const origin = process.env.E2E_BASE_URL ?? "http://127.0.0.1:4173";

test("authorization boundaries prevent cross-user social-account access and reject untrusted origins", async ({
  page,
  request,
}) => {
  await signInWithClerk(page, primaryClerkCredentials);
  const ownerToken = await getClerkToken(page);
  const otherBrowserContext = await page.context().browser()!.newContext();
  const otherPage = await otherBrowserContext.newPage();
  const other = await signInWithClerk(otherPage, secondaryClerkCredentials);
  const otherToken = await getClerkToken(otherPage);

  const previousAccountsResponse = await request.get(
    `${api}/api/v1/social/accounts`,
    {
      headers: { authorization: `Bearer ${ownerToken}` },
    },
  );
  expect(previousAccountsResponse.status()).toBe(200);
  const previousAccounts = (await previousAccountsResponse.json()).data
    .accounts as Array<{ id: string }>;
  for (const account of previousAccounts) {
    const disconnected = await request.delete(
      `${api}/api/v1/social/accounts/${account.id}`,
      {
        headers: {
          origin,
          authorization: `Bearer ${ownerToken}`,
        },
      },
    );
    expect(disconnected.status()).toBe(200);
  }

  const connected = await request.post(`${api}/api/v1/social/connect`, {
    headers: { origin, authorization: `Bearer ${ownerToken}` },
    data: { externalId: "mock-instagram-01" },
  });
  expect(connected.status()).toBe(200);

  const ownerAccountsResponse = await request.get(
    `${api}/api/v1/social/accounts`,
    {
      headers: { authorization: `Bearer ${ownerToken}` },
    },
  );
  expect(ownerAccountsResponse.status()).toBe(200);
  const ownerAccounts = (await ownerAccountsResponse.json()).data
    .accounts as Array<{ id: string }>;
  expect(ownerAccounts).toHaveLength(1);
  const accountId = ownerAccounts[0]!.id;

  const otherAccountsResponse = await request.get(
    `${api}/api/v1/social/accounts`,
    {
      headers: { authorization: `Bearer ${otherToken}` },
    },
  );
  expect(otherAccountsResponse.status()).toBe(200);
  expect((await otherAccountsResponse.json()).data.accounts).toHaveLength(0);

  const crossUserMetrics = await request.get(
    `${api}/api/v1/social/accounts/${accountId}/metrics`,
    {
      headers: { authorization: `Bearer ${otherToken}` },
    },
  );
  expect(crossUserMetrics.status()).toBe(404);

  const crossUserDisconnect = await request.delete(
    `${api}/api/v1/social/accounts/${accountId}`,
    {
      headers: { origin, authorization: `Bearer ${otherToken}` },
    },
  );
  expect(crossUserDisconnect.status()).toBe(404);

  const untrustedMutation = await request.post(`${api}/api/v1/social/connect`, {
    headers: {
      origin: "https://attacker.invalid",
      authorization: `Bearer ${otherToken}`,
    },
    data: { externalId: "mock-youtube-01" },
  });
  expect(untrustedMutation.status()).toBe(403);

  const anonymous = await request.get(`${api}/api/v1/social/accounts`);
  expect(anonymous.status()).toBe(401);

  await otherBrowserContext.close();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/accounts");
  await expect(page).toHaveURL(/\/login$/);
});

test("authenticated application routes remain usable without horizontal overflow at common widths", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await signInWithClerk(page, primaryClerkCredentials);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#main-content")).toBeVisible();

  const routes = ["/", "/chat", "/planner", "/accounts", "/analytics"];
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("#main-content")).toBeVisible({
        timeout: 20_000,
      });
      await expect(page.locator(".loading-screen")).toHaveCount(0);
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.document,
        `${route} overflows at ${width}px: ${JSON.stringify(dimensions)}`,
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});

test("login controls have accessible labels and a visible keyboard focus sequence", async ({
  page,
}) => {
  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required to render Clerk UI.",
    );
  }
  await page.goto("/login");
  await expect(page.locator('input[name="identifier"]')).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".auth-topbar .brand")).toBeFocused();
  const brandOutline = await page
    .locator(".auth-topbar .brand")
    .evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(brandOutline)).toBeGreaterThan(0);
  await page.getByLabel("Email address").focus();
  await expect(page.getByLabel("Email address")).toBeFocused();
  const focusStyle = await page
    .getByLabel("Email address")
    .evaluate((element) => getComputedStyle(element).boxShadow);
  expect(focusStyle).not.toBe("none");
});

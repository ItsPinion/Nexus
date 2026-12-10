import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { password, registerUser } from "./helpers";

const api = process.env.E2E_API_URL ?? "http://127.0.0.1:3000";
const origin = process.env.E2E_BASE_URL ?? "http://127.0.0.1:4173";

async function createAccount(
  request: import("@playwright/test").APIRequestContext,
  displayName: string,
) {
  const email = `phase12-${randomUUID()}@example.test`;
  const registered = await request.post(`${api}/api/v1/auth/register`, {
    headers: { origin },
    data: { displayName, email, password },
  });
  expect(registered.status()).toBe(201);
  const login = await request.post(`${api}/api/v1/auth/login`, {
    headers: { origin },
    data: { email, password },
  });
  expect(login.status()).toBe(200);
  const body = await login.json();
  return { email, token: body.data.accessToken as string };
}

test("authorization boundaries prevent cross-user social-account access and reject untrusted origins", async ({
  page,
  request,
}) => {
  const owner = await createAccount(request, "Phase Twelve Owner");
  const other = await createAccount(request, "Phase Twelve Other");

  const connected = await request.post(`${api}/api/v1/social/connect`, {
    headers: { origin, authorization: `Bearer ${owner.token}` },
    data: { externalId: "mock-instagram-01" },
  });
  expect(connected.status()).toBe(200);

  const ownerAccountsResponse = await request.get(
    `${api}/api/v1/social/accounts`,
    {
      headers: { authorization: `Bearer ${owner.token}` },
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
      headers: { authorization: `Bearer ${other.token}` },
    },
  );
  expect(otherAccountsResponse.status()).toBe(200);
  expect((await otherAccountsResponse.json()).data.accounts).toHaveLength(0);

  const crossUserMetrics = await request.get(
    `${api}/api/v1/social/accounts/${accountId}/metrics`,
    {
      headers: { authorization: `Bearer ${other.token}` },
    },
  );
  expect(crossUserMetrics.status()).toBe(404);

  const crossUserDisconnect = await request.delete(
    `${api}/api/v1/social/accounts/${accountId}`,
    {
      headers: { origin, authorization: `Bearer ${other.token}` },
    },
  );
  expect(crossUserDisconnect.status()).toBe(404);

  const untrustedMutation = await request.post(`${api}/api/v1/social/connect`, {
    headers: {
      origin: "https://attacker.invalid",
      authorization: `Bearer ${other.token}`,
    },
    data: { externalId: "mock-youtube-01" },
  });
  expect(untrustedMutation.status()).toBe(403);

  const anonymous = await request.get(`${api}/api/v1/social/accounts`);
  expect(anonymous.status()).toBe(401);

  await page.goto("/accounts");
  await expect(page).toHaveURL(/\/login$/);
});

test("authenticated application routes remain usable without horizontal overflow at common widths", async ({
  page,
}) => {
  await registerUser(
    page,
    "Responsive Audit User",
    `responsive-${randomUUID()}@example.test`,
  );
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#main-content")).toBeVisible();

  const routes = ["/", "/chat", "/planner", "/accounts", "/analytics"];
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("#main-content")).toBeVisible();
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
  await page.goto("/login");
  await expect(page.getByLabel("Email address")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".auth-topbar .brand")).toBeFocused();
  const brandOutline = await page
    .locator(".auth-topbar .brand")
    .evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(brandOutline)).toBeGreaterThan(0);

  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Email address")).toBeFocused();
  const emailFocus = await page
    .getByLabel("Email address")
    .evaluate((element) => getComputedStyle(element).boxShadow);
  expect(emailFocus).not.toBe("none");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Forgot password?" }),
  ).toBeFocused();
});

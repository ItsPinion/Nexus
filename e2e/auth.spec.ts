import { test, expect } from "@playwright/test";
import { captureMobileEvidence, signInWithClerk } from "./helpers";

test("Clerk sign-in, profile persistence, session restoration and logout", async ({
  page,
  context,
}, testInfo) => {
  await signInWithClerk(page);

  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: "docs/evidence/screenshots/phase-13-clerk-workspace-chromium.png",
    });
    await captureMobileEvidence(
      page,
      "docs/evidence/screenshots/phase-13-clerk-workspace-mobile.png",
    );
  }

  await page.getByRole("link", { name: "Open profile settings" }).click();
  await expect(page.getByText("Account ID")).toBeVisible();
  const accountId = await page.locator(".identity-fact code").textContent();
  expect(accountId).toMatch(/^[0-9a-f-]{36}$/i);

  const updatedDisplayName = `Nexus Updated User ${Date.now()}`;
  await page
    .getByLabel("Display name", { exact: true })
    .fill(updatedDisplayName);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your profile has been updated.")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: updatedDisplayName }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);

  const fresh = await context.browser()!.newContext();
  const freshPage = await fresh.newPage();
  await freshPage.goto("/");
  await expect(freshPage).toHaveURL(/\/login$/);
  await fresh.close();
});

test("Clerk sign-in and sign-up components render on their dedicated routes", async ({
  page,
}) => {
  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required to render Clerk UI.",
    );
  }
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(
    page.locator(".nexus-clerk-panel .nexus-clerk-root"),
  ).toBeVisible();
  await expect(page.locator('input[name="identifier"]')).toBeVisible();

  await page.goto("/register");
  await expect(
    page
      .getByRole("region", { name: "Create account" })
      .getByRole("heading", { name: "Create your account", level: 1 }),
  ).toBeVisible();
  await expect(
    page.locator(".nexus-clerk-panel .nexus-clerk-root"),
  ).toBeVisible();
  await expect(page.locator('input[name="emailAddress"]')).toBeVisible();
});

import { test, expect } from "@playwright/test";
import { captureMobileEvidence, registerUser } from "./helpers";

test("registration, profile persistence, session restoration and logout", async ({
  page,
  context,
}, testInfo) => {
  const email = `auth-${Date.now()}@example.test`;
  await registerUser(page, "Nexus Browser User", email);

  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: "docs/evidence/screenshots/phase-11-workspace-chromium.png",
    });
    await captureMobileEvidence(
      page,
      "docs/evidence/screenshots/phase-11-workspace-mobile.png",
    );
  }

  await page.getByRole("link", { name: "Open profile settings" }).click();
  await expect(page.getByText("Account ID")).toBeVisible();
  const accountId = await page.locator(".identity-fact code").textContent();
  expect(accountId).toMatch(/^[0-9a-f-]{36}$/i);

  await page
    .getByLabel("Display name", { exact: true })
    .fill("Nexus Updated User");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your profile has been updated.")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Nexus Updated User" }),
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

test("password recovery screens submit a request and complete a reset", async ({
  page,
}) => {
  await page.route("**/api/v1/auth/forgot-password", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          message:
            "If an account exists for that email, a password reset link will be sent.",
        },
        meta: { requestId: "e2e-password-reset" },
      }),
    });
  });
  await page.goto("/login");
  await expect(
    page.getByRole("link", { name: "Forgot password?" }),
  ).toHaveAttribute("href", "/forgot-password");
  await page.goto("/forgot-password");
  await expect(
    page.getByRole("heading", { name: "Forgot your password?" }),
  ).toBeVisible();
  await page.getByLabel("Email address").fill("recovery@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(
    page.getByText(/If an account exists for that email/),
  ).toBeVisible();

  await page.unroute("**/api/v1/auth/forgot-password");
  await page.route("**/api/v1/auth/reset-password", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { passwordReset: true },
        meta: { requestId: "e2e-password-reset-complete" },
      }),
    });
  });
  await page.goto("/reset-password?token=0123456789abcdef0123456789abcdef");
  await page
    .getByLabel("New password", { exact: true })
    .fill("A-new-secure-password-2026");
  await page
    .getByLabel("Confirm new password")
    .fill("A-new-secure-password-2026");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Your password has been updated.")).toBeVisible();
  await page.getByRole("button", { name: "Go to sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

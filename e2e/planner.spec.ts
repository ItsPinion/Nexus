import { test, expect } from "@playwright/test";
import { captureMobileEvidence, signInWithClerk } from "./helpers";

test("planner CRUD, mock account integration and analytics metrics", async ({
  page,
}, testInfo) => {
  await signInWithClerk(page);
  await page
    .getByRole("link", { name: "Content planner", exact: true })
    .click();
  const title = `E2E campaign ${Date.now()}`;
  await page.getByPlaceholder("Campaign or internal label").fill(title);
  await page
    .getByPlaceholder("Write your post…")
    .fill("A browser-verified Nexus post.");
  await page
    .getByPlaceholder("https://example.com/image.jpg")
    .fill("https://example.com/nexus-e2e.png");
  const planned = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  planned.setSeconds(0, 0);
  const local = new Date(
    planned.getTime() - planned.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 16);
  await page.locator('input[type="datetime-local"]').fill(local);
  await expect(
    page.getByText("A browser-verified Nexus post.").first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save draft" }).click();
  let post = page.locator(".planner-post").filter({ hasText: title });
  await expect(post).toBeVisible();
  await expect(post.getByText("planned", { exact: true })).toBeVisible();
  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: "docs/evidence/screenshots/phase-11-planner-chromium.png",
    });
    await captureMobileEvidence(
      page,
      "docs/evidence/screenshots/phase-11-planner-mobile.png",
    );
  }
  await post.getByRole("button", { name: "Edit" }).click();
  await page
    .getByPlaceholder("Write your post…")
    .fill("Updated browser-verified content.");
  await page.getByRole("button", { name: "Save changes" }).click();
  post = page.locator(".planner-post").filter({ hasText: title });
  await expect(post).toContainText("Updated browser-verified content.");
  await post.getByRole("button", { name: "Delete" }).click();
  await expect(
    page.locator(".planner-post").filter({ hasText: title }),
  ).toHaveCount(0);

  await page
    .getByRole("link", { name: "Social accounts", exact: true })
    .click();
  const existingDisconnect = page
    .getByRole("button", { name: "Disconnect" })
    .first();
  if (await existingDisconnect.isVisible().catch(() => false)) {
    await existingDisconnect.click();
  }
  await page
    .locator("button:enabled")
    .filter({ hasText: "Connect demo account" })
    .first()
    .click();
  const fetchMetricsButton = page
    .getByRole("button", { name: "Fetch metrics" })
    .first();
  await expect(fetchMetricsButton).toBeVisible();
  await fetchMetricsButton.click();
  await expect(page.locator(".social-metrics").first()).toBeVisible();

  await page.getByRole("link", { name: "Analytics", exact: true }).click();
  await expect(page.getByText("Combined audience")).toBeVisible();
  await page.getByRole("button", { name: "Fetch all metrics" }).click();
  await expect(page.getByText("Metric details")).toBeVisible();
  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: "docs/evidence/screenshots/phase-11-analytics-chromium.png",
    });
    await captureMobileEvidence(
      page,
      "docs/evidence/screenshots/phase-11-analytics-mobile.png",
    );
  }
});

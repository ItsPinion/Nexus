import { test, expect } from "@playwright/test";
import {
  captureMobileEvidence,
  createDirectConversation,
  primaryClerkCredentials,
  secondaryClerkCredentials,
  signInWithClerk,
} from "./helpers";

async function createRecipient(browser: import("@playwright/test").Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const user = await signInWithClerk(page, secondaryClerkCredentials);
  return { context, page, id: user.id };
}

test("direct and group chat persist messages and realtime read receipts", async ({
  page,
  browser,
}, testInfo) => {
  const other = await createRecipient(browser);
  await signInWithClerk(page, primaryClerkCredentials);
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await createDirectConversation(page, other.id);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  await page
    .locator("#chat-message-image-url")
    .fill("https://example.com/chat-e2e.png");
  await page.getByLabel("Write a message").fill("Realtime browser message");
  await page.getByRole("button", { name: "Send" }).click();
  const sent = page
    .locator(".chat-message-row.own")
    .filter({ hasText: "Realtime browser message" });
  await expect(sent).toBeVisible();
  const recipientContext = other.context;
  const recipientPage = other.page;
  await recipientPage.goto("/chat");
  await recipientPage.getByRole("link", { name: "Chat", exact: true }).click();
  await expect(
    recipientPage
      .locator(".chat-message-row")
      .filter({ hasText: "Realtime browser message" }),
  ).toBeVisible();
  await expect(sent).toContainText("Read by 1", { timeout: 15_000 });
  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: "docs/evidence/screenshots/phase-11-chat-chromium.png",
    });
    await captureMobileEvidence(
      page,
      "docs/evidence/screenshots/phase-11-chat-mobile.png",
    );
  }
  await recipientPage.reload();
  await expect(
    recipientPage
      .locator(".chat-message-row")
      .filter({ hasText: "Realtime browser message" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "New conversation" }).click();
  await page.getByRole("button", { name: "Group", exact: true }).click();
  await page.getByLabel("Group name").fill("Phase 11 E2E Group");
  await page.getByLabel("Participant account IDs").fill(other.id);
  await page.getByRole("button", { name: "Create conversation" }).click();
  await expect(
    page.getByRole("heading", { name: "Phase 11 E2E Group" }),
  ).toBeVisible();
  await page
    .getByLabel("Write a message")
    .fill("Group conversation persistence check");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(
    page
      .locator(".chat-message-row.own")
      .filter({ hasText: "Group conversation persistence check" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .locator(".chat-message-row.own")
      .filter({ hasText: "Group conversation persistence check" }),
  ).toBeVisible();
  await recipientContext.close();
});

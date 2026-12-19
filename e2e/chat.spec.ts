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
  return { context, page, ...user };
}

test("direct and group chat persist messages and realtime read receipts", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const other = await createRecipient(browser);
  await signInWithClerk(page, primaryClerkCredentials);
  await page.getByRole("link", { name: "Team chat", exact: true }).click();
  await createDirectConversation(page, other);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  await page
    .locator("#chat-message-image-url")
    .fill("https://example.com/chat-e2e.png");
  const messageText = `Realtime browser message ${Date.now()}`;
  const composer = page.getByLabel("Write a message");
  await composer.click();
  await composer.pressSequentially(messageText);
  await expect(composer).toHaveValue(messageText);
  const sendButton = page.getByRole("button", { name: "Send" });
  await expect(sendButton).toBeEnabled();
  await sendButton.click();
  const sent = page
    .locator(".chat-message-row.own")
    .filter({ hasText: messageText });
  await expect(sent).toBeVisible();
  const recipientContext = other.context;
  const recipientPage = other.page;
  await recipientPage.goto("/chat");
  await recipientPage
    .getByRole("link", { name: "Team chat", exact: true })
    .click();
  await expect(
    recipientPage.locator(".chat-message-row").filter({ hasText: messageText }),
  ).toBeVisible();
  await expect(sent).toContainText("Read by 1", { timeout: 15_000 });

  // Simulate a dropped network and verify Socket.IO reconnects before sending
  // another message through the restored WebSocket session.
  await page.context().setOffline(true);
  await expect(page.getByText("Offline", { exact: true })).toBeVisible({
    timeout: 10_000,
  });
  await page.context().setOffline(false);
  await expect(page.getByText("Live", { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  const reconnectMessage = `Reconnected browser message ${Date.now()}`;
  await page.getByLabel("Write a message").fill(reconnectMessage);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(
    recipientPage.locator(".chat-message-row").filter({
      hasText: reconnectMessage,
    }),
  ).toBeVisible({ timeout: 20_000 });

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
    recipientPage.locator(".chat-message-row").filter({ hasText: messageText }),
  ).toBeVisible();

  await page.getByRole("button", { name: "New conversation" }).click();
  await page.getByRole("button", { name: "Group", exact: true }).click();
  const groupName = `Phase 11 E2E Group ${Date.now()}`;
  await page.getByLabel("Group name").fill(groupName);
  await page.getByLabel("Participant account IDs").fill(other.id);
  await page.getByRole("button", { name: "Create conversation" }).click();
  await expect(page.getByRole("heading", { name: groupName })).toBeVisible();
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

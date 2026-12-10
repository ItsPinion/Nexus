import { test, expect } from "@playwright/test";
import {
  captureMobileEvidence,
  createDirectConversation,
  password,
  registerUser,
} from "./helpers";

async function createRecipient(baseURL: string, email: string) {
  const apiURL = process.env.E2E_API_URL;
  if (!apiURL) throw new Error("E2E_API_URL is required by the chat fixture.");
  const origin = new URL(baseURL).origin;
  const response = await fetch(`${apiURL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ displayName: "Chat Recipient", email, password }),
  });
  const registrationPayload = await response.json();
  expect(response.status, JSON.stringify(registrationPayload)).toBe(201);
  const login = await fetch(`${apiURL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email, password }),
  });
  const loginPayload = await login.json();
  expect(login.ok, JSON.stringify(loginPayload)).toBeTruthy();
  return loginPayload.data.user as { id: string };
}

test("direct and group chat persist messages and realtime read receipts", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  const suffix = Date.now();
  const recipientEmail = `recipient-${suffix}@example.test`;
  const other = await createRecipient(baseURL!, recipientEmail);
  await registerUser(page, "Chat Sender", `sender-${suffix}@example.test`);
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
  const recipientContext = await browser.newContext();
  const recipientPage = await recipientContext.newPage();
  await recipientPage.goto("/login");
  await recipientPage.getByLabel("Email address").fill(recipientEmail);
  await recipientPage.getByLabel("Password").fill(password);
  await recipientPage
    .getByRole("button", { name: "Continue to Nexus" })
    .click();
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

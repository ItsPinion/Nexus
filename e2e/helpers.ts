import { expect, type Page } from "@playwright/test";

export const password = "NexusE2E-Test-Passphrase-2026";

export async function registerUser(
  page: Page,
  displayName: string,
  email: string,
) {
  await page.goto("/register");
  await page.getByLabel("Display name").fill(displayName);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("Account created. Sign in with your new credentials."),
  ).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Continue to Nexus" }).click();
  await expect(
    page.getByRole("heading", {
      name: new RegExp(`Welcome back, ${displayName.split(" ")[0]}`),
    }),
  ).toBeVisible();
}

export async function createDirectConversation(
  page: Page,
  participantId: string,
) {
  await page.getByRole("link", { name: "Chat", exact: true }).click();
  await page.getByRole("button", { name: "New conversation" }).click();
  await page.getByLabel("Participant account ID").fill(participantId);
  await page.getByRole("button", { name: "Create conversation" }).click();
  await expect(
    page.getByRole("heading", { name: "Start the conversation" }),
  ).toBeVisible();
}

export async function captureMobileEvidence(page: Page, path: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
  await expect(page.getByRole("main")).toBeVisible();
  const overflow = await page.evaluate(() => {
    const elements = Array.from(document.querySelectorAll("body *"))
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          id: element.id,
          className:
            typeof element.className === "string" ? element.className : "",
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
        };
      })
      .filter((element) => element.right > window.innerWidth + 1)
      .sort((a, b) => b.right - a.right)
      .slice(0, 12);
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      elements,
    };
  });
  expect(
    overflow.documentWidth <= overflow.viewportWidth + 1,
    "Horizontal overflow at 390px: " + JSON.stringify(overflow),
  ).toBe(true);
  await page.screenshot({ path });
  await page.setViewportSize({ width: 1280, height: 720 });
}

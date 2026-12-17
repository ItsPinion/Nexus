import { expect, test, type Page } from "@playwright/test";

export type ClerkCredentials = {
  email: string;
  password: string;
};

export const primaryClerkCredentials: ClerkCredentials = {
  email: process.env.CLERK_E2E_EMAIL ?? "",
  password: process.env.CLERK_E2E_PASSWORD ?? "",
};

export const secondaryClerkCredentials: ClerkCredentials = {
  email: process.env.CLERK_E2E_SECONDARY_EMAIL ?? "",
  password: process.env.CLERK_E2E_SECONDARY_PASSWORD ?? "",
};

export function requireClerkE2E(credentials = primaryClerkCredentials) {
  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required for Clerk browser tests.",
    );
  }
  if (
    !process.env.CLERK_SECRET_KEY ||
    !credentials.email ||
    !credentials.password
  ) {
    test.skip(
      true,
      "Configure Clerk API keys and pre-created CLERK_E2E_EMAIL/CLERK_E2E_PASSWORD test identities.",
    );
  }
}

export async function signInWithClerk(
  page: Page,
  credentials = primaryClerkCredentials,
) {
  requireClerkE2E(credentials);
  await page.goto("/login");
  const identifier = page.locator('input[name="identifier"]');
  await expect(identifier).toBeVisible();
  await identifier.fill(credentials.email);

  const continueButton = page.getByRole("button", {
    name: /continue|sign in/i,
  });
  if (
    !(await page
      .locator('input[name="password"]')
      .isVisible()
      .catch(() => false))
  ) {
    await continueButton.last().click();
  }

  const passwordInput = page.locator('input[name="password"]');
  await expect(passwordInput).toBeVisible();
  await passwordInput.fill(credentials.password);
  await continueButton.last().click();

  await expect(page.locator("#main-content")).toBeVisible({ timeout: 20_000 });
  await page.goto("/settings/profile");
  const accountId = (
    await page.locator(".identity-fact code").textContent()
  )?.trim();
  expect(accountId).toMatch(/^[0-9a-f-]{36}$/i);
  await page.goto("/");
  return { id: accountId! };
}

export async function getClerkToken(page: Page) {
  const token = await page.evaluate(async () => {
    const clerk = (
      window as Window & {
        Clerk?: { session?: { getToken: () => Promise<string | null> } | null };
      }
    ).Clerk;
    return (await clerk?.session?.getToken()) ?? null;
  });
  expect(
    token,
    "The signed-in Clerk session should expose a bearer token.",
  ).toBeTruthy();
  return token!;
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

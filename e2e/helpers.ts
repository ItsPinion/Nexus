import { expect, test, type Page } from "@playwright/test";
import { clerk } from "@clerk/testing/playwright";

export type ClerkCredentials = {
  email: string;
};

export const primaryClerkCredentials: ClerkCredentials = {
  email: process.env.CLERK_E2E_EMAIL ?? "",
};

export const secondaryClerkCredentials: ClerkCredentials = {
  email: process.env.CLERK_E2E_SECONDARY_EMAIL ?? "",
};

export function requireClerkE2E(credentials = primaryClerkCredentials) {
  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required for Clerk browser tests.",
    );
  }
  if (!process.env.CLERK_SECRET_KEY || !credentials.email) {
    test.skip(
      true,
      "Configure Clerk API keys and pre-created CLERK_E2E_EMAIL test identities.",
    );
  }
}

export async function signInWithClerk(
  page: Page,
  credentials = primaryClerkCredentials,
) {
  requireClerkE2E(credentials);
  // Clerk's official helper uses a short-lived Backend API sign-in token.
  // This bypasses Device Trust/MFA challenges while retaining real Clerk sessions.
  await page.goto("/login");
  await clerk.signIn({ page, emailAddress: credentials.email });
  await page.goto("/");
  const homeHeading = page.getByRole("heading", {
    name: /^(Good morning|Good afternoon|Good evening),/,
  });
  await expect(homeHeading).toBeVisible({ timeout: 20_000 });
  await page.goto("/settings/profile");
  const accountIdLocator = page.locator(".profile-identity-details code");
  await expect(accountIdLocator).toBeVisible();
  const accountId = (await accountIdLocator.textContent())?.trim();
  expect(accountId).toMatch(/^[0-9a-f-]{36}$/i);
  const displayNameLocator = page.locator(".sidebar-user-copy strong");
  await expect(displayNameLocator).toBeVisible();
  const displayName = (await displayNameLocator.textContent())?.trim();
  expect(displayName).toBeTruthy();
  await page.goto("/");
  await expect(homeHeading).toBeVisible({ timeout: 20_000 });
  return { id: accountId!, displayName: displayName! };
}

export async function getClerkToken(page: Page) {
  await page.waitForFunction(() => {
    const clerk = (
      window as Window & {
        Clerk?: {
          session?: { getToken?: () => Promise<string | null> } | null;
        };
      }
    ).Clerk;
    return typeof clerk?.session?.getToken === "function";
  });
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
  participant: { id: string; displayName: string },
) {
  await page.getByRole("link", { name: "Team chat", exact: true }).click();
  await page.getByRole("button", { name: "New conversation" }).click();
  await page.getByLabel("Search teammates").fill(participant.displayName);
  await page
    .getByRole("button", { name: "Add " + participant.displayName })
    .click();
  await page.getByRole("button", { name: "Create conversation" }).click();
  // Creating a direct chat is idempotent: an existing thread is selected
  // with its history rather than showing the empty-thread state.
  await expect(page.locator(".chat-thread-header h2")).toHaveText(
    participant.displayName,
  );
  await expect(page.getByLabel("Write a message")).toBeVisible();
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

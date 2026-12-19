import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test, expect } from "@playwright/test";
import { captureMobileEvidence, signInWithClerk } from "./helpers";

function findRepositoryRoot(startDirectory: string): string {
  let currentDirectory = resolve(startDirectory);
  while (true) {
    if (existsSync(join(currentDirectory, "pnpm-workspace.yaml"))) {
      return currentDirectory;
    }
    const parentDirectory = dirname(currentDirectory);
    if (parentDirectory === currentDirectory) {
      throw new Error("Could not locate the Nexus repository root.");
    }
    currentDirectory = parentDirectory;
  }
}

const evidenceDir = join(
  findRepositoryRoot(process.cwd()),
  "docs/evidence/screenshots",
);

test("Clerk sign-in, profile persistence, session restoration and logout", async ({
  page,
  context,
}, testInfo) => {
  await signInWithClerk(page);

  // Authenticated users must never remain on guest-only routes after
  // Clerk activates their session and the Nexus profile has loaded.
  await page.goto("/login");
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(
    page.getByRole("heading", {
      name: /^(Good morning|Good afternoon|Good evening),/,
    }),
  ).toBeVisible();

  await page.goto("/register");
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(
    page.getByRole("heading", {
      name: /^(Good morning|Good afternoon|Good evening),/,
    }),
  ).toBeVisible();

  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: join(
        evidenceDir,
        "phase-13-clerk-authenticated-workspace-chromium.png",
      ),
    });
    await captureMobileEvidence(
      page,
      join(evidenceDir, "phase-13-clerk-authenticated-workspace-mobile.png"),
    );
  }

  await page.getByRole("link", { name: "Open profile settings" }).click();
  await expect(page.getByText("Account ID")).toBeVisible();
  const accountId = await page
    .locator(".profile-identity-details code")
    .textContent();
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

test("Nexus sign-in and sign-up forms render on their dedicated routes", async ({
  page,
}, testInfo) => {
  const clerkJsRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/npm/@clerk/clerk-js@")) {
      clerkJsRequests.push(request.url());
    }
  });

  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required to render Clerk UI.",
    );
  }

  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Sign in", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();

  if (testInfo.project.name === "chromium") {
    await page.screenshot({
      path: join(evidenceDir, "phase-13-clerk-workspace-chromium.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: join(evidenceDir, "phase-13-clerk-workspace-mobile.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1280, height: 720 });
  }

  await expect
    .poll(() => clerkJsRequests.length, {
      timeout: 20_000,
      message: "ClerkJS must load from the browser asset URL.",
    })
    .toBeGreaterThan(0);
  const clerkJsUrl = clerkJsRequests.find((url) =>
    url.includes("/npm/@clerk/clerk-js@"),
  );
  expect(clerkJsUrl, "ClerkJS script request must be observed").toBeTruthy();
  expect(
    clerkJsUrl!.match(/clerk-js@([^/]+)/)?.[1],
    "ClerkJS must resolve from the current v6 release line.",
  ).toBe("6");

  const clerkJsVersion = await page.evaluate(() => {
    return (
      (window as Window & { Clerk?: { version?: string } }).Clerk?.version ??
      null
    );
  });
  expect(
    clerkJsVersion,
    "The loaded ClerkJS runtime must expose its version",
  ).toBeTruthy();
  const [major, minor, patch] = clerkJsVersion!.split(".").map(Number);
  const meetsMinimum =
    major! > 6 ||
    (major === 6 && (minor! > 42 || (minor === 42 && patch! >= 3)));
  expect(
    meetsMinimum,
    "Loaded ClerkJS " +
      clerkJsVersion +
      " must be at least 6.42.3 to satisfy Clerk sign-in protection.",
  ).toBe(true);

  await page.goto("/register");
  await expect(
    page.getByRole("heading", { name: "Create your account", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(page.getByLabel("First name")).toBeVisible();
  await expect(page.getByLabel("Last name")).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(
    page.getByLabel("Confirm password", { exact: true }),
  ).toBeVisible();
});

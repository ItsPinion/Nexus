import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInWithClerk } from "./helpers";

test("authenticated application routes have no serious or critical axe violations", async ({
  page,
}) => {
  await signInWithClerk(page);

  const routes = [
    { name: "workspace", path: "/" },
    { name: "chat", path: "/chat" },
    { name: "planner", path: "/planner" },
    { name: "accounts", path: "/accounts" },
    { name: "analytics", path: "/analytics" },
    { name: "profile settings", path: "/settings/profile" },
  ];

  for (const route of routes) {
    await page.goto(route.path);
    await expect(page.locator("#main-content")).toBeVisible();
    await expect(page.locator(".loading-screen")).toBeHidden();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
      .analyze();
    const serious = results.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    );
    expect(
      serious,
      `${route.name} accessibility violations: ${JSON.stringify(serious, null, 2)}`,
    ).toEqual([]);
  }
});

test("Clerk sign-in and sign-up screens have no serious or critical axe violations", async ({
  page,
}) => {
  if (!process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    test.skip(
      true,
      "VITE_CLERK_PUBLISHABLE_KEY is required to render Clerk UI.",
    );
  }
  for (const route of ["/login", "/register"]) {
    await page.goto(route);
    await expect(page.getByRole("main")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
      .analyze();
    const serious = results.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    );
    expect(
      serious,
      `${route} accessibility violations: ${JSON.stringify(serious, null, 2)}`,
    ).toEqual([]);
  }
});

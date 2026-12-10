import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { registerUser } from "./helpers";

test("authenticated application routes have no serious or critical axe violations", async ({
  page,
}) => {
  const email = `axe-${Date.now()}@example.test`;
  await registerUser(page, "Accessibility User", email);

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

test("login and password recovery screens have no serious or critical axe violations", async ({
  page,
}) => {
  for (const route of ["/login", "/forgot-password"]) {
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

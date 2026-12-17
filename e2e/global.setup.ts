import { clerkSetup } from "@clerk/testing/playwright";
import { test as setup } from "@playwright/test";

setup.describe.configure({ mode: "serial" });

setup("Clerk testing token setup", async () => {
  // CI can run the non-Clerk E2E checks without private Clerk test secrets.
  if (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY) {
    return;
  }
  await clerkSetup();
});

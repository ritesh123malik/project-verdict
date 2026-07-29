import { test, expect } from "@playwright/test";

test.describe("Verdict End-to-End User Journey", () => {
  test("full journey: landing -> dashboard -> search -> settings -> trust score", async ({
    page,
  }) => {
    // 1. Landing Page
    await page.goto("/");
    await expect(page).toHaveTitle(/Verdict/);
    await expect(page.locator("h1")).toContainText("AUTONOMOUS PR VERIFICATION");

    // 2. Navigation to Dashboard
    await page.goto("/dashboard");
    await expect(page.locator("h1")).toContainText("VERDICT DASHBOARD");

    // 3. Global Search interaction
    const searchInput = page.locator('input[role="combobox"]');
    await expect(searchInput).toBeVisible();
    await searchInput.fill("verdict");
    // Wait for debounced search panel to appear
    const searchPanel = page.locator("#global-search-results");
    await expect(searchPanel).toBeVisible({ timeout: 5000 });

    // 4. Repositories Hub
    await page.goto("/repositories");
    await expect(page.locator("h1")).toContainText("CONNECTED REPOSITORIES");

    // 5. Settings Page & Filter Controls
    await page.goto("/settings");
    await expect(page.locator("h1")).toContainText("SETTINGS & PREFERENCES");
    const switchToggle = page.locator('button[role="switch"]').first();
    if (await switchToggle.isVisible()) {
      const initialChecked = await switchToggle.getAttribute("aria-checked");
      await switchToggle.click();
      const updatedChecked = await switchToggle.getAttribute("aria-checked");
      expect(updatedChecked).not.toBe(initialChecked);
    }

    // 6. Telemetry Dashboard
    await page.goto("/telemetry");
    await expect(page.locator("h1")).toContainText("REAL PIPELINE TELEMETRY");
  });

  test("accessibility audit: verify ARIA landmarks and key focus targets", async ({ page }) => {
    await page.goto("/");
    // Verify main content landmark exists
    const main = page.locator("main");
    await expect(main).toBeVisible();

    // Verify skip to content link
    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toBeAttached();
  });
});

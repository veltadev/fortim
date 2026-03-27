import { test, expect } from "@playwright/test";

const canRun = !!process.env.E2E_EMAIL && !!process.env.E2E_PASSWORD;

test.describe("auth and booking flow", () => {
  test.skip(!canRun, "Set E2E_EMAIL and E2E_PASSWORD to run end-to-end tests.");

  test("sign in", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/dashboard/);
  });

  test("create booking and block overlap and cancel future booking", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Continue" }).click();

    await page.goto("/bookings/new");
    await page.getByLabel("Room").selectOption({ index: 1 });
    await page.getByLabel("Check-in").fill("2026-08-10");
    await page.getByLabel("Checkout").fill("2026-08-12");
    await page.getByRole("button", { name: "Confirm booking" }).click();
    await expect(page).toHaveURL(/bookings/);

    await page.goto("/bookings/new");
    await page.getByLabel("Room").selectOption({ index: 1 });
    await page.getByLabel("Check-in").fill("2026-08-11");
    await page.getByLabel("Checkout").fill("2026-08-13");
    await page.getByRole("button", { name: "Confirm booking" }).click();
    await expect(page).toHaveURL(/error=/);

    await page.goto("/bookings");
    await page.getByRole("button", { name: "Cancel" }).first().click();
    await expect(page).toHaveURL(/success=/);
  });
});

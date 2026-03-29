import { test, expect } from "@playwright/test";

const canRun = !!process.env.E2E_EMAIL && !!process.env.E2E_PASSWORD;

test.describe("auth and booking flow", () => {
  test.skip(!canRun, "Set E2E_EMAIL and E2E_PASSWORD to run end-to-end tests.");

  test("sign in", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Senha").fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page).toHaveURL(/dashboard/);
  });

  test("create booking and block overlap and cancel future booking", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Senha").fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.goto("/bookings/new");
    await page.getByLabel("Quarto").selectOption({ index: 1 });
    await page.getByLabel("Entrada").fill("2026-08-10");
    await page.getByLabel("Saída").fill("2026-08-12");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(page).toHaveURL(/bookings/);

    await page.goto("/bookings/new");
    await page.getByLabel("Quarto").selectOption({ index: 1 });
    await page.getByLabel("Entrada").fill("2026-08-11");
    await page.getByLabel("Saída").fill("2026-08-13");
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(page).toHaveURL(/error=/);

    await page.goto("/bookings");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Cancelar reserva" }).first().click();
    await expect(page).toHaveURL(/success=/);
  });
});

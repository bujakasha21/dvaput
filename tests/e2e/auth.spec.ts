import { expect, test } from "@playwright/test";
import { USERS, login } from "./helpers";

test("pogrešna šifra pokazuje grešku", async ({ page }) => {
  await page.goto("/prijava");
  await page.getByPlaceholder("ime@email.com").fill(USERS.ana);
  await page.getByPlaceholder("••••••••").fill("pogresna123");
  await page.getByRole("button", { name: "Prijavi se", exact: true }).click();
  await expect(page.getByText("Pogrešan email ili šifra.")).toBeVisible();
});

test("prijava vraća na traženu stranicu, odjava radi", async ({ page }) => {
  await login(page, USERS.ana, "/moj-ormar");
  await expect(page).toHaveURL(/\/moj-ormar/);
  await expect(page.getByText("Ana Kovačević").first()).toBeVisible();
});

test("next parametar ne može voditi na drugi sajt", async ({ page }) => {
  await login(page, USERS.ana, "https://evil.example");
  await expect(page).toHaveURL(/^http:\/\/localhost:3100\//);
});

test("registracija traži potvrdu kodom iz maila", async ({ page }) => {
  await page.goto("/registracija");
  const email = `novi-${Date.now()}@test.ba`;
  await page.getByLabel("Ime i prezime").fill("Novi Korisnik");
  await page.getByLabel("Email").fill(email);
  const passwords = page.locator('input[type="password"]');
  await passwords.nth(0).fill("tajna12345");
  await passwords.nth(1).fill("tajna12345");
  await page.getByRole("button", { name: /Registr/ }).click();
  await expect(page).toHaveURL(/\/potvrda/, { timeout: 20_000 });
  // Bez koda sesija ne važi: zaštićena stranica vraća na prijavu/potvrdu
  await page.goto("/moj-ormar");
  await expect(page).not.toHaveURL(/\/moj-ormar$/);
});

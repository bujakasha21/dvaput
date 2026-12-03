import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { USERS, login } from "./helpers";

const IMAGE = path.join(__dirname, "fixtures", "shirt.png");

test("prodavac objavi oglas sa slikom, uredi ga i označi kao rezervisan", async ({ page }) => {
  await login(page, USERS.lejla, "/oglasi/novi");
  await expect(page).toHaveURL(/\/oglasi\/novi/);

  await page.locator('input[type="file"]').setInputFiles(IMAGE);
  await expect(page.locator('input[name="images"]')).toHaveCount(1, { timeout: 20_000 });

  const title = `E2E košulja ${Date.now()}`;
  await page.getByPlaceholder("npr. Nike Air Max 90, bijele").fill(title);
  await page.getByPlaceholder(/Stanje, mjere/).fill("Košulja iz automatskog testa, kao nova.");
  await page.getByRole("button", { name: "Košulje", exact: true }).click();
  await page.getByRole("button", { name: /Vrlo dobro/ }).click();
  await page.getByLabel("Cijena u KM").fill("33");
  await page.getByRole("button", { name: /Objavi/ }).first().click();

  await expect(page).toHaveURL(/\/oglasi\/\w+/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("33 KM").first()).toBeVisible();

  // Slika se stvarno servira
  const img = page.locator('img[src*="uploads"]').first();
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  // Rezervacija i nazad
  await page.getByRole("button", { name: "Rezerviši" }).click();
  await expect(page.getByRole("button", { name: "Ukloni rezervaciju" })).toBeVisible();
  await page.getByRole("button", { name: "Ukloni rezervaciju" }).click();
  await expect(page.getByRole("button", { name: "Rezerviši" })).toBeVisible();

  // Uređivanje cijene
  const listingUrl = new URL(page.url()).pathname;
  await page.goto(`${listingUrl}/uredi`);
  await page.getByLabel("Cijena u KM").fill("29");
  await page.getByRole("button", { name: /Sačuvaj/ }).first().click();
  await expect(page).toHaveURL(new RegExp(`${listingUrl}\\?saved=1`));
  await expect(page.getByText("29 KM").first()).toBeVisible();

  // Brisanje (potvrda u dijalogu)
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Obriši" }).click();
  await expect(page.getByText("Oglas obrisan")).toBeVisible();
  await expect(page).toHaveURL(/\/moj-ormar/);
  await page.goto(listingUrl);
  await expect(page.getByText("Ovaj komad je nestao")).toBeVisible();
});

test("forma oglasa pokazuje greške za prazna polja", async ({ page }) => {
  await login(page, USERS.lejla, "/oglasi/novi");
  await page.getByPlaceholder("npr. Nike Air Max 90, bijele").fill("Ab");
  await page.getByPlaceholder(/Stanje, mjere/).fill("Opis dovoljno dug");
  await page.getByLabel("Cijena u KM").fill("10");
  await page.getByRole("button", { name: /Objavi/ }).first().click();
  await expect(page.getByText("Dodaj barem jednu sliku")).toBeVisible();
  await expect(page.getByText("Izaberi kategoriju")).toBeVisible();
});

test("upload odbija fajl koji samo tvrdi da je slika", async ({ page }) => {
  await login(page, USERS.lejla);
  const fake = await page.request.post("/api/upload", {
    multipart: { file: { name: "x.png", mimeType: "image/png", buffer: Buffer.from("<html><script>alert(1)</script></html>") } },
  });
  expect(fake.status()).toBe(400);

  const real = await page.request.post("/api/upload", {
    multipart: { file: { name: "x.png", mimeType: "application/octet-stream", buffer: readFileSync(IMAGE) } },
  });
  expect(real.ok()).toBe(true);
  const { url } = await real.json();
  const served = await page.request.get(url);
  expect(served.headers()["content-type"]).toBe("image/png");
  expect(served.headers()["x-content-type-options"]).toBe("nosniff");
});

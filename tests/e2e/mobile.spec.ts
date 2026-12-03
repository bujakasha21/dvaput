import { expect, test } from "@playwright/test";

test("mobilni meni se otvara i vodi na kategoriju", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Otvori meni" }).click();
  const menu = page.getByRole("dialog", { name: "Meni" });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Muškarci" }).click();
  await expect(page).toHaveURL(/\/kategorije\/muskarci/);
  await expect(menu).toBeHidden();
});

test("mobilni meni se zatvara na Escape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Otvori meni" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Meni" })).toBeHidden();
});

test("nema horizontalnog skrolanja na ključnim stranicama", async ({ page }) => {
  for (const url of ["/", "/kategorije/sve", "/prijava"]) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});

test("na oglasu je dugme za poruku uvijek dostupno na dnu ekrana", async ({ page }) => {
  await page.goto("/kategorije/dodaci");
  await page.locator('main a[href^="/oglasi/"]').first().click();
  const bar = page.locator("div.fixed.bottom-0").filter({ hasText: "Pošalji poruku" });
  await expect(bar).toBeVisible();
  const box = await bar.boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(page.viewportSize()!.height - 2);
});

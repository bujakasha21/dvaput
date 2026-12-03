import { expect, test } from "@playwright/test";

test("robots, sitemap, manifest i OG slika postoje", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /moj-ormar");
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain("/kategorije/patike");
  expect(xml).toMatch(/\/oglasi\/\w+/);

  expect((await request.get("/manifest.webmanifest")).ok()).toBe(true);
  const og = await request.get("/opengraph-image");
  expect(og.headers()["content-type"]).toBe("image/png");
});

test("oglas ima canonical, opis s cijenom i Product JSON-LD", async ({ page }) => {
  await page.goto("/kategorije/dodaci");
  await page.locator('main a[href^="/oglasi/"]').first().click();
  await expect(page).toHaveURL(/\/oglasi\/\w+/);
  const path = new URL(page.url()).pathname;

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /KM/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https?:\/\//);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(ld).toMatchObject({ "@type": "Product", offers: { priceCurrency: "BAM" } });
});

test("privatne stranice i pretraga su noindex, pravne stranice nisu kanonske za početnu", async ({ page }) => {
  await page.goto("/prijava");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await page.goto("/kategorije/sve?q=majica");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await page.goto("/uslovi");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/uslovi$/);
});

test("sigurnosna zaglavlja", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});

test("intro animacija se vidi samo prvi put u sesiji", async ({ page }) => {
  await page.goto("/");
  const intro = page.locator(".brand-intro");
  await expect(intro).toBeAttached();
  await expect(intro).toBeHidden({ timeout: 5_000 }); // nestane sama, stranica je dostupna
  await page.goto("/kategorije/sve");
  expect(await page.evaluate(() => document.documentElement.dataset.intro)).toBe("seen");
});

test("svaka glavna stranica ima tačno jedan h1", async ({ page }) => {
  for (const url of ["/", "/kategorije/zene", "/kategorije/sve?q=jakne", "/prijava", "/registracija"]) {
    await page.goto(url);
    await expect(page.locator("h1"), url).toHaveCount(1);
  }
});

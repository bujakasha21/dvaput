import { expect, test } from "@playwright/test";

test.describe("pregled bez prijave", () => {
  test("početna prikazuje redove s oglasima i vodi na oglas", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Novo u ponudi" })).toBeVisible();
    const firstCard = page.locator('main a[href^="/oglasi/"]:not([href="/oglasi/novi"])').first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();
    await expect(page).toHaveURL(/\/oglasi\/\w+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("neispravni filteri u URL-u ne ruše stranicu", async ({ page }) => {
    for (const qs of ["category=constructor", "gender=__proto__", "condition=toString", "min=abc&max=-1", "q=%25%25"]) {
      expect((await page.goto(`/kategorije/sve?${qs}`))?.status(), qs).toBe(200);
    }
  });

  test("kategorija filtrira artikle", async ({ page }) => {
    await page.goto("/kategorije/patike");
    await expect(page.getByRole("heading", { name: "Patike", level: 1 })).toBeVisible();
    await expect(page.getByText("Nike Air Max crvene")).toBeVisible();
    await expect(page.getByText("Kožna jakna crna – vintage")).toHaveCount(0);
  });

  test("pretraga iz navbara", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("searchbox", { name: "Pretraži artikle" });
    // Bez kvačica, kako se najčešće kuca na mobitelu
    await search.fill("kacket");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/kategorije\/sve\?q=kacket/);
    await expect(page.getByText("Kačket bež")).toBeVisible();
    await expect(page.getByText("Bijela basic majica")).toHaveCount(0);
  });

  test("nepostojeća kategorija i oglas daju 404", async ({ page }) => {
    expect((await page.goto("/kategorije/nema-me"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Oglas ide iz baze pa se 404 šalje kroz stream: status 200 + noindex (dokumentovano ponašanje Nexta)
    await page.goto("/oglasi/nema-me");
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByText("Ovaj komad je nestao")).toBeVisible();
  });

  test("zaštićene stranice traže prijavu i pamte odredište", async ({ page }) => {
    await page.goto("/oglasi/novi");
    await expect(page).toHaveURL(/\/prijava\?next=%2Foglasi%2Fnovi/);
  });

  test("stare engleske adrese preusmjeravaju", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveURL(/\/prijava/);
  });

  test("lajk bez prijave nudi prijavu i ne ostaje upaljen", async ({ page }) => {
    await page.goto("/kategorije/sve");
    const like = page.getByRole("button", { name: /Sačuvaj/ }).first();
    await like.click();
    await expect(page.getByText("Prijavi se da sačuvaš artikal")).toBeVisible();
    await expect(like).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("API", () => {
  test("polling poruka bez prijave vraća 401", async ({ request }) => {
    const res = await request.get("/api/conversations/x/messages");
    expect(res.status()).toBe(401);
  });

  test("upload bez prijave vraća 401", async ({ request }) => {
    const res = await request.post("/api/upload", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } });
    expect(res.status()).toBe(401);
  });

  test("uploads ruta ne pušta putanje van foldera", async ({ request }) => {
    for (const path of ["/uploads/..%2F..%2F.env", "/uploads/x.svg", "/uploads/nema.png"]) {
      expect([400, 404], path).toContain((await request.get(path)).status());
    }
  });
});

test("pretraga razumije množinu i naziv kategorije", async ({ page }) => {
  await page.goto("/kategorije/sve?q=jakne");
  await expect(page.getByText("Teksas jakna")).toBeVisible();
  await expect(page.getByText("Zimski kaput camel")).toBeVisible();
});

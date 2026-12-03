import { expect, test } from "@playwright/test";
import { USERS, login } from "./helpers";

test("kupac komentariše i piše prodavcu, prodavac vidi poruku", async ({ browser }) => {
  const buyer = await browser.newPage();
  await login(buyer, USERS.demo);
  await buyer.goto("/kategorije/sve?q=kačket");
  await buyer.getByText("Kačket bež").first().click();
  await expect(buyer.getByRole("heading", { level: 1, name: "Kačket bež" })).toBeVisible();

  const comment = `Je li dostupan? ${Date.now()}`;
  await buyer.getByPlaceholder("Postavi pitanje o artiklu…").fill(comment);
  await buyer.getByRole("button", { name: "Pošalji komentar" }).click();
  await expect(buyer.getByText(comment)).toBeVisible();

  await buyer.getByRole("button", { name: "Pošalji poruku" }).click();
  await expect(buyer).toHaveURL(/\/poruke\/\w+/);
  const msg = `Pozdrav iz testa ${Date.now()}`;
  await buyer.getByPlaceholder("Napiši poruku…").fill(msg);
  await buyer.getByRole("button", { name: "Pošalji", exact: true }).click();
  await expect(buyer.locator("main").getByText(msg).last()).toBeVisible();
  const url = buyer.url();

  const seller = await (await browser.newContext()).newPage();
  await login(seller, USERS.marko, "/poruke");
  await expect(seller.getByText(msg).first()).toBeVisible();
  await seller.goto(url.replace(/^.*\/poruke/, "/poruke"));
  const reply = `Jeste, šaljem ${Date.now()}`;
  await seller.getByPlaceholder("Napiši poruku…").fill(reply);
  await seller.getByRole("button", { name: "Pošalji", exact: true }).click();

  // Kupac dobija odgovor kroz polling bez osvježavanja
  await expect(buyer.locator("main").getByText(reply).last()).toBeVisible({ timeout: 20_000 });
});

test("tuđi razgovor se ne može otvoriti", async ({ page }) => {
  await login(page, USERS.lejla);
  const res = await page.request.get("/api/conversations/ne-postoji/messages");
  expect(res.status()).toBe(404);
  const bad = await page.request.get("/api/conversations/x/messages?after=nije-datum");
  expect([400, 404]).toContain(bad.status());
});

test("lajk se pamti u Mom ormaru", async ({ page }) => {
  await login(page, USERS.lejla);
  await page.goto("/kategorije/sve?q=kačket");
  const like = page.getByRole("button", { name: /Sačuvaj/ }).first();
  const before = await like.getAttribute("aria-pressed");
  const after = before === "true" ? "false" : "true";
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", after);
  await page.reload();
  await expect(page.getByRole("button", { name: /Sačuvaj/ }).first()).toHaveAttribute("aria-pressed", after);
});

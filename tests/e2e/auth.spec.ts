import { expect, test } from "@playwright/test";
import { USERS, login } from "./helpers";

test.describe("prijava", () => {
  test("pogrešna šifra i nepostojeći nalog daju istu jasnu poruku", async ({ page }) => {
    for (const email of [USERS.ana, "nema.me@test.ba"]) {
      await page.goto("/prijava");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Šifra", { exact: true }).fill("pogresna123");
      await page.getByRole("button", { name: "Prijavi se", exact: true }).click();
      await expect(page.locator("form [role=alert]")).toContainText("Pogrešan email ili šifra.");
      await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
      await expect(page).toHaveURL(/\/prijava/);
    }
  });

  test("neispravan email i prazna šifra se javljaju prije slanja", async ({ page }) => {
    await page.goto("/prijava");
    await page.getByLabel("Email").fill("ana@");
    await page.getByRole("button", { name: "Prijavi se", exact: true }).click();
    await expect(page.getByText("Email nije ispravan")).toBeVisible();
    await expect(page.getByText("Upiši šifru.")).toBeVisible();
  });

  test("prijava vraća na traženu stranicu", async ({ page }) => {
    await login(page, USERS.ana, "/moj-ormar");
    await expect(page).toHaveURL(/\/moj-ormar/);
    await expect(page.getByText("Ana Kovačević").first()).toBeVisible();
  });

  test("next parametar ne može voditi na drugi sajt", async ({ page }) => {
    await login(page, USERS.ana, "//evil.example");
    await expect(page).toHaveURL(/^http:\/\/localhost:3100\//);
  });

  test("šifra se može prikazati", async ({ page }) => {
    await page.goto("/prijava");
    const pass = page.getByLabel("Šifra", { exact: true });
    await expect(pass).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Prikaži šifru" }).click();
    await expect(pass).toHaveAttribute("type", "text");
  });
});

test.describe("registracija", () => {
  test("svako polje se provjerava i greška nestaje kad se ispravi", async ({ page }) => {
    await page.goto("/registracija");
    await page.getByRole("button", { name: "Registruj se" }).click();
    await expect(page.locator("form [role=alert]")).toContainText("Provjeri označena polja.");
    await expect(page.getByText("Upiši ime i prezime.")).toBeVisible();
    await expect(page.getByText("Upiši email.")).toBeVisible();
    await expect(page.getByText("Upiši šifru.")).toBeVisible();
    await expect(page.getByText("Ponovi šifru.")).toBeVisible();

    const name = page.getByLabel("Ime i prezime");
    await name.fill("Ana");
    await expect(page.getByText(/i ime i prezime/)).toBeVisible();
    await name.fill("Ana Test");
    await expect(page.getByText(/i ime i prezime/)).toBeHidden();

    await page.getByLabel("Email").fill("ana@email");
    await expect(page.getByText("Email nije ispravan")).toBeVisible();

    await page.getByLabel("Šifra", { exact: true }).fill("abcdefgh");
    await expect(page.getByText("Šifra mora sadržavati barem jedan broj.")).toBeVisible();
    await page.getByLabel("Ponovi šifru").fill("abcdefgx");
    await expect(page.getByText("Šifre se ne poklapaju.")).toBeVisible();
  });

  test("postojeći email nudi prijavu", async ({ page }) => {
    await page.goto("/registracija");
    await page.getByLabel("Ime i prezime").fill("Ana Kopija");
    await page.getByLabel("Email").fill(USERS.ana);
    await page.getByLabel("Šifra", { exact: true }).fill("tajna12345");
    await page.getByLabel("Ponovi šifru").fill("tajna12345");
    await page.getByRole("button", { name: "Registruj se" }).click();
    await expect(page.locator("form [role=alert]")).toContainText("Već imaš nalog s ovim emailom.");
    await expect(page.locator("form [role=alert]").getByRole("link", { name: "Prijavi se" })).toBeVisible();
  });

  test("ispravni podaci → odmah prijavljen, bez koda iz maila; zatim prijava istim podacima", async ({ page, browser }) => {
    const email = `novi-${Date.now()}@test.ba`;
    await page.goto("/registracija");
    await page.getByLabel("Ime i prezime").fill("Novi Korisnik");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Šifra", { exact: true }).fill("tajna12345");
    await page.getByLabel("Ponovi šifru").fill("tajna12345");
    await page.getByRole("button", { name: "Registruj se" }).click();
    await expect(page).toHaveURL(/\/moj-ormar/, { timeout: 20_000 });
    await expect(page.getByText("Novi Korisnik").first()).toBeVisible();

    const fresh = await (await browser.newContext()).newPage();
    await fresh.goto("/prijava");
    await fresh.getByLabel("Email").fill(email.toUpperCase());
    await fresh.getByLabel("Šifra", { exact: true }).fill("tajna12345");
    await fresh.getByRole("button", { name: "Prijavi se", exact: true }).click();
    await expect(fresh).toHaveURL(/\/moj-ormar/, { timeout: 20_000 });
  });

  test("server odbija neispravnu registraciju i kad se zaobiđe forma", async ({ request }) => {
    const res = await request.post("/api/auth/sign-up/email", {
      data: { name: "<b>x</b>", email: "los-email", password: "123" },
      headers: { origin: "http://localhost:3100" },
    });
    expect(res.status()).toBe(400);
  });

  test("stari link /potvrda vodi u ormar", async ({ page }) => {
    await page.goto("/potvrda?kod=123456");
    await expect(page).toHaveURL(/\/(moj-ormar|prijava)/);
  });
});

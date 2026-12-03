import { expect, type Page } from "@playwright/test";

export const PASSWORD = "demo1234";
export const USERS = { ana: "ana@demo.ba", marko: "marko@demo.ba", lejla: "lejla@demo.ba", demo: "demo@dvaput.ba" } as const;

export async function login(page: Page, email: string, next = "/") {
  await page.goto(`/prijava?next=${encodeURIComponent(next)}`);
  await page.getByPlaceholder("ime@email.com").fill(email);
  await page.getByPlaceholder("••••••••").fill(PASSWORD);
  await page.getByRole("button", { name: "Prijavi se", exact: true }).click();
  await expect(page).not.toHaveURL(/\/prijava/, { timeout: 20_000 });
}

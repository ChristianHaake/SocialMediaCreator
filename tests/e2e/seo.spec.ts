import { expect, test } from "@playwright/test";

test("localized lesson is readable and links to the editor", async ({ page }) => {
  await page.goto("/de/unterricht/quellenpruefung");
  await expect(page.getByRole("heading", { level: 1, name: "Quellen in sozialen Medien prüfen" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lernziel" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reflexionsfragen" })).toBeVisible();
  await expect(page.getByRole("link", { name: "SocialMediaCreator öffnen" })).toHaveAttribute("href", "/");
  await expect(page).toHaveTitle("Quellen in sozialen Medien prüfen · SocialMediaCreator");
});

test("locale selection moves to a stable editorial URL", async ({ page }) => {
  await page.goto("/de/lehrkraefte");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/educators$/);
  await expect(page.getByRole("heading", { level: 1, name: "Information for educators" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Information for educators" })).toBeVisible();
});

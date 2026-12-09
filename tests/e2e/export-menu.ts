import { type Page } from "@playwright/test";

// The export formats live in one dropdown next to the "Exportieren" button.
// The labels are translated, so the helpers match on the format name only.
export function exportTrigger(page: Page) {
  return page.getByRole("button", { name: /export/i });
}

export function exportMenuItem(page: Page, format: string) {
  return page.getByRole("menuitem", { name: new RegExp(format, "i") });
}

export async function openExportMenu(page: Page) {
  await exportTrigger(page).click();
  await page.getByRole("menu").waitFor({ state: "visible" });
}

export async function pickExportFormat(page: Page, format: string) {
  await openExportMenu(page);
  await exportMenuItem(page, format).click();
}

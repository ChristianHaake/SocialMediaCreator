import { expect, test } from "@playwright/test";
import { expectCreatorFooter } from "../creator/creator-footer-contract";
import { copyFor } from "../../src/creator/creator-copy";


test.beforeEach(async ({ context }) => {
  await context.route("https://static.cloudflareinsights.com/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
});

for (const locale of ["de", "en", "fr", "es", "nl"]) {
  test.describe(locale, () => {
    test.use({ locale });
    test("footer arranges the credit and three actions across screen sizes", async ({ page }) => {
      await page.goto("/");
      const footer = page.getByRole("contentinfo");
      const credit = footer.getByRole("link", { name: "haak3", exact: true });
      const navLinks = footer.getByRole("navigation").getByRole("link");
      const actions = footer.locator("[data-creator-footer-inner] > nav a, [data-creator-footer-inner] > a");
      await expect(footer.getByRole("link")).toHaveCount(4);
      await expect(credit).toHaveAttribute("href", "https://haak3.de/");
      await expect(navLinks).toHaveCount(2);
      await expect(actions).toHaveCount(3);
      expect(await actions.evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual([
        "/unterstuetzung",
        "https://haak3.de/apps-fur-die-schule/",
        "https://github.com/ChristianHaake/SocialMediaCreator",
      ]);

      for (const width of [320, 360, 1280]) {
        await page.setViewportSize({ width, height: 840 });
        await expectCreatorFooter(page, copyFor(locale).moreApps);
        const [support, directory, source] = await Promise.all(
          (await actions.all()).map((link) => link.boundingBox()),
        );
        const creditBounds = (await credit.boundingBox())!;
        expect(support).not.toBeNull();
        expect(directory).not.toBeNull();
        expect(source).not.toBeNull();
        expect(support!.x + support!.width).toBeLessThanOrEqual(directory!.x + 1);
        expect(directory!.x + directory!.width).toBeLessThanOrEqual(source!.x + 1);
        expect(Math.abs(support!.y - directory!.y)).toBeLessThanOrEqual(2);
        expect(Math.abs(directory!.y - source!.y)).toBeLessThanOrEqual(2);
        if (width <= 360) {
          expect(creditBounds.y + creditBounds.height).toBeLessThanOrEqual(support!.y + 1);
        } else {
          expect(Math.abs(creditBounds.y + creditBounds.height / 2 - (support!.y + support!.height / 2)))
            .toBeLessThanOrEqual(3);
        }
      }
    });
  });
}

import { test, expect } from "@playwright/test";

test("floating feedback opens after favoriting, dismisses easily and does not nag", async ({ page }) => {
  test.skip(process.env.TEST_VARIANT !== "learning");
  await page.goto("/");
  const launcher = page.getByRole("button", { name: "Feedback", exact: true });
  const panel = page.getByRole("dialog", { name: "War MarketBites hilfreich?" });
  await expect(launcher).toBeVisible();
  await expect(panel).toHaveCount(0);
  // Looking at the widget manually must not consume the automatic invitation.
  await launcher.click();
  await page.getByRole("button", { name: "Feedback schließen" }).click();
  await page.getByRole("button", { name: "Almhütte Markmann merken", exact: true }).click();
  await expect(panel).toBeVisible();
  await panel.getByRole("textbox", { name: /Kommentar/ }).fill("Ein Entwurf");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(launcher).toBeFocused();
  await expect(launcher).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Almhütte Markmann aus Merkliste entfernen", exact: true }).click();
  await page.getByRole("button", { name: "Almhütte Markmann merken", exact: true }).click();
  await expect(panel).toHaveCount(0);
  await launcher.click();
  await expect(panel.getByRole("textbox", { name: /Kommentar/ })).toHaveValue("Ein Entwurf");
  await page.getByRole("button", { name: "Feedback schließen" }).click();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Almhütte Markmann aus Merkliste entfernen", exact: true }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: "Almhütte Markmann merken", exact: true }).click();
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Feedback schließen" }).click();
  const position = await launcher.boundingBox();
  const viewport = page.viewportSize()!;
  expect(position!.x + position!.width).toBeLessThanOrEqual(viewport.width);
  if (viewport.width <= 760) {
    const navigation = await page.locator(".mobile-nav").boundingBox();
    expect(position!.y + position!.height).toBeLessThan(navigation!.y);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

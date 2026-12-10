import { test, expect } from "@playwright/test";

const tile = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=", "base64");

test("map markers, favorites, walking navigation and live location", async ({ page, context }, info) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 50.7344, longitude: 7.0994, accuracy: 12 });
  // Keep tests deterministic and avoid traffic to the public tile service.
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: tile }));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/");
  await page.getByRole("button", { name: "Almhütte Markmann merken", exact: true }).click();
  if (process.env.TEST_VARIANT === "learning")
    await page.getByRole("button", { name: "Feedback schließen" }).click();
  const nav = page.locator(info.project.name.startsWith("mobile") ? ".mobile-nav" : ".desktop-nav");
  await nav.getByRole("button", { name: "Karte", exact: true }).click();
  await expect(page.locator(".stand-map-marker")).toHaveCount(17);
  await expect(page.locator(".favorite-marker")).toHaveCount(1);
  await expect(page.getByRole("status")).toContainText("Genauigkeit ca. 12 m");
  await expect(page.getByRole("button", { name: "Mein Standort", exact: true })).toBeEnabled();
  await page.locator(".favorite-marker").click();
  await expect(page.getByRole("heading", { name: "Almhütte Markmann", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Zu Fuß navigieren/ })).toHaveCount(0);
  await page.getByRole("button", { name: "♥ Gemerkt", exact: true }).click();
  await expect(page.locator(".favorite-marker")).toHaveCount(0);
  await page.getByRole("button", { name: "♡ Merken", exact: true }).click();
  await expect(page.locator(".favorite-marker")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("button", { name: "Stand ansehen", exact: true }).click();
  await expect(page.getByRole("link", { name: /Zu Fuß navigieren/ })).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=50.73403,7.09937&travelmode=walking");
  await nav.getByRole("button", { name: "Karte", exact: true }).click();
  await expect(page.locator(".stand-map-marker")).toHaveCount(17);
  expect(errors).toEqual([]);
});

test("denied location keeps the map centered on stands and navigation usable", async ({ page }, info) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { value: {
      watchPosition: (_success: unknown, error: (value: { code: number }) => void) => { setTimeout(() => error({ code: 1 }), 0); return 1; },
      clearWatch: () => {},
    }});
  });
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: tile }));
  await page.goto("/");
  const nav = page.locator(info.project.name.startsWith("mobile") ? ".mobile-nav" : ".desktop-nav");
  await nav.getByRole("button", { name: "Karte", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Standortzugriff abgelehnt");
  await expect(page.locator(".stand-map-marker")).toHaveCount(17);
  await expect(page.getByRole("button", { name: "Mein Standort", exact: true })).toBeDisabled();
  await page.locator(".stand-map-marker").first().click();
  await expect(page.getByRole("button", { name: "Stand ansehen", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Zu Fuß navigieren/ })).toHaveCount(0);
});

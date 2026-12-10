import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("mobile-ready browsing, progressive gallery, favorites and real voting", async ({
  page,
}, info) => {
  const errors: string[] = [],
    external: string[] = [],
    imageRequests: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (r.url().startsWith("http") && !r.url().startsWith(String(info.project.use.baseURL)))
      external.push(r.url());
    if (r.url().includes("/media/")) imageRequests.push(r.url());
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Market Bites Food & Drinks" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("MarketBites · Dein Markt. Dein Geschmack.");
  await expect(page.getByRole("link", { name: "MarketBites – Startseite" })).toBeVisible();
  await expect(page.locator(".stand-card")).toHaveCount(17);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await mkdir("screenshots", { recursive: true });
  // WebKit's screenshot helper injects a stylesheet that strict CSP correctly rejects.
  // Keep Safari's console checks strict; capture visual references in Chromium instead.
  if (info.project.name !== "mobile-safari")
    await page.screenshot({
      path: `screenshots/${info.project.name}-home.png`,
      fullPage: false,
      caret: "initial",
    });
  await expect(page.getByText("BONN IM WINTER", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Glühwein & Atmosphäre. Zwei Wertungen. Dein Urteil.", {
      exact: true,
    }),
  ).toHaveCount(0);
  expect(
    (await page.context().cookies()).some((c) => c.name === "bg_visitor"),
  ).toBeFalsy();
  // Only list thumbnails can be requested before opening details, never gallery originals.
  const bootstrap = await (await page.request.get("/api/bootstrap")).json();
  const covers = new Set(
    bootstrap.stands.map((s: { thumbnail: string }) => s.thumbnail),
  );
  expect(
    imageRequests.every((url) => covers.has(new URL(url).pathname)),
  ).toBeTruthy();
  expect(imageRequests.length).toBeGreaterThan(0);
  expect(imageRequests.length).toBeLessThan(17);
  const firstCover = page.locator(".stand-card .cover-photo img").first();
  await expect(firstCover).toHaveAttribute("src", /^\/media\/.+\.webp$/);
  await expect.poll(() => firstCover.evaluate((image: HTMLImageElement) =>
    image.complete && image.naturalWidth > 0,
  )).toBeTruthy();
  await page.getByRole("searchbox").fill("Almhütte");
  await expect(page.locator(".stand-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Almhütte Markmann merken", exact: true })
    .click();
  if (process.env.TEST_VARIANT === "learning")
    await page.getByRole("button", { name: "Feedback schließen" }).click();
  const nav = page.locator(
    info.project.name.startsWith("mobile") ? ".mobile-nav" : ".desktop-nav",
  );
  await nav.getByRole("button", { name: /Merkliste/ }).click();
  await expect(page.locator(".stand-card")).toHaveCount(1);
  await page.reload();
  await nav.getByRole("button", { name: /Merkliste/ }).click();
  await expect(page.locator(".stand-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Almhütte Markmann ansehen" }).click();
  await expect(
    page.getByRole("heading", { name: "Almhütte Markmann", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".gallery-slide")).toHaveCount(7);
  const firstGalleryImage = page.locator(".gallery img").first();
  await expect(firstGalleryImage).toHaveAttribute("src", /^\/media\/.+\.webp$/);
  await expect.poll(() => firstGalleryImage.evaluate((image: HTMLImageElement) =>
    image.complete && image.naturalWidth > 0,
  )).toBeTruthy();
  expect(await page.locator(".gallery img").count()).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Nächstes Bild" }).click();
  await expect(page.locator(".gallery-controls")).toContainText("2 / 7");
  await expect(page.locator(".gallery img")).toHaveCount(3);
  if (info.project.name !== "mobile-safari")
    await page.screenshot({
      path: `screenshots/${info.project.name}-detail.png`,
      fullPage: false,
      caret: "initial",
    });
  await page.getByRole("button", { name: "Jetzt bewerten" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Bewertung abgeben" }),
  ).toBeDisabled();
  await page
    .getByRole("radio", { name: "4 Sterne – Geschmack", exact: true })
    .check();
  await page
    .getByRole("radio", { name: "5 Sterne – Atmosphäre", exact: true })
    .check();
  // The price is optional, but an entered value must be plausible.
  const price = page.getByRole("textbox", { name: /Preis pro Portion \/ Getränk/ });
  await expect(
    page.getByRole("button", { name: "Bewertung abgeben" }),
  ).toBeEnabled();
  await price.fill("45");
  await expect(dialog.getByRole("alert")).toContainText("zwischen 1 € und 15 €");
  await expect(
    page.getByRole("button", { name: "Bewertung abgeben" }),
  ).toBeDisabled();
  await price.fill("4,5");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  if (info.project.name !== "mobile-safari")
    await page.screenshot({
      path: `screenshots/${info.project.name}-rating.png`,
      fullPage: false,
      caret: "initial",
    });
  await page.getByRole("button", { name: "Bewertung abgeben" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText("Dein Urteil zählt.")).toHaveCount(0);
  expect(
    (await page.context().cookies()).some(
      (c) => c.name === "bg_visitor" && c.httpOnly,
    ),
  ).toBeTruthy();
  await expect(page.locator(".your-vote")).toContainText("4/5");
  await expect(page.locator(".your-vote")).toContainText("5/5");
  await expect(page.locator(".your-vote")).toContainText("Preis 4,50");
  await expect(page.locator(".detail-info .price-tag")).toContainText(
    /Preis \d{1,2},\d{2}\s€ · \d+ Angaben?/,
  );
  await page.reload();
  await expect(page.locator(".your-vote")).toContainText("4/5");
  await expect(page.locator(".your-vote")).toContainText("Preis 4,50");
  await page.getByRole("button", { name: "Bewertung ändern" }).click();
  await expect(
    page.getByRole("radio", { name: "4 Sterne – Geschmack", exact: true }),
  ).toBeChecked();
  await expect(price).toHaveValue("4,50");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await page.getByRole("button", { name: "Alle Stände", exact: true }).click();
  await nav.getByRole("button", { name: "Bestbewertet", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Bestbewertet", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Geschmack", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Atmosphäre", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Atmosphäre", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test("filters, empty states, safe favorites and small-screen layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 740 });
  await page.goto("/");
  await expect(page.locator(".stand-card")).toHaveCount(17);
  const first = await page.locator(".stand-card").nth(0).boundingBox();
  const second = await page.locator(".stand-card").nth(1).boundingBox();
  expect(first!.x).toBe(second!.x);
  expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("combobox").selectOption("Friedensplatz");
  await expect(page.locator(".stand-card")).toHaveCount(1);
  await expect(page.locator(".stand-card")).toContainText("Engel-Treff");
  await page.getByRole("searchbox").fill("does-not-exist");
  await expect(page.locator(".empty-state")).toBeVisible();
  await page.getByRole("button", { name: "Alle Stände entdecken" }).click();
  await expect(page.locator(".stand-card")).toHaveCount(17);
  await page
    .locator(".mobile-nav")
    .getByRole("button", { name: "Merkliste" })
    .click();
  await expect(page.locator(".empty-state")).toContainText(
    "Platz für Vorfreude",
  );
  await page.locator(".info-button").click();
  const info = page.getByRole("dialog", { name: "Über die App & Datenschutz" });
  await expect(info).toBeVisible();
  await expect(info).toContainText("Deine Daten");
  await expect(
    info.getByRole("link", { name: "Vollständige Datenschutzerklärung" }),
  ).toHaveAttribute("href", "/datenschutz");
  const headerContent = await info.textContent();
  await page.keyboard.press("Escape");
  await expect(info).not.toBeVisible();
  await page
    .locator(".site-footer")
    .getByRole("button", { name: "Über die App & Datenschutz" })
    .click();
  await expect(info).toBeVisible();
  expect(await info.textContent()).toBe(headerContent);
  await page.keyboard.press("Escape");
  await expect(info).not.toBeVisible();
  await page.getByRole("link", { name: "Impressum", exact: true }).click();
  await expect(page).toHaveURL(/\/impressum$/);
  await expect(
    page.getByRole("heading", { name: "Impressum", exact: true }),
  ).toBeVisible();
  await expect(page.locator("main")).toContainText("Tavon GmbH");
  await expect(page.locator("main")).toContainText(
    "Geschäftsführer Matthias Lübken",
  );
  await expect(page.locator("main")).toContainText("HRB 31034");
  await expect(
    page.getByRole("link", { name: "info@tavon.ai" }),
  ).toHaveAttribute("href", "mailto:info@tavon.ai");
  await page.getByRole("link", { name: "Datenschutz", exact: true }).click();
  await expect(page).toHaveURL(/\/datenschutz$/);
  await expect(
    page.getByRole("heading", { name: "Datenschutzerklärung", exact: true }),
  ).toBeVisible();
  await expect(page.locator("main")).toContainText("Cloudflare");
  await expect(page.locator("main")).toContainText("Art. 21 DSGVO");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("failed API requests have a working retry state", async ({ page }) => {
  let fail = true;
  await page.route("**/api/bootstrap", (route) =>
    fail
      ? route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: "Testweise offline." }),
        })
      : route.continue(),
  );
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Testweise offline.");
  fail = false;
  await page.getByRole("button", { name: "Erneut versuchen" }).click();
  await expect(page.locator(".stand-card")).toHaveCount(17);
});

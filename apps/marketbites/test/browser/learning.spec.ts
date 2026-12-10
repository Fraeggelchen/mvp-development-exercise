import { test, expect } from "@playwright/test";

const learning = process.env.TEST_VARIANT === "learning";

test("core excludes the learning UI and routes", async ({ page }) => {
  test.skip(learning);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "War MarketBites hilfreich?" })).toHaveCount(0);
  expect((await page.request.get("/learning")).status()).toBe(404);
  expect((await page.request.get("/api/learning")).status()).toBe(404);
  expect((await page.request.post("/api/events", { data: {} })).status()).toBe(404);
});

test("feedback retries preserve input and public dashboard renders text safely", async ({ page }) => {
  test.skip(!learning);
  await page.goto("/");
  const comment = `Demo ${crypto.randomUUID()} <img src=x onerror=alert(1)>`;
  await page.getByRole("button", { name: "Feedback", exact: true }).click();
  await page.getByRole("radio", { name: "Ja", exact: true }).check();
  await page.getByRole("textbox", { name: /Kommentar/ }).fill(comment);
  await page.route("**/api/feedback", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Feedback senden" }).click();
  await expect(page.getByRole("alert")).toContainText("erneut senden");
  await expect(page.getByRole("textbox", { name: /Kommentar/ })).toHaveValue(comment);
  await page.getByRole("button", { name: "Feedback senden" }).click();
  await expect(page.getByRole("status")).toContainText("Danke");
  await page.goto("/learning");
  await expect(page.getByRole("heading", { name: "Learning-Dashboard" })).toBeVisible();
  await expect(page.getByRole("cell", { name: comment, exact: true })).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("cell", { name: comment, exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("actual detail opens track once, retries reuse event IDs and tracking never blocks browsing", async ({ page }) => {
  test.skip(!learning);
  const events: { id: string; name: string; standId: string }[] = [];
  await page.route("**/api/events", async (route) => {
    events.push(route.request().postDataJSON());
    // Simulate a lost acknowledgment after the server committed the first event.
    if (events.length === 1) {
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await page.goto("/");
  const before = await (await page.request.get("/api/learning")).json();
  await page.getByRole("button", { name: "Almhütte Markmann ansehen" }).click();
  await expect(page.getByRole("heading", { name: "Almhütte Markmann", exact: true })).toBeVisible();
  await expect.poll(() => events.length).toBe(2);
  expect(events[0]).toEqual(events[1]);
  await page.getByRole("button", { name: "Nächstes Bild" }).click();
  const after = await (await page.request.get("/api/learning")).json();
  expect(after.totals.stand_viewed).toBe(before.totals.stand_viewed + 1);
  expect(events.length).toBe(2);
  await page.getByRole("button", { name: "Jetzt bewerten" }).click();
  await page.getByRole("radio", { name: "4 Sterne – Geschmack", exact: true }).check();
  await page.getByRole("radio", { name: "5 Sterne – Atmosphäre", exact: true }).check();
  await page.getByRole("button", { name: "Bewertung abgeben" }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.getByRole("dialog", { name: "War MarketBites hilfreich?" })).toBeVisible();
  await page.getByRole("button", { name: "Feedback schließen" }).click();
  const created = await (await page.request.get("/api/learning")).json();
  expect(created.totals.rating_created).toBe(before.totals.rating_created + 1);
  await page.getByRole("button", { name: "Bewertung ändern" }).click();
  await page.getByRole("radio", { name: "3 Sterne – Geschmack", exact: true }).check();
  await page.getByRole("button", { name: "Bewertung aktualisieren" }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.getByRole("dialog", { name: "War MarketBites hilfreich?" })).toHaveCount(0);
  const edited = await (await page.request.get("/api/learning")).json();
  expect(edited.totals.rating_created).toBe(created.totals.rating_created);
  await page.getByRole("button", { name: "Alle Stände", exact: true }).click();
  await page.getByRole("button", { name: "Almhütte Markmann ansehen" }).click();
  await expect.poll(() => events.length).toBe(3);
  expect(events[2].id).not.toBe(events[0].id);
  await page.unroute("**/api/events");
  await page.route("**/api/events", (route) => route.abort());
  await page.getByRole("button", { name: "Alle Stände", exact: true }).click();
  await page.getByRole("button", { name: "Almhütte Markmann ansehen" }).click();
  await expect(page.getByRole("heading", { name: "Almhütte Markmann", exact: true })).toBeVisible();
});

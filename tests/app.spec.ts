import { test, expect, type Page } from "@playwright/test";
async function ready(page: Page) {
  await expect(page.locator(".map")).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
async function shot(page: Page, name: string) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: "docs/screenshots/" + name + ".png", animations: "disabled" });
}
async function english(page: Page) {
  await page.goto("./");
  await ready(page);
  await page.locator(".language").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
}
test("map movements, direct selection, filters, subpath and persistent preferences", async ({ page }) => {
  await english(page);
  const map = page.locator(".map");
  const old = page.url();
  await page.mouse.move(660, 320);
  await page.mouse.down();
  await page.mouse.move(680, 370, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => page.url()).not.toBe(old);
  const zoom = Number(await map.getAttribute("data-zoom"));
  await page.getByTitle("Zoom in").click();
  await expect.poll(async () => Number(await map.getAttribute("data-zoom"))).toBeGreaterThan(zoom);
  await page.locator('[data-id="teatr"]').click();
  await expect(page.locator("h2")).toContainText("Teatr");
  await page.getByTitle("Close panel").click();
  await page.getByRole("button", { name: "Line 4", exact: true }).click();
  await expect(page.locator("aside")).toContainText("Mehrabad");
  await expect(page).toHaveURL(/demo\/#line=4/);
  await page.getByTitle("Toggle theme").click();
  await page.reload();
  await ready(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("h2")).toHaveText("Line 4");
  await page.getByTitle("Fit network").click();
  await expect(page.locator("[data-id=hashtgerd]")).toHaveCount(1);
});
test("Persian search and a station proposal", async ({ page }) => {
  await page.goto("./");
  await ready(page);
  const search = page.locator(".primarySearch input");
  await search.fill("تجريش");
  await page.locator(".results button").first().click();
  await expect(page.locator("h2")).toHaveText("تجریش");
  await expect(page).toHaveURL(/station=tajrish/);
  await page.getByText("پیشنهاد اصلاح").click();
  await page.locator("input[type=url]").fill("https://www.openstreetmap.org/");
  const marker = page.locator('circle[stroke="#f36a20"]');
  const box = await marker.boundingBox();
  if (!box) throw Error("Missing proposal marker");
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 55, y + 33, { steps: 5 });
  await page.mouse.up();
  await page.getByText("پیش‌نمایش پیشنهاد").click();
  const data = JSON.parse(await page.locator("pre").innerText());
  expect(data.stationId).toBe("tajrish");
  expect(data.lon).toBeGreaterThan(51.4337);
  const dl = page.waitForEvent("download");
  await page.locator("a[download]").click();
  expect((await dl).suggestedFilename()).toBe("proposal.json");
  await page.getByText("جدید", { exact: true }).click();
  await page.getByText("پیش‌نمایش پیشنهاد").click();
  await expect(page.getByRole("alert")).toBeVisible();
});
test("subpath service worker reload, offline search, details, language, route and data", async ({
  page,
  context,
}) => {
  await page.goto("./#station=parand");
  await ready(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await expect(page.locator("h2")).toContainText("پرند");
  await page.locator(".language").click();
  await page.getByText("Start here").click();
  await page.getByPlaceholder("Destination").fill("Tajrish");
  await page.getByPlaceholder("Destination").press("Enter");
  await page.getByText("Fewest transfers").click();
  await expect(page.locator(".leg")).toHaveCount(2);
  await page.getByTitle("Reverse journey").click();
  await expect(page).toHaveURL(/from=tajrish&to=parand/);
  await page.reload();
  await ready(page);
  await expect(page.locator(".leg")).toHaveCount(2);
  await page.getByTitle("Close panel").click();
  await page.locator('.palette button[aria-label="Line 7"]').click();
  await expect(page.locator("aside")).toContainText("Takhti");
  await page.getByTitle("Open data").click();
  await page.getByText("Only records needing review").click();
  await expect(page.locator("aside .row")).toHaveCount(10);
  await expect(page.locator("aside a[download]")).toHaveCount(3);
  await expect(page.locator(".toast")).toHaveCount(0);
});
test("city layer failure and permission denial", async ({ page, context }) => {
  await context.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: (_: unknown, no: (e: { code: number }) => void) => no({ code: 1 }) },
    }),
  );
  await english(page);
  await page.getByTitle("City map").click();
  await expect(page.getByRole("status")).toContainText("unavailable");
  await expect(page.locator(".tiles")).toHaveCount(0);
  await page.getByTitle("Nearby stations").click();
  await expect(page.getByRole("status")).toContainText("denied");
});
test("geolocation only after interaction", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.80465, longitude: 51.43365 });
  await english(page);
  await expect(page.locator("aside")).toHaveCount(0);
  await page.getByTitle("Nearby stations").click();
  await expect(page.locator("aside .row").first()).toContainText("Tajrish");
});
test("mobile pinch, planning and sharing", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await page.goto("http://127.0.0.1:4175/demo/");
  await ready(page);
  const client = await page.context().newCDPSession(page);
  const zoom = async () => Number(await page.locator(".map").getAttribute("data-zoom"));
  const before = await zoom();
  for (let n = 0; n < 6; n++)
    await client.send("Input.dispatchTouchEvent", {
      type: n ? "touchMove" : "touchStart",
      touchPoints: [
        { x: 135 - 10 * n, y: 340, id: 1 },
        { x: 235 + 10 * n, y: 340, id: 2 },
      ],
    });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(zoom).toBeGreaterThan(before);
  await page.locator(".routeBtn").tap();
  for (const [i, name] of ["تجریش", "پرند"].entries()) {
    const input = page.locator(".fields input").nth(i);
    await input.fill(name);
    await input.press("Enter");
  }
  await expect(page.locator(".summary")).toBeVisible();
  await page.locator(".switch button").last().tap();
  await expect(page).toHaveURL(/from=tajrish&to=parand&few=1/);
  await shot(page, "journey-fa");
  await page.close();
});
for (const [width, height] of [
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [390, 844],
  [360, 800],
]) {
  test("layouts " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await ready(page);
    for (const lang of ["fa", "en"]) {
      if (lang === "en") {
        await page.locator(".language").click();
        await page.getByTitle("Toggle theme").click();
      }
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator(".toast")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await shot(page, width + "-" + lang);
      const overlap = await page.locator(".label").evaluateAll((nodes) => {
        const rects = nodes.map((x) => x.getBoundingClientRect());
        return rects.filter((a, i) =>
          rects
            .slice(i + 1)
            .some(
              (b) =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4,
            ),
        ).length;
      });
      expect(overlap).toBeLessThan(3);
    }
    await page.goto("./#station=imam-khomeini");
    await expect(page.locator("h2")).toContainText("Imam Khomeini");
    const panel = await page.locator("aside").boundingBox();
    expect(panel && panel.x + panel.width).toBeLessThanOrEqual(width + 1);
    if (width === 390 || width === 1280) await shot(page, "station-" + width);
  });
}
test("entrance metadata and static GitHub links", async ({ page }) => {
  await english(page);
  await page.goto("./#station=tajrish");
  await page.getByText("Mapped entrances", { exact: false }).click();
  await expect(page.getByRole("link", { name: "Qods Square" })).toBeVisible();
  await page.getByText("Zoom to entrances").click();
  await expect(page.locator(".map").getByText("Qods Square")).toHaveCount(1);
  if (process.env.VITE_REPOSITORY) {
    const url = "https://github.com/" + process.env.VITE_REPOSITORY;
    await expect(page.getByText("Edit on GitHub")).toHaveAttribute(
      "href",
      url + "/edit/main/data/networks/tehran/stations/tajrish.json",
    );
    const link = await page.getByText("GitHub Issue").getAttribute("href");
    expect(link).toContain("/issues/new?template=station.yml");
    expect(link && new URL(link).searchParams.get("context")).toContain("tajrish");
  }
});
test("optional basemap places only viewport tiles and can return to minimal", async ({
  page,
  context,
}) => {
  await context.route("https://tile.openstreetmap.org/**", (r) =>
    r.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    }),
  );
  await english(page);
  await page.getByTitle("City map").click();
  await expect(page.locator(".tiles img").first()).toBeVisible();
  expect(await page.locator(".tiles img").count()).toBeLessThan(80);
  await page.getByTitle("City map").click();
  await expect(page.locator(".tiles")).toHaveCount(0);
});

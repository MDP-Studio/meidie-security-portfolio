const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const widths = [320, 350, 360, 375, 390, 450, 768, 780, 781, 820, 1024, 1051, 1440];
const home = pathToFileURL(path.resolve(__dirname, "../index.html"));

async function checkBounds(page, state) {
  const { width, content, overflow } = await page.evaluate(() => {
    const bad = [...document.querySelectorAll("main :is(a, button, summary, h1, h2, h3, figure, img), header a, footer a")]
      .filter(node => {
        const box = node.getBoundingClientRect();
        return box.width && (box.left < -1 || box.right > innerWidth + 1);
      }).map(node => node.outerHTML.slice(0, 80));
    return { width: innerWidth, content: document.documentElement.scrollWidth, overflow: bad };
  });
  assert.equal(content, width, state + " page overflow at " + width);
  assert.deepEqual(overflow, [], state + " clipped elements at " + width);
}

async function checkScreens(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const file of ["index.html", "evidence.html", "security.html"]) {
    await page.goto(new URL(file, home).href);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.querySelectorAll("details").forEach(item => { item.open = false; }));
      await checkBounds(page, file);
      if (file === "index.html") {
        const first = page.getByRole("button", { name: "PhishAnalyze" });
        const second = page.getByRole("button", { name: "PayShield" });
        const viewer = page.locator(".case-viewer");
        await first.focus();
        await page.keyboard.press("Tab");
        assert.ok(await second.evaluate(node => node.matches(":focus-visible")));
        const field = await viewer.boundingBox();
        await page.keyboard.press("Enter");
        assert.equal(await second.getAttribute("aria-pressed"), "true");
        assert.ok(await page.locator("#phish-view").isHidden());
        assert.ok(await page.getByText("DO_NOT_PAY", { exact: true }).isVisible());
        await checkBounds(page, "PayShield");
        const after = await viewer.boundingBox();
        assert.ok(Math.abs(after.height - field.height) < 1, "viewer height changed at " + width);
        await first.press("Space");
        assert.ok(await page.locator("#phish-view").isVisible());
        assert.ok(await page.locator("#pay-view").isHidden());
        assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      }
      await page.evaluate(() => document.querySelectorAll("details").forEach(item => { item.open = true; }));
      await checkBounds(page, file + " expanded");
    }
    for (const image of await page.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(img => img.decode());
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkFallback(browser) {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
  await page.goto(home.href);
  assert.ok(await page.locator(".case-controls").isHidden());
  for (const selector of ["#phish-view", "#pay-view", ".machine .flag"]) {
    assert.ok(await page.locator(selector).isVisible());
  }
  await page.locator("#rmm-hunter summary").click();
  assert.ok(await page.locator("#rmm-hunter img").isVisible());
  await checkBounds(page, "JavaScript disabled");
  await page.close();
}

async function checkMotion(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 410 }, reducedMotion: "no-preference" });
  await page.goto(home.href);
  const machine = page.locator(".machine");
  assert.equal(await machine.getAttribute("class"), "machine");
  await machine.scrollIntoViewIfNeeded();
  await page.waitForSelector(".machine.is-ready");
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector(".scan")).opacity) > .5);
  await page.waitForFunction(() => {
    const scan = document.querySelector(".scan");
    const badge = document.querySelector(".flag");
    return getComputedStyle(scan).opacity === "0" && badge.getBoundingClientRect().width > 4;
  });
  await page.close();
}

(async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROME_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
    : { channel: "chrome" });
  try {
    await checkScreens(browser);
    await checkFallback(browser);
    await checkMotion(browser);
    console.log("3 pages at " + widths.length + " widths plus keyboard, motion and no-script checks passed.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

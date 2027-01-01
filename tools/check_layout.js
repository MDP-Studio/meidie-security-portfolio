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
        const first = page.getByRole("button", { name: "PayShield" });
        const second = page.getByRole("button", { name: "PhishAnalyze" });
        const controls = page.locator(".case-controls");
        await first.press("Space");
        assert.equal(await first.getAttribute("aria-pressed"), "true");
        assert.ok(await page.locator("#phish-view").isHidden());
        assert.ok(await page.getByText("DO_NOT_PAY", { exact: true }).isVisible());
        await checkBounds(page, "PayShield");
        await page.keyboard.press("Tab");
        assert.ok(await second.evaluate(node => node.matches(":focus-visible")));
        const field = await controls.boundingBox();
        await page.keyboard.press("Enter");
        assert.equal(await second.getAttribute("aria-pressed"), "true");
        assert.equal(new URL(page.url()).hash, "#phishanalyze");
        assert.ok(await page.locator("#phish-view").isVisible());
        assert.ok(await page.locator("#pay-view").isHidden());
        await checkBounds(page, "PhishAnalyze");
        const after = await controls.boundingBox();
        assert.ok(Math.abs(after.y - field.y) < 1, "controls moved at " + width);
        await first.press("Space");
        assert.equal(new URL(page.url()).hash, "#payshield");
        assert.ok(await page.locator("#pay-view").isVisible());
        assert.ok(await page.locator("#phish-view").isHidden());
        assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      }
      await page.evaluate(() => document.querySelectorAll("details").forEach(item => { item.open = true; }));
      await checkBounds(page, file + " expanded");
    }
    if (file === "index.html") await page.locator('[aria-controls="phishanalyze"]').click();
    for (const image of await page.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(img => img.decode());
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkAddresses(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", hasTouch: true, viewport: { width: 390, height: 750 } });
  await page.goto(home.href);
  await page.getByRole("link", { name: "View projects" }).tap();
  assert.ok(await page.locator("#payshield h3").isVisible());
  const verdicts = page.locator("#pay-view summary");
  for (let i = 0; i < 3; i++) {
    await verdicts.nth(i).tap();
    assert.ok(await page.locator("#pay-view details p").nth(i).isVisible());
    assert.equal(await page.locator("#pay-view details[open]").count(), 1);
  }
  await page.locator('[aria-controls="phishanalyze"]').tap();
  await page.locator('[aria-controls="payshield"]').tap();
  await page.goBack();
  await page.waitForSelector("#phishanalyze h3");
  assert.equal(new URL(page.url()).hash, "#phishanalyze");
  await page.goForward();
  await page.waitForSelector("#payshield h3");
  assert.equal(new URL(page.url()).hash, "#payshield");
  await page.reload();
  assert.equal(await page.locator("#payshield h3").innerText(), "PayShield");
  assert.ok(await page.locator("#payshield h3").isVisible());
  const links = await page.locator(".project-share").evaluateAll(nodes => nodes.map(node => node.href));
  assert.equal(new Set(links).size, 10);
  for (const link of links) {
    const fresh = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 360, height: 680 } });
    await fresh.goto(link);
    const target = fresh.locator(new URL(link).hash);
    assert.ok(await target.isVisible(), link);
    await fresh.waitForFunction(id => {
      const rect = document.querySelector(id).getBoundingClientRect();
      return rect.top >= -1 && rect.top < innerHeight;
    }, new URL(link).hash, { timeout: 3000 });
    await fresh.close();
  }
  for (const [id, expected] of [["phish-view", "phishanalyze"], ["pay-view", "payshield"]]) {
    await page.goto(home.href + "#" + id);
    await page.waitForSelector("#" + id);
    assert.equal(await page.locator("[aria-pressed=true]").getAttribute("aria-controls"), expected);
  }
  await page.close();
}

async function checkSharing(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  // Only exercise the link handoff. Never read or change the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: address => new Promise((resolve, reject) => {
        window.copyAttempt = { address, resolve, reject };
      }),
    } });
  });
  await page.goto(home.href + "#payshield");
  const share = page.locator("#payshield .project-share");
  const phish = page.locator('[aria-controls="phishanalyze"]');
  await share.click();
  await phish.click();
  await page.evaluate(() => window.copyAttempt.reject(new Error("Denied")));
  await page.locator('[aria-controls="payshield"]').click();
  assert.equal(await page.locator(".project-address").count(), 0, "late rejection replaced a hidden project's share control");
  await share.click();
  await page.evaluate(() => window.copyAttempt.reject(new Error("Denied")));
  const field = page.locator(".project-address");
  assert.equal(await field.inputValue({ timeout: 2000 }), home.href + "#payshield");
  assert.ok(await field.evaluate(node => node.matches(":focus") && node.selectionEnd === node.value.length));
  await field.press("Tab");
  await share.click();
  assert.equal(await page.evaluate(() => window.copyAttempt.address), home.href + "#payshield");
  await page.evaluate(() => window.copyAttempt.resolve());
  assert.equal(await share.innerText(), "Copied");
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
    await checkSharing(browser);
    await checkScreens(browser);
    await checkAddresses(browser);
    await checkFallback(browser);
    await checkMotion(browser);
    console.log("3 pages at " + widths.length + " widths plus project links, history, keyboard, motion and no-script checks passed.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

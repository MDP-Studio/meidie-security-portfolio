const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");
const { chromium } = require("playwright");

// Capture the real illustration and typography so the preview stays in sync.
async function main() {
  const root = path.resolve(__dirname, "..");
  const home = path.join(root, "index.html");
  const asset = "assets/linkedin-featured-portfolio.png";
  const html = fs.readFileSync(home, "utf8");
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROME_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 627 },
      reducedMotion: "reduce",
    });
    await page.goto(pathToFileURL(home).href);
    await page.addStyleTag({ content: `
      .site-header, .candidate-actions, .candidate-section, .candidate-contact, footer {display:none}
      .candidate-intro { width:90%; height:627px; grid-template-columns: 48% 50%; }
      .kicker { font-size:18px; }
      .bio h1 { font-size:108px; }
      .candidate-summary { font-size:28px; max-width:28ch; }
      .bio::after {content:"Melbourne, Australia"; display:block; margin-top:42px; font:20px var(--mono);}
    ` });
    await page.locator(".candidate-summary").evaluate(node => {
      node.textContent = "Seeking a junior security engineering role. I build Python tools for phishing detection and Windows triage.";
    });
    const bytes = await page.locator(".candidate-hero").screenshot();
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
    const next = html.replace(/assets\/linkedin-featured-portfolio\.png\?v=[a-f0-9]{12}/g, asset + "?v=" + hash);
    fs.writeFileSync(path.join(root, asset), bytes);
    fs.writeFileSync(home, next);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const OUT_DIR = path.resolve(process.cwd(), "out");
const SCREENSHOT_DIR = path.resolve(process.cwd(), ".playwright-verify");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".txt": "text/plain",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      let filePath = path.join(OUT_DIR, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(OUT_DIR, "index.html");
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function run() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: "chrome" });
  } catch {
    browser = await chromium.launch({ headless: true });
  }

  const errors = [];
  const results = { desktop: {}, mobile: {} };

  try {
    // 1. DESKTOP (1440x900) - Black Hole -> Dyson Solar System -> Landing -> Search Terminal
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on("pageerror", (e) => errors.push(`Desktop PageError: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`Desktop ConsoleError: ${msg.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    results.desktop.horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    results.desktop.blackHolePhaseVisible = await page.getByText(/GARGANTUA GATEWAY/i).isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-blackhole-desktop.png") });

    // Scroll into the Dyson Solar System (55% depth)
    await page.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.55));
    });
    await page.waitForTimeout(700);
    results.desktop.solarSystemVisible = await page.getByText(/DYSON PRIME BINARY SYSTEM/i).isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-dyson-system-desktop.png") });

    // Click NEMESIS (Retrograde) in HUD to trigger autopilot & landing
    await page.getByRole("button", { name: /NEMESIS/i }).click();
    await page.waitForTimeout(1600);
    results.desktop.nemesisLandingWorks = await page.getByText(/IP FORGE/i).first().isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-nemesis-landing-desktop.png") });

    // Return to orbit & open Universal Search Terminal
    await page.getByRole("button", { name: /RETURN TO ORBIT/i }).click();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: /TERMINAL/i }).first().click();
    await page.waitForTimeout(350);
    await page.getByPlaceholder(/Instant search/i).fill("memento");
    await page.waitForTimeout(250);
    results.desktop.terminalSearchWorks = await page.getByText(/Memento/i).first().isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-terminal-search-desktop.png") });

    await desktopCtx.close();

    // 2. MOBILE (390x844) - Overflow & Layout Check
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const mPage = await mobileCtx.newPage();
    mPage.on("pageerror", (e) => errors.push(`Mobile PageError: ${e.message}`));
    await mPage.goto(url, { waitUntil: "networkidle" });
    await mPage.waitForTimeout(450);

    results.mobile.horizontalOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, "05-blackhole-mobile.png") });

    await mPage.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.55));
    });
    await mPage.waitForTimeout(600);
    await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, "06-dyson-mobile.png") });
    await mobileCtx.close();

    console.log("PLAYWRIGHT_VERIFICATION_RESULTS:", JSON.stringify({ results, errors }, null, 2));

    if (
      errors.length > 0 ||
      results.desktop.horizontalOverflow ||
      results.mobile.horizontalOverflow ||
      !results.desktop.blackHolePhaseVisible ||
      !results.desktop.solarSystemVisible ||
      !results.desktop.nemesisLandingWorks ||
      !results.desktop.terminalSearchWorks
    ) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

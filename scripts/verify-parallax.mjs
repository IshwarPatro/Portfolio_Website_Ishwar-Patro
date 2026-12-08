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
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on("pageerror", (e) => errors.push(`Desktop PageError: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`Desktop ConsoleError: ${msg.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(450);

    results.desktop.horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    results.desktop.blackHoleVisible = await page.getByText(/GARGANTUA GATEWAY/i).isVisible();

    // Scroll to Dyson Prime (Sector 01: ABOUT & EXPERIENCE)
    await page.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.22));
    });
    await page.waitForTimeout(550);
    results.desktop.dysonStageVisible = await page.getByText(/ABOUT & EXPERIENCE/i).first().isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "v2-01-dyson-vertical.png") });

    // Scroll to Nemesis (Sector 04: PERSONAL & AI LABS - Retrograde)
    await page.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.67));
    });
    await page.waitForTimeout(550);
    results.desktop.nemesisStageVisible = await page.getByText(/PERSONAL & AI LABS/i).first().isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "v2-02-nemesis-vertical.png") });

    // Scroll to Contact (Sector 06: CONTACT & HIRE ME) & Land!
    await page.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.94));
    });
    await page.waitForTimeout(550);
    await page.getByRole("button", { name: /EXPLORE CONTACT/i }).click();
    await page.waitForTimeout(450);
    results.desktop.contactDeckVisible = await page.getByText(/DIRECT TRANSMISSION CONSOLE/i).isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "v2-03-contact-deck.png") });

    await desktopCtx.close();

    // Mobile (390x844)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const mPage = await mobileCtx.newPage();
    mPage.on("pageerror", (e) => errors.push(`Mobile PageError: ${e.message}`));
    await mPage.goto(url, { waitUntil: "networkidle" });
    await mPage.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.round(max * 0.52));
    });
    await mPage.waitForTimeout(500);
    results.mobile.horizontalOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, "v2-04-mobile-vertical.png") });
    await mobileCtx.close();

    console.log("PLAYWRIGHT_VERIFICATION_RESULTS:", JSON.stringify({ results, errors }, null, 2));

    if (
      errors.length > 0 ||
      results.desktop.horizontalOverflow ||
      results.mobile.horizontalOverflow ||
      !results.desktop.blackHoleVisible ||
      !results.desktop.dysonStageVisible ||
      !results.desktop.nemesisStageVisible ||
      !results.desktop.contactDeckVisible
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

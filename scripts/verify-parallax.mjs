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
  const results = { desktop: {}, mobile: {}, reducedMotion: {} };

  try {
    // 1. DESKTOP (1440x900) - 3D Parallax Scroll & Interaction Verification
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on("pageerror", (e) => errors.push(`Desktop PageError: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`Desktop ConsoleError: ${msg.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(450);

    // Check horizontal overflow
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    results.desktop.horizontalOverflow = desktopOverflow;

    // Capture top Hero 3D state
    const heroInitialTransform = await page.evaluate(() => {
      const el = document.querySelector('[data-parallax-hero="console"]');
      return el ? getComputedStyle(el).transform : "none";
    });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-hero.png") });

    // Scroll down to trigger 3D parallax descent
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.waitForTimeout(600);
    const heroScrolledTransform = await page.evaluate(() => {
      const el = document.querySelector('[data-parallax-hero="console"]');
      return el ? getComputedStyle(el).transform : "none";
    });
    results.desktop.heroParallaxActive = heroInitialTransform !== heroScrolledTransform;

    // Scroll to Stack 3D Stage
    await page.evaluate(() => {
      document.getElementById("stack")?.scrollIntoView({ behavior: "instant" });
    });
    await page.waitForTimeout(600);
    const stackStageTransform = await page.evaluate(() => {
      const el = document.querySelector('[data-parallax-plane="stack"]');
      return el ? getComputedStyle(el).transform : "none";
    });
    results.desktop.stackStage3D = stackStageTransform !== "none";
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-stack.png") });

    // Scroll to Projects & test Mirelle filter tabs
    await page.evaluate(() => {
      document.getElementById("projects")?.scrollIntoView({ behavior: "instant" });
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-projects.png") });

    await page.getByRole("button", { name: /Personal & AI Labs/i }).click();
    await page.waitForTimeout(350);
    const mementoVisible = await page.getByText(/Memento/i).first().isVisible();
    results.desktop.personalFilterWorks = mementoVisible;

    await page.getByRole("button", { name: /All Works/i }).click();
    await page.waitForTimeout(300);
    await desktopCtx.close();

    // 2. MOBILE (390x844) - Responsive & Overflow Check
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
    await mPage.screenshot({ path: path.join(SCREENSHOT_DIR, "mobile-hero.png") });
    await mobileCtx.close();

    // 3. REDUCED MOTION ACCESSIBILITY CHECK
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(url, { waitUntil: "networkidle" });
    await rmPage.evaluate(() => window.scrollTo(0, 420));
    await rmPage.waitForTimeout(400);
    const rmTransform = await rmPage.evaluate(() => {
      const el = document.querySelector('[data-parallax-hero="console"]');
      return el ? getComputedStyle(el).transform : "none";
    });
    results.reducedMotion.parallaxDisabled = rmTransform === "none";
    await rmCtx.close();

    console.log("PLAYWRIGHT_VERIFICATION_RESULTS:", JSON.stringify({ results, errors }, null, 2));

    if (
      errors.length > 0 ||
      results.desktop.horizontalOverflow ||
      results.mobile.horizontalOverflow ||
      !results.desktop.heroParallaxActive ||
      !results.desktop.personalFilterWorks ||
      !results.reducedMotion.parallaxDisabled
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

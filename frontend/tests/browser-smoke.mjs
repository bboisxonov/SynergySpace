import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:5173";
const username = process.env.DEMO_USERNAME;
const password = process.env.DEMO_PASSWORD;
const screenshotsDir = path.resolve("test-results/screenshots");
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

if (!username || !password) {
  console.error("Set DEMO_USERNAME and DEMO_PASSWORD to an existing demo account.");
  process.exit(2);
}

await mkdir(screenshotsDir, { recursive: true });
// Use the downloaded full Chromium binary in modern headless mode so the
// separate headless-shell download is not required.
const browser = await chromium.launch({ headless: true, channel: "chromium" });
const failures = [];
const externalWarnings = [];
const browserWarnings = [];
const page = await browser.newPage();
page.on("console", (message) => {
  if (message.type() === "error") {
    if (message.text().includes("Failed to load resource")) externalWarnings.push(`browser resource warning: ${message.text()}`);
    else failures.push(`console: ${message.text()}`);
  }
  if (message.type() === "warning") {
    const text = message.text();
    if (text.includes("React does not recognize")) failures.push(`React warning: ${text}`);
    else browserWarnings.push(text);
  }
});
page.on("pageerror", (error) => failures.push(`pageerror: ${error.message}`));
page.on("requestfailed", (request) => {
  const errorText = request.failure()?.errorText || "unknown error";
  // Route changes intentionally cancel outstanding page requests. They are
  // expected browser behavior, not failed application requests.
  if (errorText === "net::ERR_ABORTED" || errorText === "NS_BINDING_ABORTED") return;
  const destination = new URL(request.url());
  const message = `request failed: ${request.url()} (${errorText})`;
  if (destination.origin !== new URL(baseURL).origin) externalWarnings.push(message);
  else failures.push(message);
});
page.on("response", (response) => {
  if (response.status() >= 400) {
    const message = `HTTP ${response.status()}: ${response.url()}`;
    if (new URL(response.url()).origin !== new URL(baseURL).origin) externalWarnings.push(message);
    else failures.push(message);
  }
});

try {
  await page.goto(`${baseURL}/login`);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(`${baseURL}/`);

  const routes = [
    ["home", "/"],
    ["spaces", "/spaces"],
    ["workspace-details", process.env.TEST_SPACE_ID ? `/spaces/${process.env.TEST_SPACE_ID}` : "/spaces/1"],
    ["people", "/people"],
    ["profile", "/profile"],
    ["bookings", "/leases"],
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const [name, route] of routes) {
      await page.goto(new URL(route, baseURL).toString());
      await page.locator("main").waitFor();
      await page.screenshot({ path: path.join(screenshotsDir, `${viewport.name}-${name}.png`), fullPage: true });
      const overflow = await page.evaluate(() => ({
        pageWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        elements: [...document.querySelectorAll("body *")]
          .map((element) => ({
            tag: element.tagName,
            className: typeof element.className === "string" ? element.className : "",
            left: Math.round(element.getBoundingClientRect().left),
            right: Math.round(element.getBoundingClientRect().right),
            width: Math.round(element.getBoundingClientRect().width),
          }))
          .filter((element) => element.left < 0 || element.right > window.innerWidth)
          .slice(0, 8),
      }));
      if (overflow.pageWidth > overflow.viewportWidth) {
        failures.push(`horizontal overflow: ${viewport.name} ${name} ${JSON.stringify(overflow)}`);
      }
    }
  }
} finally {
  await browser.close();
}

console.log(`Screenshots saved under ${screenshotsDir}`);
if (externalWarnings.length) console.warn(`External network warnings (not app failures):\n${[...new Set(externalWarnings)].join("\n")}`);
if (browserWarnings.length) console.warn(`Browser/library warnings:\n${[...new Set(browserWarnings)].join("\n")}`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("No console errors, failed requests, HTTP errors, or horizontal overflow detected.");
}

import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:5174";
await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch({
  channel:
    process.env.PW_CHANNEL || (process.platform === "win32" ? "msedge" : "chromium"),
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1100 },
  colorScheme: "light",
});
await page.goto(`${baseURL}/?demo=1`);
await page.getByRole("heading", { name: "Study something new", exact: true }).waitFor();
await page.emulateMedia({ reducedMotion: "reduce" });
await page.screenshot({
  path: "docs/screenshots/desktop-light.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Insights", exact: true }).click();
await page.getByRole("heading", { name: "Small steps, over time." }).waitFor();
await page.waitForTimeout(1000);
await page.screenshot({
  path: "docs/screenshots/insights-light.png",
  fullPage: true,
});
await page.getByRole("button", { name: /^My Dino/ }).click();
await page.screenshot({
  path: "docs/screenshots/dino-light.png",
  fullPage: true,
});
await page.setViewportSize({ width: 820, height: 1180 });
await page.getByRole("button", { name: "Today", exact: true }).click();
await page.screenshot({
  path: "docs/screenshots/tablet-light.png",
  fullPage: true,
});
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole("button", { name: "Today", exact: true }).click();
await page.screenshot({
  path: "docs/screenshots/mobile-light.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Open settings" }).click();
await page.getByRole("button", { name: "Switch to dark theme" }).click();
await page.keyboard.press("Escape");
await page.screenshot({
  path: "docs/screenshots/mobile-dark.png",
  fullPage: true,
});
await page.setViewportSize({ width: 1440, height: 1100 });
await page.screenshot({
  path: "docs/screenshots/desktop-dark.png",
  fullPage: true,
});
await browser.close();
console.log("Captured seven portfolio screenshots from demo mode.");

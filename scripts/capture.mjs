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
  reducedMotion: "reduce",
});
// Use a midweek date so the seeded demo shows progress in the weekly card.
await page.clock.setFixedTime(new Date("2026-11-25T04:00:00Z"));
await page.goto(`${baseURL}/?demo=1`);
await page.getByRole("heading", { name: "Study", exact: true }).waitFor();
async function capture(name) {
  await page.locator(".dino-scene image").evaluateAll(async (sprites) => {
    await Promise.all(
      sprites.map(async (sprite) => {
        const image = new Image();
        image.src = sprite.getAttribute("href");
        await image.decode();
      }),
    );
  });
  await page.screenshot({
    path: `docs/screenshots/${name}.png`,
    fullPage: true,
    // Anchor the fixed tab bar to the bottom of the full-page capture.
    style: ".app-shell { position: relative } .mobile-nav { position: absolute }",
  });
}
await capture("desktop-light");
await page.getByRole("button", { name: "Insights", exact: true }).click();
await page.getByRole("heading", { name: "Small steps, over time." }).waitFor();
await page.waitForTimeout(1000);
await capture("insights-light");
await page.getByRole("button", { name: /^My Dino/ }).click();
await capture("dino-light");
await page.setViewportSize({ width: 820, height: 1180 });
await page.getByRole("button", { name: "Today", exact: true }).click();
await capture("tablet-light");
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole("button", { name: "Today", exact: true }).click();
await capture("mobile-light");
await page.getByRole("button", { name: "Open settings" }).click();
await page.getByRole("switch", { name: "Dark mode" }).check();
await page.keyboard.press("Escape");
await capture("mobile-dark");
await page.setViewportSize({ width: 1440, height: 1100 });
await capture("desktop-dark");
await browser.close();
console.log("Captured seven portfolio screenshots from demo mode.");

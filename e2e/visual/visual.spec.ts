import { execSync } from "node:child_process";
import { expect, test as base, type Browser, type Page } from "@playwright/test";

// Chrome can take 20 seconds or more to shut down after these pages. Nothing here needs a graceful exit, so each
// worker's Chrome is killed when the worker ends.
const test = base.extend<object, { browser: Browser }>({
  browser: [async ({ playwright }, use) => {
    const browser = await playwright.chromium.launch({
      channel: "chrome",
      args: ["--disable-gpu", "--force-color-profile=srgb", "--disable-partial-raster", "--disable-skia-runtime-opts", "--font-render-hinting=none"],
    });
    await use(browser);
    execSync(`pkill -KILL -P ${process.pid} || true`);
  }, { scope: "worker" }],
});

const SITE = [
  "/", "/teams", "/leagues", "/privacy-choices", "/missing-page",
  "/es", "/es/teams", "/es/leagues", "/es/privacy-choices", "/es/missing-page",
];
const ROUTES = process.env.VISUAL_ROUTES?.split(",") ?? SITE;

const VIEWPORTS = [
  { name: "desktop", width: 1710, height: 872 },
  { name: "phone", width: 390, height: 844 },
];

const START = new Date("2026-12-14T12:00:00Z");
const SETTLE_MS = 8_000;

// CSS transitions run on the browser's timeline, not the fake clock, so they are turned off and snap to their end state.
// The motion inventory still compares their declarations.
const FREEZE_CSS = `*, *::before, *::after { transition: none !important; } html { scroll-behavior: auto !important; }`;

// IntersectionObserver and React commits run on real frames, not the fake clock.
const realFrames = (page: Page) => page.waitForTimeout(150);

async function advance(page: Page, ms: number) {
  await realFrames(page);
  await page.clock.runFor(ms);
  await realFrames(page);
}

const slug = (route: string) => route.replace(/^\//, "").replace(/\//g, "_") || "root";

async function open(page: Page, route: string) {
  await page.addInitScript(() => {
    const sequences = new Map<string, number>();
    Math.random = () => {
      const site = new Error().stack?.split("\n")[2] ?? "";
      let seed = (sequences.get(site) ?? 0x5eed) + 0x6d2b79f5 | 0;
      sequences.set(site, seed);
      seed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      seed = (seed + Math.imul(seed ^ (seed >>> 7), 61 | seed)) ^ seed;
      return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
    };
  });
  await page.addInitScript(css => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    });
  }, FREEZE_CSS);
  // CSS and Web Animations run on the document timeline, which the fake clock doesn't control. Holding it still means an
  // interrupted animation always restarts from the same place; captures then finish every animation.
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Animation.enable");
  await devtools.send("Animation.setPlaybackRate", { playbackRate: 0 });
  await page.clock.install({ time: START });
  await page.clock.pauseAt(new Date(START.getTime() + 10_000));
  await page.goto(route, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

async function quiet(page: Page) {
  await page.waitForFunction(() =>
    [...document.images].every(image => {
      const box = image.getBoundingClientRect();
      const onScreen = box.bottom > 0 && box.top < innerHeight;
      return image.complete || !onScreen;
    }), undefined, { timeout: 15_000 });
  await page.evaluate(() => {
    for (const video of document.querySelectorAll("video")) video.pause();
  });
}

// Identical builds still differ by up to 34 pixels a page, because the jobs progress pill and the mascots' eyes land a
// sub-pixel apart. Text, links, media and motion declarations are compared exactly.
const shot = { animations: "disabled", caret: "hide", maxDiffPixels: 40, threshold: 0 } as const;
const masks = (page: Page) => [page.locator("video")];

async function motion(page: Page) {
  return page.evaluate(css => {
    const freeze = [...document.querySelectorAll("style")].find(style => style.textContent === css);
    freeze?.remove();
    const unhash = (value: string) => value.replace(/[\w-]+?-module__[\w-]+?__/g, "");
    const seen = new Map<string, number>();
    for (const element of document.querySelectorAll("*")) {
      const inline = element instanceof HTMLElement || element instanceof SVGElement ? element.style : null;
      if (inline?.transition || inline?.animation) continue;
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        const rule = [
          `transition: ${style.transitionProperty} ${style.transitionDuration} ${style.transitionTimingFunction} ${style.transitionDelay}`,
          `animation: ${unhash(style.animationName)} ${style.animationDuration} ${style.animationTimingFunction} ${style.animationDelay} ${style.animationIterationCount} ${style.animationFillMode}`,
        ].join(" | ");
        if (rule.includes("transition: all 0s ease 0s | animation: none 0s ease 0s 1 none")) continue;
        const key = `${element.tagName.toLowerCase()}${pseudo ?? ""} ${rule}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }
    }
    if (freeze) document.head.append(freeze);
    return [...seen].map(([key, count]) => `${count} × ${key}`).sort().join("\n");
  }, FREEZE_CSS);
}

async function inventory(page: Page) {
  return page.evaluate(() => {
    const media = [...document.querySelectorAll("img, video, source, iframe")].map(node =>
      `${node.tagName.toLowerCase()} ${node.getAttribute("src") ?? ""} ${node.getAttribute("poster") ?? ""} ${node.getAttribute("alt") ?? ""}`.trim(),
    );
    const links = [...document.querySelectorAll("a[href]")].map(anchor => `a ${anchor.getAttribute("href")}`);
    const head = [...document.head.querySelectorAll("title, meta[name], meta[property], link[rel=canonical], link[rel=alternate]")].map(node => node.outerHTML);
    return [`lang=${document.documentElement.lang}`, ...head, "", document.body.innerText, "", ...media, "", ...links].join("\n");
  });
}

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });

    for (const route of ROUTES) {
      test(`settled ${route}`, async ({ page }) => {
        await open(page, route);
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < height; y += viewport.height / 2) {
          await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
          await advance(page, 300);
        }
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await advance(page, SETTLE_MS);
        await quiet(page);
        await expect(page).toHaveScreenshot(`${slug(route)}-${viewport.name}-settled.png`, { ...shot, fullPage: true, mask: masks(page) });
        expect(await inventory(page)).toMatchSnapshot(`${slug(route)}-${viewport.name}-text.txt`);
        expect(await motion(page)).toMatchSnapshot(`${slug(route)}-${viewport.name}-motion.txt`);
      });

    }

    test("faq opens and closes", async ({ page }) => {
      for (const route of ["/"]) {
        await open(page, route);
        const question = page.locator("summary, button[aria-expanded]").filter({ hasText: /\?/ }).first();
        await question.scrollIntoViewIfNeeded();
        await advance(page, 1000);
        await question.click();
        await advance(page, 1000);
        await expect(page).toHaveScreenshot(`faq-${slug(route)}-${viewport.name}-open.png`, { ...shot, mask: masks(page) });
        await question.click();
        await advance(page, 1000);
        await expect(page).toHaveScreenshot(`faq-${slug(route)}-${viewport.name}-closed.png`, { ...shot, mask: masks(page) });
      }
    });
  });
}

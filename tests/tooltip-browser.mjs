// Browser check that no tooltip adds a horizontal scroll bar or leaves the viewport, with classic scroll bars shown.
// Usage: node tests/tooltip-browser.mjs
// Playwright hides scroll bars by default, which also hides the width they take from the page, so Chrome starts
// without --hide-scrollbars. Every tooltip trigger is hovered with the mouse and focused with the keyboard.
import { check, launchBrowser, startStaticServer } from "./browser-harness.mjs";

const WIDTHS = [320, 390, 768, 1280];
const HEIGHT = 600;
const TOLERANCE = 0.5;

// 10:20 in Brussels, inside the first hour of the mocked forecast.
const MOCK_NOW = new Date("2026-10-28T09:20:00Z");
const RAIN = [0, 0, 0, 0.05, 0.4, 1.2, 2.6, 0.3, 0, 0, 0, 0.1, 0];

// Triggers of the start screen. The install button stays hidden until the browser offers an install, so the check shows it.
const START_TRIGGERS = ["#btn-change-place", "#btn-config", "#btn-lang", "#btn-about", "#btn-install"];

// Sections of the About guide sample that explain themselves in a hover tip.
const GUIDE_SECTIONS = [
  "#guide-sample .forecast-summary", "#guide-chart > li:nth-child(6) .forecast-amount",
  "#guide-chart > li:nth-child(6) .forecast-bar-track", "#guide-chart > li:nth-child(12) .forecast-chance",
  "#guide-chart > li:nth-child(1) .forecast-time", "#guide-chart > li:nth-child(12) .forecast-sky",
  "#guide-chart > li:nth-child(1) .forecast-temp", "#guide-chart > li:nth-child(12) .forecast-wind",
  "#guide-sample .guide-place", "#guide-sample .guide-updated",
  "#guide-sample .guide-badge:nth-of-type(1)", "#guide-sample .guide-badge:nth-of-type(2)",
  "#guide-sample .guide-badge:nth-of-type(9)", "#guide-sample .guide-badge:nth-of-type(10)",
];

/**
 * Answer the Open-Meteo requests of the start screen with a fixed forecast for Brussels.
 *
 * @param {object} context - Playwright browser context.
 * @returns {Promise<void>} Resolves once the routes are registered.
 */
async function mockOpenMeteo(context) {
  await context.route("https://geocoding-api.open-meteo.com/**", (route) => route.fulfill({
    json: { results: [{ id: 2797656, name: "Brussel", admin1: "Brussels", country: "Belgium", latitude: 50.85, longitude: 4.35 }] },
  }));
  await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({
    json: {
      timezone: "Europe/Brussels",
      hourly: {
        time: RAIN.map((_, i) => `2026-10-28T${String(10 + i).padStart(2, "0")}:00`),
        temperature_2m: RAIN.map((_, i) => 9.6 + i / 2),
        precipitation: RAIN,
        precipitation_probability: RAIN.map((v) => (v > 0 ? 70 : 5)),
        wind_speed_10m: RAIN.map(() => 20),
        wind_gusts_10m: RAIN.map(() => 35),
        wind_direction_10m: RAIN.map(() => 225),
        weather_code: RAIN.map(() => 0),
        is_day: RAIN.map(() => 1),
      },
    },
  }));
}

/**
 * Measure the page width and every open tooltip.
 *
 * @param {object} page - Playwright page.
 * @returns {Promise<object>} Scroll and client widths, the viewport size without scroll bars, and the open tooltip boxes.
 */
function measure(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const tips = [...document.querySelectorAll(".tooltip, .guide-tip")]
      .filter((tip) => !tip.hidden && !tip.classList.contains("hidden") && getComputedStyle(tip).display !== "none" && tip.getClientRects().length > 0)
      .map((tip) => {
        const box = tip.getBoundingClientRect();
        const style = getComputedStyle(tip);
        // The height the box has beyond its content and borders is a classic horizontal scroll bar.
        const bar = tip.offsetHeight - tip.clientHeight - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
        return {
          kind: tip.className, text: tip.textContent.trim().slice(0, 30), left: box.left, right: box.right, top: box.top, bottom: box.bottom,
          scrollWidth: tip.scrollWidth, clientWidth: tip.clientWidth, bar,
        };
      });
    return {
      scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, clientHeight: root.clientHeight,
      bodyScrollWidth: document.body.scrollWidth, scrollbar: window.innerWidth - root.clientWidth, tips,
    };
  });
}

/**
 * Describe what is wrong with the page while a tooltip is open.
 *
 * @param {object} m - Result of measure().
 * @returns {string[]} Problems; empty when the page does not scroll sideways and every tooltip sits in the viewport.
 */
function problemsOf(m) {
  const found = [];
  if (m.tips.length === 0) {
    found.push("no tooltip opened");
  }
  if (m.scrollWidth > m.clientWidth) {
    found.push(`page scrolls sideways (scrollWidth ${m.scrollWidth} > clientWidth ${m.clientWidth})`);
  }
  if (m.bodyScrollWidth > m.clientWidth) {
    found.push(`body is wider than the viewport (${m.bodyScrollWidth} > ${m.clientWidth})`);
  }
  for (const tip of m.tips) {
    if (tip.bar > TOLERANCE) {
      found.push(`tooltip "${tip.text}" shows a ${tip.bar.toFixed(0)}px horizontal scroll bar of its own (scrollWidth ${tip.scrollWidth} > clientWidth ${tip.clientWidth})`);
    }
    else if (tip.scrollWidth > tip.clientWidth + TOLERANCE) {
      found.push(`tooltip "${tip.text}" holds content wider than itself (scrollWidth ${tip.scrollWidth} > clientWidth ${tip.clientWidth})`);
    }
    if (tip.left < -TOLERANCE || tip.right > m.clientWidth + TOLERANCE || tip.top < -TOLERANCE || tip.bottom > m.clientHeight + TOLERANCE) {
      found.push(`tooltip "${tip.text}" leaves the ${m.clientWidth}x${m.clientHeight} viewport (${tip.left.toFixed(1)}..${tip.right.toFixed(1)}, ${tip.top.toFixed(1)}..${tip.bottom.toFixed(1)})`);
    }
  }
  return found;
}

/**
 * Wait until a tooltip is open, or give up after two seconds.
 *
 * @param {object} page - Playwright page.
 * @returns {Promise<void>} Resolves when a tooltip shows or the wait times out.
 */
async function waitForTip(page) {
  await page.waitForFunction(() => [...document.querySelectorAll(".tooltip, .guide-tip")]
    .some((tip) => !tip.hidden && !tip.classList.contains("hidden") && getComputedStyle(tip).display !== "none"), null, { timeout: 2000 }).catch(() => {});
}

/**
 * Release the mouse and the focus, then wait until every tooltip has closed.
 *
 * @param {object} page - Playwright page.
 * @returns {Promise<void>} Resolves once no tooltip is open.
 */
async function closeTips(page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForFunction(() => [...document.querySelectorAll(".tooltip, .guide-tip")]
    .every((tip) => tip.hidden || tip.classList.contains("hidden") || getComputedStyle(tip).display === "none"), null, { timeout: 3000 }).catch(() => {});
}

/**
 * Open the tooltip of a trigger by mouse hover and by keyboard focus, collecting what is wrong each time.
 *
 * @param {object} page - Playwright page.
 * @param {string} selector - Trigger selector.
 * @param {string} where - Label of the scenario, such as "en/320px/start".
 * @param {string[]} failures - Collected problems.
 * @param {boolean} focusable - False for triggers that only react to the mouse.
 * @returns {Promise<void>} Resolves once both ways were measured.
 */
async function probe(page, selector, where, failures, focusable = true) {
  const target = page.locator(selector).first();
  if (!await target.isVisible()) {
    failures.push(`${where} ${selector}: trigger is not visible`);
    return;
  }
  await target.scrollIntoViewIfNeeded();
  await target.hover();
  await waitForTip(page);
  failures.push(...problemsOf(await measure(page)).map((p) => `${where} hover ${selector}: ${p}`));
  await closeTips(page);
  if (focusable) {
    // A key press first, so the script focus counts as keyboard focus and shows the label tooltips.
    await page.keyboard.press("Shift");
    await target.focus();
    await waitForTip(page);
    failures.push(...problemsOf(await measure(page)).map((p) => `${where} focus ${selector}: ${p}`));
    await closeTips(page);
  }
}

const server = await startStaticServer();
let failed = false;
const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: HEIGHT } }, { ignoreDefaultArgs: ["--hide-scrollbars"] });
try {
  await mockOpenMeteo(context);
  await page.clock.install({ time: MOCK_NOW });
  const failures = [];
  let scrollbar = 0;
  for (const lang of ["en", "nl"]) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: HEIGHT });
      const where = `${lang}/${width}px`;

      await page.goto(`${server.url}?lang=${lang}&location=Brussel`, { waitUntil: "networkidle" });
      await page.waitForSelector("#forecast:not(.hidden)");
      await page.evaluate(() => document.getElementById("btn-install").classList.remove("hidden"));
      for (const selector of START_TRIGGERS) {
        await probe(page, selector, `${where}/start`, failures);
      }
      // A shown forecast hides the search row, with the location button, until the search button shows it.
      await page.click("#btn-change-place");
      await page.waitForSelector("#location-form:not(.hidden)");
      await probe(page, "#btn-current-location", `${where}/start`, failures);
      await page.click("#btn-config");
      await page.waitForSelector("#screen-config:not(.hidden)");
      await probe(page, "#btn-config-close", `${where}/config`, failures);

      await page.goto(`${server.url}?lang=${lang}&view=about`, { waitUntil: "networkidle" });
      await page.waitForSelector("#screen-about:not(.hidden)");
      scrollbar = Math.max(scrollbar, (await measure(page)).scrollbar);
      await probe(page, "#btn-about-back", `${where}/about`, failures);
      for (const selector of GUIDE_SECTIONS) {
        await probe(page, selector, `${where}/about`, failures, false);
      }
    }
  }
  check(scrollbar > 0, `classic scroll bars are shown, taking ${scrollbar}px of the viewport width`);
  check(failures.length === 0, `no tooltip adds a horizontal scroll bar or leaves the viewport in 2 languages at ${WIDTHS.join(", ")}px${failures.length ? `:\n${failures.join("\n")}` : ""}`);
  check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
}
catch (err) {
  failed = true;
  console.error(err.message);
}
finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);

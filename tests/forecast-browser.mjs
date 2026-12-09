// Browser check of the forecast view against mocked Open-Meteo responses.
// Usage: node tests/forecast-browser.mjs   (set SCREENSHOT_DIR to save screenshots)
import { captureViews, check, launchBrowser, startStaticServer } from "./browser-harness.mjs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const RAIN = [0, 0, 0, 0.05, 0.4, 1.2, 2.6, 0.3, 0, 0, 0, 0.1, 0];

// 10:20 in Brussels, inside the first hour of the mocked forecasts, so the chart shows every mocked hour.
const MOCK_NOW = new Date("2026-10-28T09:20:00Z");
/**
 * Build the geocoding matches for "Gent" in the requested language.
 *
 * @param {string} lang - Language passed to the geocoding API.
 * @returns {Array<object>} Two matches with localized region and country names.
 */
function places(lang) {
  const nl = lang === "nl";
  return [
    { id: 2797656, name: "Gent", admin1: nl ? "Vlaanderen" : "Flanders", country: nl ? "België" : "Belgium", latitude: 51.05, longitude: 3.71667 },
    { id: 2797657, name: "Gent", admin1: "Gelderland", country: nl ? "Nederland" : "Netherlands", latitude: 51.8, longitude: 5.7 },
  ];
}

/**
 * Build a mocked forecast response starting at 10:00.
 *
 * @returns {object} Forecast API body with 13 hourly steps.
 */
function forecastBody() {
  return {
    timezone: "Europe/Brussels",
    hourly: {
      time: RAIN.map((_, i) => `2026-10-28T${String(10 + i).padStart(2, "0")}:00`),
      temperature_2m: RAIN.map((_, i) => 9.6 + i / 2),
      precipitation: RAIN,
      precipitation_probability: RAIN.map((v) => (v > 0 ? 70 : 5)),
      wind_speed_10m: [40, ...Array(11).fill(20), 99],
      wind_gusts_10m: [99, ...Array(11).fill(35), 70],
      wind_direction_10m: RAIN.map(() => 225),
      weather_code: [61, ...Array(12).fill(0)],
      is_day: RAIN.map(() => 1),
    },
  };
}

/**
 * Build a mocked forecast response of 25 hourly steps from 10:00 to 10:00 the next day.
 *
 * @returns {object} Forecast API body, repeating the last step of forecastBody() after 22:00.
 */
function dayForecastBody() {
  const body = forecastBody();
  for (const [key, values] of Object.entries(body.hourly)) {
    body.hourly[key] = Array.from({ length: 25 }, (_, i) => values[Math.min(i, values.length - 1)]);
  }
  body.hourly.time = body.hourly.time.map((_, i) => new Date(Date.UTC(2026, 9, 28, 10 + i)).toISOString().slice(0, 16));
  return body;
}

/**
 * Answer Open-Meteo requests from fixtures and record the requested URLs.
 *
 * @param {object} context - Playwright browser context.
 * @returns {Promise<string[]>} Live list of intercepted request URLs.
 */
async function mockOpenMeteo(context) {
  const urls = [];
  await context.route("https://geocoding-api.open-meteo.com/**", (route) => {
    urls.push(route.request().url());
    const params = new URL(route.request().url()).searchParams;
    const name = params.get("name").toLowerCase();
    const all = places(params.get("language"));
    if (name === "fout") {
      route.fulfill({ status: 500, json: { error: true } });
      return;
    }
    const results = name === "gent" || name === "traag" ? all : name === "brussel" ? [all[0]] : undefined;
    const answer = () => route.fulfill({ json: results ? { results } : { generationtime_ms: 0.1 } });
    if (name === "traag") {
      setTimeout(answer, 800);
    }
    else {
      answer();
    }
  });
  await context.route("https://api.open-meteo.com/**", (route) => {
    urls.push(route.request().url());
    route.fulfill({ json: forecastBody() });
  });
  return urls;
}

/**
 * Build a mocked Nominatim reverse answer in the shape of the Sint-Niklaas sample.
 *
 * @param {boolean} nl - True for the Dutch names.
 * @returns {object} Reverse API body.
 */
function reverseBody(nl) {
  return {
    name: "Sint-Niklaas",
    address: {
      town: "Sint-Niklaas", municipality: "Sint-Niklaas", county: "Sint-Niklaas",
      state: nl ? "Oost-Vlaanderen" : "East Flanders", postcode: "9100", country: nl ? "België" : "Belgium", country_code: "be",
    },
  };
}

/**
 * Store display settings before every page load, keeping the other stored preferences.
 *
 * @param {object} context - Playwright browser context.
 * @param {object} settings - Preference keys to store, such as `{showWind: true}`.
 * @returns {Promise<void>} Resolves once the init script is registered.
 */
function storeSettings(context, settings) {
  return context.addInitScript((patch) => {
    const stored = JSON.parse(localStorage.getItem("meteo_preferences") || "{}");
    localStorage.setItem("meteo_preferences", JSON.stringify({ ...stored, ...patch }));
  }, settings);
}

/**
 * Show the search row through the footer button when a shown forecast has hidden it.
 *
 * @param {object} page - Playwright page.
 * @returns {Promise<void>} Resolves once the search field is visible.
 */
async function openSearch(page) {
  if (await page.isHidden("#location-form")) {
    await page.click("#btn-change-place");
    await page.waitForSelector("#location-form:not(.hidden)");
  }
}

/**
 * Resize the viewport and wait until the page has handled its resize event at the new size.
 *
 * Playwright returns before the page dispatches the event, so a late event could still reposition an
 * open tooltip or steal the focus that a following keyboard step sets.
 *
 * @param {object} page - Playwright page.
 * @param {number} width - New viewport width in CSS pixels.
 * @param {number} height - New viewport height in CSS pixels; the size must differ from the current one.
 * @returns {Promise<void>} Resolves once the resize event at the new size has fired.
 */
async function resizeViewport(page, width, height) {
  await page.evaluate(([w, h]) => {
    window.resizedTo = new Promise((resolve) => {
      window.addEventListener("resize", function done() {
        if (window.innerWidth === w && window.innerHeight === h) {
          window.removeEventListener("resize", done);
          resolve();
        }
      });
    });
  }, [width, height]);
  await page.setViewportSize({ width, height });
  await page.evaluate(() => window.resizedTo);
}

/**
 * Wait until the page has laid out at the given viewport size and rendered the frame that followed.
 *
 * ResizeObserver callbacks, such as the placement of the guide badges, run in the rendering step of the frame
 * after a layout change. A fixed pause can end before that frame under load, so the badges still show the old layout.
 *
 * @param {object} page - Playwright page.
 * @param {number} width - Viewport width in CSS pixels that the page must have reached.
 * @param {number} height - Viewport height in CSS pixels that the page must have reached.
 * @returns {Promise<void>} Resolves once two frames rendered at that size.
 */
function settleLayout(page, width, height) {
  return page.evaluate(([w, h]) => new Promise((resolve) => {
    let frames = 0;
    const tick = () => {
      frames = innerWidth === w && innerHeight === h ? frames + 1 : 0;
      if (frames === 2) {
        resolve();
      }
      else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  }), [width, height]);
}

const server = await startStaticServer();
let failed = false;

// Hourly labels stay separated as the chart resizes, retaining every accessible hour.
{
  const { browser, context, page, problems } = await launchBrowser();
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    const failures = [];
    for (const lang of ["en", "nl"]) {
      check((await page.goto(`${server.url}?lang=${lang}&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
        `${lang} hourly-label scenario receives HTTP 200`);
      await page.waitForSelector("#forecast:not(.hidden)");
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 479, 480, 1280]) {
        await page.setViewportSize({ width, height: width < 480 ? 844 : 800 });
        for (const scheme of ["light", "dark"]) {
          await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
          const layout = await page.evaluate(() => {
            const hours = [...document.querySelectorAll("#forecast-chart > li")];
            const labels = hours.map((hour) => hour.querySelector(".forecast-time"))
              .filter((label) => getComputedStyle(label).visibility !== "hidden" && label.getClientRects().length);
            const bounds = labels.map((label) => {
              const range = document.createRange();
              range.selectNodeContents(label);
              const rect = range.getBoundingClientRect();
              return { left: rect.left, right: rect.right };
            });
            return {
              count: labels.length,
              gap: Math.min(...bounds.slice(1).map((rect, i) => rect.left - bounds[i].right)),
              contained: bounds.every((rect) => rect.left >= 0 && rect.right <= innerWidth),
              overflow: document.documentElement.scrollWidth > innerWidth,
              descriptions: hours.map((hour) => hour.querySelector(".sr-only").textContent),
              bars: document.querySelectorAll("#forecast-chart .forecast-bar").length,
              temperatureRows: hours.map((hour) => hour.querySelector(".forecast-temp").getBoundingClientRect().top),
            };
          });
          if (process.env.SCREENSHOT_DIR && width === 320) {
            mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
            await page.screenshot({ path: join(process.env.SCREENSHOT_DIR, `hourly-${lang}-320-${scheme}.png`), fullPage: true });
          }
          const size = `${lang}/${scheme}/${width}px`;
          if (layout.gap < 2) {
            failures.push(`${size}: time labels need a 2px gap (actual ${layout.gap.toFixed(2)}px)`);
          }
          if (layout.count !== (width < 480 ? 6 : 12) || !layout.contained || layout.overflow) {
            failures.push(`${size}: label count or horizontal containment is incorrect`);
          }
          if (layout.bars !== 12 || layout.descriptions.length !== 12
            || !layout.descriptions.every((text, i) => text.startsWith(i === 0 ? `${lang === "nl" ? "Nu" : "Now"}:` : `${10 + i}:00:`))
            || Math.max(...layout.temperatureRows) - Math.min(...layout.temperatureRows) > 1) {
            failures.push(`${size}: hourly data or temperature alignment changed`);
          }
        }
      }
    }
    check(problems.length === 0, `no hourly-label console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
    check(failures.length === 0, `hourly labels remain separated across 20 language/theme/viewport combinations${failures.length ? `:\n${failures.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 1: search, pick a place, see the chart; then a single match and an unknown place.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    const urls = await mockOpenMeteo(context);
    await storeSettings(context, { showWind: true });
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" })).status() === 200, "the local server returns HTTP 200");
    await page.fill("#location-input", "Gent");
    await page.click("#btn-search");
    await page.waitForSelector("#place-choices:not(.hidden) button");
    const choices = await page.$$eval("#place-choices button", (btns) => btns.map((b) => b.textContent.trim()));
    check(choices.length === 2 && choices[0] === "Gent, Flanders, Belgium", "two matches are offered to pick from");
    await page.click("#place-choices li:first-child button");
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await page.evaluate(() => document.activeElement?.id) === "forecast", "picking a place from the list focuses the forecast region");
    check(await page.$eval("#forecast", (node) => node.matches(":focus-visible") && getComputedStyle(node).boxShadow !== "none"),
      "the focused forecast region shows its focus ring after a pointer pick");
    await page.focus("#btn-lang");
    check((await page.$$("#forecast-chart > li")).length === 12, "the chart shows 12 hourly bars");
    check((await page.textContent("#forecast-place")).includes("Gent, Flanders, Belgium"), "the chosen place is the heading");
    check((await page.textContent("#forecast-summary")).includes("13:00"), "the summary names the first rainy hour");
    check((await page.textContent("#forecast-summary")).endsWith("°C.\nWind up to 40 km/h, gusts up to 70 km/h."), "English wind and gust maxima follow the temperature");
    check(urls.some((u) => new URL(u).searchParams.get("hourly")?.includes("wind_speed_10m,wind_gusts_10m")), "the request includes both wind variables");
    const region = () => page.$eval("#forecast", (node) => ({
      role: node.getAttribute("role"), tabindex: node.getAttribute("tabindex"), name: node.getAttribute("aria-label"),
      description: node.getAttribute("aria-description"), labelledby: node.getAttribute("aria-labelledby"),
      heading: document.getElementById("forecast-place").textContent,
      summary: document.getElementById("forecast-summary").textContent.replaceAll("\n", " "),
    }));
    let focused = false;
    for (let i = 0; i < 30 && !focused; i++) {
      await page.keyboard.press("Tab");
      focused = await page.evaluate(() => document.activeElement?.id === "forecast");
    }
    check(focused, "Tab reaches the forecast region");
    check(await page.$eval("#forecast", (node) => getComputedStyle(node).boxShadow !== "none" && node.matches(":focus-visible")),
      "the focused forecast region shows the shared focus ring");
    let announced = await region();
    check(announced.role === "region" && announced.tabindex === "0" && announced.labelledby === null,
      "the forecast is a focusable region named by script");
    check(announced.name === `Weather forecast for ${announced.heading}. ${announced.summary}` && announced.name.includes("13:00"),
      `the region name holds the intro, the place, and the whole prediction summary (${announced.name})`);
    check(announced.description === null, "the region has no description, which Narrator does not read");
    const label = await page.textContent("#forecast-chart > li:nth-child(5) .sr-only");
    check(label === "14:00: 1.2 mm rain, 70% chance, 12 °C, wind 20 km/h from the southwest", `bars carry a screen reader description (${label})`);
    const updated = await page.textContent("#forecast-updated");
    check(/\b\d{2}:\d{2}\b/.test(updated) && !/AM|PM/.test(updated), `the update time uses the 24-hour clock (${updated})`);
    const amounts = await page.$$eval("#forecast-chart .forecast-amount", (spans) => spans.map((s) => s.textContent));
    check(amounts[2] === "", "amounts below the 0.1 mm rain threshold get no label");
    check(urls.some((u) => u.includes("latitude=51.05") && u.includes("forecast_hours=25")), "the forecast request uses the picked place");
    check(await page.locator("#forecast a").count() === 0, "the forecast shows no attribution links, which the About view lists");
    check(await page.isVisible("#forecast-updated"), "the update time is still shown below the place name");
    await captureViews(page, "forecast-en");

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    check((await page.textContent("#forecast-summary")).includes("Regen verwacht"), "the forecast re-renders in Dutch");
    check((await page.textContent("#forecast-summary")).endsWith("°C.\nWind tot 40 km/u, windstoten tot 70 km/u."), "the wind summary re-renders in Dutch");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("Vlaanderen"));
    check(true, "the place name follows the language switch");
    announced = await region();
    check(announced.name === `Weerbericht voor ${announced.heading}. ${announced.summary}` && announced.name.includes("Vlaanderen")
      && announced.name.includes("Regen verwacht"), `the region name follows the language switch (${announced.name})`);
    await captureViews(page, "forecast-nl");

    await openSearch(page);
    await page.fill("#location-input", "Xyzzy");
    await page.click("#btn-search");
    await page.waitForSelector("#start-error:not(.hidden)");
    check((await page.textContent("#start-error")).includes("Xyzzy"), "an unknown place shows an error naming it");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.getElementById("start-error").textContent.startsWith("No place found"));
    check(true, "an error message follows the language switch");

    await page.fill("#location-input", "traag");
    await page.click("#btn-search");
    await page.fill("#location-input", "");
    await page.click("#btn-search");
    await page.waitForTimeout(1200);
    check(await page.isHidden("#place-choices"), "an empty search cancels a slower pending search");
    check((await page.textContent("#start-error")).startsWith("Enter a place"), "an empty search asks for a place");

    await page.fill("#location-input", "fout");
    await page.click("#btn-search");
    await page.waitForFunction(() => document.getElementById("start-error").textContent.includes("not available right now"));
    check(true, "a failing service shows its error message");
    // The mocked HTTP 500 above is intentional; drop its response and console entries from the error gate.
    const expected = (p) => p.includes("name=fout") || p.includes("status of 500");
    problems.splice(0, problems.length, ...problems.filter((p) => !expected(p)));

    await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await page.isHidden("#place-choices"), "a single match loads directly from ?location");

    await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check((await page.textContent("#forecast-place")).includes("Gent"), "the last location reloads at startup");

    check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 2: current location granted.
{
  const { browser, context, page, problems } = await launchBrowser({
    viewport: { width: 390, height: 844 },
    geolocation: { latitude: 50.8503, longitude: 4.3517 },
    permissions: ["geolocation"],
  });
  try {
    const urls = await mockOpenMeteo(context);
    const reverseUrls = [];
    let reverseFails = false;
    await context.route("https://nominatim.openstreetmap.org/**", (route) => {
      reverseUrls.push(route.request().url());
      const nl = new URL(route.request().url()).searchParams.get("accept-language") === "nl";
      return reverseFails ? route.fulfill({ status: 500, json: { error: true } }) : route.fulfill({ json: reverseBody(nl) });
    });
    await page.clock.install({ time: MOCK_NOW });
    await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    await page.click("#btn-current-location");
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await page.evaluate(() => document.activeElement?.id) === "forecast", "the current location button focuses the forecast region");
    check(urls.some((u) => u.includes("latitude=50.85") && u.includes("longitude=4.35")), "the forecast uses the device position");
    check(await page.isHidden("#location-form"), "the current location forecast hides the search row");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("Sint-Niklaas"));
    check((await page.textContent("#forecast-place")) === "Sint-Niklaas, East Flanders, Belgium (current location)",
      "the current location shows its town, province and country");
    check(reverseUrls.length === 1 && reverseUrls[0].includes("lat=50.850&lon=4.352") && reverseUrls[0].includes("accept-language=en"),
      `the name is looked up once with rounded coordinates (${reverseUrls.join(", ")})`);
    check(await page.locator("#forecast a").count() === 0, "a named current location shows no attribution links");
    await captureViews(page, "current-location-en");

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("Oost-Vlaanderen"));
    check((await page.textContent("#forecast-place")) === "Sint-Niklaas, Oost-Vlaanderen, België (huidige locatie)",
      "the current location name follows the language switch");
    check(reverseUrls.length === 2 && reverseUrls[1].includes("accept-language=nl"), "the language switch looks up the Dutch name");
    await captureViews(page, "current-location-nl");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("East Flanders"));

    reverseFails = true;
    await openSearch(page);
    await Promise.all([
      page.waitForResponse((response) => response.url().startsWith("https://nominatim.openstreetmap.org/")),
      page.click("#btn-current-location"),
    ]);
    await page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"));
    check((await page.textContent("#forecast-place")) === "Current location (50.85, 4.35)", "a failed lookup keeps the rounded coordinates");
    check(await page.isHidden("#start-error"), "a failed lookup shows no error");

    await openSearch(page);
    await page.fill("#location-input", "Brussel");
    await page.click("#btn-search");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent === "Gent, Flanders, Belgium");
    // The mocked HTTP 500 lookup above is intentional; drop its response and console entries from the error gate.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("nominatim.openstreetmap.org") && !p.includes("status of 500")));
    check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 3: current location denied.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    await mockOpenMeteo(context);
    await context.clearPermissions();
    await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    await page.click("#btn-current-location");
    await page.waitForSelector("#start-error:not(.hidden)");
    check((await page.textContent("#start-error")).toLowerCase().includes("location access"), "a denied location shows its error");
    check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

/**
 * Measure the start view layout: overflow of the content area or the page, and the boxes of key elements.
 *
 * @param {object} page - Playwright page showing a forecast.
 * @returns {Promise<object>} Overflow in pixels and bounding boxes keyed by element.
 */
function measureStartLayout(page) {
  return page.evaluate(() => {
    const box = (selector) => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    };
    const content = document.getElementById("start-content");
    return {
      overflow: Math.max(content.scrollHeight - content.clientHeight, document.documentElement.scrollHeight - window.innerHeight),
      locate: box("#btn-current-location"),
      input: box("#location-input"),
      place: box("#forecast-place"),
      updated: box(".forecast-updated"),
      chart: box("#forecast-chart"),
    };
  });
}

// Scenario 4: one layout at every size, with the location button beside the field and the details below the chart.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    await openSearch(page);

    for (const [width, height] of [[1280, 900], [1280, 800], [390, 844], [390, 667], [320, 568]]) {
      await resizeViewport(page, width, height);
      const layout = await measureStartLayout(page);
      const size = `${width}x${height}`;
      const sameRow = Math.abs((layout.locate.top + layout.locate.bottom) - (layout.input.top + layout.input.bottom)) <= 2;
      check(sameRow && layout.locate.right <= layout.input.left, `the current-location button sits left of the search field at ${size}`);
      check(layout.place.top >= layout.chart.bottom, `the place name sits below the chart at ${size}`);
      check(layout.updated.top >= layout.place.bottom, `the update time has its own line below the place name at ${size}`);
      if (size === "1280x800" || size === "390x667") {
        check(layout.overflow <= 0, `the forecast fits without scrolling at ${size} (overflow ${layout.overflow}px)`);
      }
    }
    // A shown tooltip must not add its text to the name, so check while the button has keyboard focus.
    // Keyboard order follows the visual order: location button, search field, submit button.
    await page.focus("#location-input");
    await page.keyboard.press("Shift+Tab");
    const focusedId = await page.evaluate(() => document.activeElement.id);
    const named = await page.getByRole("button", { name: "Use current location", exact: true }).count();
    check(focusedId === "btn-current-location" && named === 1, `the focused icon button is named exactly once (${focusedId}, ${named} match)`);
    // Descriptions come from aria-describedby, and the old CSS data-tooltip and title copies are gone.
    const described = await page.getByRole("button", { name: "Open settings", description: "Settings", exact: true }).count();
    const langDescribed = await page.getByRole("button", { name: "Switch language", description: "Language: [EN] → NL", exact: true }).count();
    // The shared help page in the About view keeps the native title of its clear-search button, so it stays out.
    const leftovers = await page.evaluate(() => [...document.querySelectorAll("[data-tooltip], button[title]")].filter((node) => !node.closest("#screen-about")).length);
    check(described === 1 && langDescribed === 1 && leftovers === 0,
      `the settings and language buttons expose their tooltip as a description, with no data-tooltip or title (${described}, ${langDescribed}, ${leftovers})`);
    check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 5: calm wind, threshold boundaries, rounding, and independently missing series.
{
  const { browser, context, page, problems } = await launchBrowser();
  try {
    await mockOpenMeteo(context);
    await storeSettings(context, { showWind: true });
    await page.clock.install({ time: MOCK_NOW });
    const cases = [
      [20, 35, "Wind up to 20 km/h.", "Wind tot 20 km/u."],
      [20.4, 49.9, "Wind up to 20 km/h.", "Wind tot 20 km/u."],
      [20.6, 50, "Wind up to 21 km/h, gusts up to 50 km/h.", "Wind tot 21 km/u, windstoten tot 50 km/u."],
      [40, 70.6, "Wind up to 40 km/h, gusts up to 71 km/h.", "Wind tot 40 km/u, windstoten tot 71 km/u."],
      [0, 0, "Wind up to 0 km/h.", "Wind tot 0 km/u."],
      [null, null, "", ""],
      [20, null, "Wind up to 20 km/h.", "Wind tot 20 km/u."],
      [null, 70, "Gusts up to 70 km/h.", "Windstoten tot 70 km/u."],
      [null, 35, "", ""],
    ];
    for (const [speed, gusts, en, nl] of cases) {
      const body = forecastBody();
      body.hourly.wind_speed_10m = RAIN.map(() => speed);
      body.hourly.wind_gusts_10m = RAIN.map(() => gusts);
      await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: body }));
      await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" });
      await page.waitForSelector("#forecast:not(.hidden)");
      for (const [lang, expected] of [["en", en], ["nl", nl]]) {
        if (lang === "nl") {
          await page.click("#btn-lang");
          await page.waitForFunction(() => document.documentElement.lang === "nl");
        }
        const summary = await page.textContent("#forecast-summary");
        check(summary.split("°C.")[1] === (expected ? `\n${expected}` : ""), `${lang} summary handles speed ${speed}, gusts ${gusts}`);
      }
    }
    check(problems.length === 0, `no wind scenario console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 6: current-hour icons, language changes, missing data, and inline phone layout.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    const urls = await mockOpenMeteo(context);
    await storeSettings(context, { showConditions: true });
    let body = forecastBody();
    await context.route("https://api.open-meteo.com/**", (route) => {
      urls.push(route.request().url());
      return route.fulfill({ json: body });
    });
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "condition scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    const summary = page.locator("#forecast-summary");
    const text = (await summary.textContent()).trim();
    const height = (await summary.boundingBox()).height;
    check(await summary.getByRole("img", { name: "Rain", exact: true }).count() === 1, "rain icon has an accessible English name");
    check(await summary.locator(":scope > svg:first-child.icon-weather-rain").count() === 1,
      "current-hour rain icon precedes the summary text");
    check(urls.some((u) => new URL(u).searchParams.get("hourly")?.includes("weather_code,is_day")),
      "the request includes weather code and daylight");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    check(await summary.getByRole("img", { name: "Regen", exact: true }).count() === 1, "rain icon follows the Dutch language switch");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "en");

    for (const [code, day, icon, label] of [
      [0, 0, "clear-night", "Clear"], [0, 1, "clear-day", "Clear"],
      [2, 0, "partly-night", "Partly cloudy"], [2, 1, "partly-day", "Partly cloudy"],
      [3, 1, "cloudy", "Cloudy"], [45, 1, "fog", "Fog"],
      [71, 1, "snow", "Snow"], [95, 1, "thunder", "Thunderstorm"],
      [null, 1, null, null], [999, 1, null, null], [0, null, null, null],
    ]) {
      body = forecastBody();
      body.hourly.weather_code[0] = code;
      body.hourly.is_day[0] = day;
      if (code === null) {
        delete body.hourly.weather_code;
      }
      await openSearch(page);
      await Promise.all([
        page.waitForResponse((response) => response.url().startsWith("https://api.open-meteo.com/")),
        page.click("#btn-search"),
      ]);
      await page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"));
      const actualText = (await summary.textContent()).trim();
      check(actualText === text, `condition ${code}/${day} preserves the summary text${actualText === text ? "" : `: ${actualText}`}`);
      if (icon) {
        check(await summary.getByRole("img", { name: label, exact: true }).count() === 1
          && await summary.locator(`svg.icon-weather-${icon}`).count() === 1, `condition ${code}/${day} renders ${icon}`);
        check(await summary.locator("svg").count() === 1, "refresh replaces the previous condition icon");
      }
      else {
        check(await summary.locator("svg").count() === 0, `condition ${code}/${day} omits the icon`);
        check(Math.abs((await summary.boundingBox()).height - height) < 1, "icon adds no summary line at 390px");
      }
      if (icon === "clear-night") {
        await captureViews(page, "condition-night");
      }
    }
    check(problems.length === 0, `no condition scenario console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 7: a stale forecast refreshes quietly when the app becomes visible again.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 }, timezoneId: "Europe/Brussels" });
  try {
    await mockOpenMeteo(context);
    const forecastUrls = [];
    let answer = (route) => route.fulfill({ json: forecastBody() });
    await context.route("https://api.open-meteo.com/**", (route) => {
      forecastUrls.push(route.request().url());
      return answer(route);
    });
    await page.clock.install({ time: new Date(2026, 9, 28, 10, 0) });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "refresh scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    const updated = () => page.textContent("#forecast-updated");
    const becomeVisible = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    const settle = () => page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"))
      .then(() => page.waitForTimeout(300));
    check(forecastUrls.length === 1 && (await updated()).includes("10:00"), "the first forecast is fetched at 10:00");

    await page.clock.fastForward("05:00");
    await becomeVisible();
    await settle();
    check(forecastUrls.length === 1, "a 5-minute-old forecast is not refreshed");

    answer = (route) => new Promise((resolve) => setTimeout(resolve, 500)).then(() => route.fulfill({ json: forecastBody() }));
    await page.clock.fastForward("11:00");
    await becomeVisible();
    await page.waitForTimeout(200);
    const whileLoading = await page.evaluate(() => ({
      status: document.getElementById("forecast-status").classList.contains("hidden"),
      bars: document.querySelectorAll("#forecast-chart > li").length,
    }));
    check(whileLoading.status && whileLoading.bars === 12, "a background refresh keeps the chart and shows no loading line");
    await page.waitForFunction(() => document.getElementById("forecast-updated").textContent.includes("10:16"));
    check(forecastUrls.length === 2, "a 16-minute-old forecast is refreshed once on visibilitychange");

    answer = (route) => route.fulfill({ status: 500, json: { error: true } });
    await page.clock.fastForward("16:00");
    await becomeVisible();
    await settle();
    check(forecastUrls.length === 3, "a stale forecast requests a refresh again");
    const kept = await page.evaluate(() => ({
      error: document.getElementById("start-error").classList.contains("hidden"),
      bars: document.querySelectorAll("#forecast-chart > li").length,
      updated: document.getElementById("forecast-updated").textContent,
    }));
    check(kept.error && kept.bars === 12 && kept.updated.includes("10:16"), "a failed refresh keeps the chart and update time without an error");
    // The mocked HTTP 500 above is intentional; drop its response and console entries from the error gate.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("api.open-meteo.com") && !p.includes("status of 500")));

    answer = (route) => route.fulfill({ json: forecastBody() });
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await page.waitForFunction(() => document.getElementById("forecast-updated").textContent.includes("10:32"));
    check(forecastUrls.length === 4, "a page restored from the back-forward cache refreshes a stale forecast");

    await page.clock.fastForward("16:00");
    await context.setOffline(true);
    await becomeVisible();
    await settle();
    await context.setOffline(false);
    check(forecastUrls.length === 4 && (await updated()).includes("10:32"), "an offline device skips the refresh");
    check(problems.length === 0, `no refresh scenario console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 8: the first column reads "Now" in bold only while it is the current hour of the forecast timezone.
{
  // A device timezone far from the forecast's proves the forecast timezone decides the current hour.
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 320, height: 568 }, timezoneId: "Asia/Tokyo" });
  try {
    await mockOpenMeteo(context);
    const body = forecastBody();
    body.hourly.precipitation = [0, 0.6, ...RAIN.slice(2)];
    await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: body }));
    // 10:20 in Brussels, so the first forecast hour (10:00) is the current one.
    await page.clock.install({ time: new Date("2026-10-28T09:20:00Z") });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "now-label scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    await page.evaluate(() => document.fonts.ready);
    await captureViews(page, "now-en");
    const readChart = () => page.evaluate(() => {
      const hours = [...document.querySelectorAll("#forecast-chart > li")];
      const bounds = hours.map((hour) => hour.querySelector(".forecast-time"))
        .filter((label) => getComputedStyle(label).visibility !== "hidden")
        .map((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          return range.getBoundingClientRect();
        });
      return {
        labels: hours.map((hour) => hour.querySelector(".forecast-time").textContent),
        weights: hours.map((hour) => getComputedStyle(hour.querySelector(".forecast-time")).fontWeight),
        nowClass: hours.map((hour) => hour.classList.contains("is-now")),
        description: hours[0].querySelector(".sr-only").textContent,
        gap: Math.min(...bounds.slice(1).map((rect, i) => rect.left - bounds[i].right)),
        summary: document.getElementById("forecast-summary").textContent.trim(),
      };
    });
    const clockLabels = (chart) => chart.labels.slice(1).every((label, i) => label === `${11 + i}:00`);
    let chart = await readChart();
    check(chart.labels[0] === "Now" && chart.weights[0] === "700", `the current hour is labeled "Now" in bold (${chart.labels[0]}, ${chart.weights[0]})`);
    check(clockLabels(chart) && chart.weights.slice(1).every((w) => w !== "700") && chart.nowClass.filter(Boolean).length === 1,
      "the other hours keep their clock times in regular weight");
    check(chart.description.startsWith("Now: 0.6 mm rain"), `the screen reader description says "Now" (${chart.description})`);
    check(chart.gap >= 2, `the "Now" label keeps a 2px gap at 320px (${chart.gap.toFixed(2)}px)`);
    check(chart.summary.startsWith("Rain expected now (up to 2.6 mm per hour)."), `the summary says rain is expected now (${chart.summary})`);

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    await captureViews(page, "now-nl");
    chart = await readChart();
    check(chart.labels[0] === "Nu" && chart.weights[0] === "700" && clockLabels(chart), `the Dutch current hour is labeled "Nu" (${chart.labels[0]})`);
    check(chart.description.startsWith("Nu: 0,6 mm regen"), `the Dutch screen reader description says "Nu" (${chart.description})`);
    check(chart.summary.startsWith("Nu regen verwacht (tot 2,6 mm per uur)."), `the Dutch summary says rain is expected now (${chart.summary})`);

    // 11:05 in Brussels: a re-render drops the past 10:00 hour and starts at the new current hour.
    await page.clock.setSystemTime(new Date("2026-10-28T10:05:00Z"));
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "en");
    chart = await readChart();
    check(chart.labels.length === 11 && chart.labels[0] === "Now" && chart.labels[1] === "12:00" && chart.nowClass.filter(Boolean).length === 1,
      `a re-rendered chart starts at the new current hour (${chart.labels.slice(0, 2).join(", ")})`);
    check(chart.summary.startsWith("Rain expected from 13:00"), `the summary leaves out the past hour (${chart.summary})`);

    // A dry current hour keeps the time of the first rain in the summary.
    await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: forecastBody() }));
    await page.clock.setSystemTime(new Date("2026-10-28T09:20:00Z"));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    chart = await readChart();
    check(chart.labels[0] === "Now" && chart.summary.startsWith("Rain expected from 13:00"), `a dry current hour keeps the first rain time (${chart.summary})`);
    check(problems.length === 0, `no now-label console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 9: an offline start shows the last saved forecast while at least 6 of its hours lie ahead.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 }, timezoneId: "Europe/Brussels" });
  try {
    await mockOpenMeteo(context);
    const forecastUrls = [];
    let online = true;
    await context.route("https://api.open-meteo.com/**", (route) => {
      forecastUrls.push(route.request().url());
      return online ? route.fulfill({ json: dayForecastBody() }) : route.abort("internetdisconnected");
    });
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "offline-start scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");

    const start = async (minutesLater) => {
      await page.clock.setSystemTime(new Date(MOCK_NOW.getTime() + minutesLater * 60 * 1000));
      await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"));
      return page.evaluate(() => ({
        shown: !document.getElementById("forecast").classList.contains("hidden"),
        error: document.getElementById("start-error").classList.contains("hidden") ? "" : document.getElementById("start-error").textContent,
        labels: [...document.querySelectorAll("#forecast-chart .forecast-time")].map((label) => label.textContent),
        description: document.querySelector("#forecast-chart .sr-only")?.textContent || "",
        place: document.getElementById("forecast-place").textContent,
        updated: document.getElementById("forecast-updated").textContent,
      }));
    };
    online = false;
    let view = await start(30);
    await captureViews(page, "offline-start");
    check(new URL(forecastUrls[0]).searchParams.get("forecast_hours") === "25", "the forecast request asks for 25 hourly steps");
    check(forecastUrls.length === 2, "an offline start still tries to fetch the forecast");
    check(view.shown && !view.error && view.place.includes("Gent") && view.labels.length === 12
      && view.labels[0] === "Now" && view.labels[1] === "11:00",
      `an offline start shows the saved chart without an error (${view.error || view.labels.slice(0, 2).join(", ")})`);
    check(view.updated === "Updated at 10:20", `the saved chart keeps its original update time (${view.updated})`);

    view = await start(3 * 60);
    check(view.shown && !view.error && view.labels.length === 12 && view.labels[0] === "Now" && view.labels[1] === "14:00"
      && view.labels[11] === "00:00" && view.description.startsWith("Now: 0.4 mm rain"),
      `3 hours later the saved chart starts at 13:00 (${view.labels.slice(0, 2).join(", ")}, ${view.description})`);
    check(view.updated === "Updated at 10:20", `3 hours later the update time still reads 10:20 (${view.updated})`);

    view = await start(20 * 60);
    check(!view.shown && view.error.startsWith("The forecast service could not be reached"),
      `20 hours later the network error replaces the 4 remaining saved hours (${view.error})`);

    online = true;
    view = await start(3 * 60);
    check(view.shown && !view.error && view.updated === "Updated at 13:20", `a successful start replaces the saved forecast (${view.updated})`);

    // 06:20 the next day: a failed background refresh leaves 4 shown hours, too few to keep.
    const refresh = async (minutesLater) => {
      await page.clock.setSystemTime(new Date(MOCK_NOW.getTime() + minutesLater * 60 * 1000));
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await page.waitForTimeout(300);
      await page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"));
      return page.evaluate(() => ({
        shown: !document.getElementById("forecast").classList.contains("hidden"),
        error: !document.getElementById("start-error").classList.contains("hidden"),
      }));
    };
    online = false;
    let refreshed = await refresh(20 * 60);
    check(!refreshed.shown && refreshed.error, "a failed refresh with under 6 hours left hides the chart and shows the error");
    online = true;
    refreshed = await refresh(20 * 60 + 20);
    check(refreshed.shown && !refreshed.error, "the next refresh brings the chart back and clears the error");
    // The aborted forecast requests above are intentional; drop their network and console entries from the error gate.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("api.open-meteo.com") && !p.includes("ERR_INTERNET_DISCONNECTED")));
    check(problems.length === 0, `no offline-start console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 10: resuming the app drops past hours, whether its refresh fails or is skipped offline.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 }, timezoneId: "Europe/Brussels" });
  try {
    await mockOpenMeteo(context);
    const forecastUrls = [];
    let online = true;
    await context.route("https://api.open-meteo.com/**", (route) => {
      forecastUrls.push(route.request().url());
      return online ? route.fulfill({ json: dayForecastBody() }) : route.abort("internetdisconnected");
    });
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "resume scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");

    const resume = async (minutesLater, event) => {
      await page.clock.setSystemTime(new Date(MOCK_NOW.getTime() + minutesLater * 60 * 1000));
      await page.evaluate((name) => {
        if (name === "pageshow") {
          window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
        }
        else {
          document.dispatchEvent(new Event("visibilitychange"));
        }
      }, event);
      await page.waitForTimeout(300);
      await page.waitForFunction(() => document.getElementById("forecast-status").classList.contains("hidden"));
      return page.evaluate(() => ({
        shown: !document.getElementById("forecast").classList.contains("hidden"),
        error: document.getElementById("start-error").classList.contains("hidden") ? "" : document.getElementById("start-error").textContent,
        labels: [...document.querySelectorAll("#forecast-chart .forecast-time")].map((label) => label.textContent),
        summary: document.getElementById("forecast-summary").textContent.trim(),
      }));
    };
    const failures = [];
    const expect = (condition, message) => {
      if (!condition) {
        failures.push(message);
      }
    };

    // 14:05: the refresh of the 10:20 forecast fails with 20 hours left.
    online = false;
    let view = await resume(225, "visibilitychange");
    expect(forecastUrls.length === 2, `a stale forecast tries to refresh (${forecastUrls.length} requests)`);
    expect(view.shown && !view.error && view.labels.length === 12 && view.labels[0] === "Now" && view.labels[1] === "15:00",
      `a failed refresh starts the chart at 14:00 (${view.error || view.labels.slice(0, 2).join(", ")})`);
    expect(view.summary.startsWith("Rain expected now"), `a failed refresh summarizes only the coming hours (${view.summary})`);

    // 16:05 offline: no refresh runs, but the chart still moves on.
    await context.setOffline(true);
    view = await resume(345, "pageshow");
    expect(forecastUrls.length === 2, `an offline resume skips the refresh (${forecastUrls.length} requests)`);
    expect(view.shown && !view.error && view.labels[0] === "Now" && view.labels[1] === "17:00",
      `an offline resume starts the chart at 16:00 (${view.error || view.labels.slice(0, 2).join(", ")})`);

    // 06:20 the next day, still offline: 4 hours are left, too few to keep.
    view = await resume(20 * 60, "visibilitychange");
    expect(!view.shown && view.error.startsWith("The forecast service could not be reached"),
      `an offline resume with under 6 hours left shows the network error (${view.shown ? view.labels.slice(0, 2).join(", ") : view.error})`);

    await context.setOffline(false);
    online = true;
    view = await resume(20 * 60 + 5, "visibilitychange");
    expect(view.shown && !view.error && forecastUrls.length === 3, `the first online resume fetches the forecast again (${view.error})`);
    check(failures.length === 0, `resuming drops past hours after a failed or skipped refresh${failures.length ? `:\n${failures.join("\n")}` : ""}`);
    // The aborted forecast requests above are intentional; drop their network and console entries from the error gate.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("api.open-meteo.com") && !p.includes("ERR_INTERNET_DISCONNECTED")));
    check(problems.length === 0, `no resume console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 11: a shown forecast hides the search row, and the footer button shows it again.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" })).status() === 200, "search row scenario receives HTTP 200");
    check(await page.isVisible("#location-form") && await page.isHidden("#btn-change-place"),
      "a start without a saved place shows the search row and no change place button");

    await page.fill("#location-input", "Gent");
    await page.click("#btn-search");
    await page.click("#place-choices li:first-child button");
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await page.isHidden("#location-form"), "choosing a place hides the search row");
    check(await page.isVisible("#btn-change-place") && (await page.getAttribute("#btn-change-place", "aria-expanded")) === "false",
      "the change place button is shown, collapsed");
    check((await page.getAttribute("#btn-change-place", "aria-label")) === "Search another place", "the change place button has an English name");
    await captureViews(page, "search-row-hidden");

    await page.click("#btn-change-place");
    check(await page.isVisible("#location-form"), "the change place button shows the search row");
    check(await page.evaluate(() => document.activeElement.id) === "location-input", "showing the search row focuses the search field");
    check((await page.getAttribute("#btn-change-place", "aria-expanded")) === "true", "the change place button is expanded");
    await captureViews(page, "search-row-shown");
    await page.click("#btn-change-place");
    check(await page.isHidden("#location-form"), "the change place button hides the search row again");

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    check((await page.getAttribute("#btn-change-place", "aria-label")) === "Zoek een andere plaats", "the change place button has a Dutch name");
    check(await page.isHidden("#location-form"), "a language switch keeps the search row hidden");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "en");

    await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await page.isHidden("#location-form"), "a start with a saved place hides the search row");

    await page.click("#btn-about");
    check((await page.textContent("[aria-controls='about-faq-icon-search'] .help-page__faq-question-text")).trim() === "Search", "About lists the search icon");
    await page.click("#btn-about-back");
    check(problems.length === 0, `no search row console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 12: a failed first forecast keeps the search row visible with the error.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    await mockOpenMeteo(context);
    await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ status: 500, json: { error: true } }));
    await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" });
    await page.waitForSelector("#start-error:not(.hidden)");
    check(await page.isVisible("#location-form") && await page.isHidden("#btn-change-place"),
      "a failed first forecast keeps the search row and hides the change place button");
    // The mocked HTTP 500 forecast is intentional; drop its response and console entries from the error gate.
    problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("api.open-meteo.com") && !p.includes("status of 500")));
    check(problems.length === 0, `no failed forecast console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 13: the rain bars, amounts and wet summary follow the accent color.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
    // The tallest bar, at 2.6 mm, with its amount label.
    const column = "#forecast-chart > li:nth-child(6)";

    for (const accent of ["red", "yellow"]) {
      check((await page.goto(`${server.url}?lang=en&location=Brussel&theme-color=${accent}`, { waitUntil: "networkidle" })).status() === 200,
        `${accent} accent scenario receives HTTP 200`);
      await page.waitForSelector("#forecast:not(.hidden)");
      await captureViews(page, `accent-${accent}`);
    }

    for (const [theme, accent, bar, text] of [
      ["light", "blue", "#3b82f6", "#1d4ed8"], ["light", "yellow", "#b88000", "#854d0e"], ["light", "red", "#ef4444", "#b91c1c"],
      ["dark", "blue", "#60a5fa", "#93c5fd"], ["dark", "yellow", "#fbbf24", "#fde68a"], ["dark", "red", "#f87171", "#fca5a5"],
    ]) {
      await page.goto(`${server.url}?lang=en&location=Brussel&theme=${theme}&theme-color=${accent}`, { waitUntil: "networkidle" });
      await page.waitForSelector("#forecast:not(.hidden)");
      const colors = await page.evaluate((selector) => ({
        bar: getComputedStyle(document.querySelector(`${selector} .forecast-bar`)).backgroundColor,
        amount: getComputedStyle(document.querySelector(`${selector} .forecast-amount`)).color,
        summary: getComputedStyle(document.getElementById("forecast-summary")).color,
        buttonText: ["btn-search"].map((id) => getComputedStyle(document.getElementById(id)).color),
        buttonFill: getComputedStyle(document.getElementById("btn-search")).backgroundColor,
      }), column);
      // The look's AA labels: dark on yellow, on dark blue, and on dark red; white on the light blue and red fills.
      const label = accent === "yellow" ? "#111827" : (theme === "dark" ? "#011a26" : "#ffffff");
      check(colors.buttonText.every((color) => color === rgb(label)),
        `${theme} ${accent} buttons use ${label} text (${colors.buttonText.join(", ")})`);
      if (accent === "yellow") {
        // Yellow takes the bright look's AA-adjusted fill (support.webapp ADR-0002).
        const fill = theme === "light" ? "#b88000" : "#d97706";
        check(colors.buttonFill === rgb(fill), `${theme} yellow buttons take the ${fill} fill (${colors.buttonFill})`);
      }
      check(colors.bar === rgb(bar), `${theme} ${accent} rain bars use ${bar} (${colors.bar})`);
      check(colors.amount === rgb(text) && colors.summary === rgb(text),
        `${theme} ${accent} amounts and wet summary use ${text} (${colors.amount}, ${colors.summary})`);
    }
    check(problems.length === 0, `no accent console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 14: wind stays hidden until the setting is saved, and its hourly row needs a tall enough screen.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "wind setting scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    await captureViews(page, "wind-off");
    const windView = () => page.evaluate(() => {
      const cells = [...document.querySelectorAll("#forecast-chart .forecast-wind")];
      const content = document.getElementById("start-content");
      return {
        summary: document.getElementById("forecast-summary").textContent,
        cells: cells.map((cell) => cell.querySelector(".forecast-wind-speed")?.textContent ?? cell.textContent),
        arrows: cells.map((cell) => {
          const arrow = cell.querySelector("svg.forecast-wind-arrow");
          const speed = cell.querySelector(".forecast-wind-speed");
          // A rotated arrow has a larger bounding box, so compare its center with the top of the speed.
          const box = arrow && arrow.getBoundingClientRect();
          return box && speed && (box.top + box.bottom) / 2 < speed.getBoundingClientRect().top
            ? arrow.style.transform : "";
        }),
        visible: cells.filter((cell) => cell.getClientRects().length > 0).length,
        legend: document.querySelectorAll("#forecast .forecast-legend").length,
        description: document.querySelector("#forecast-chart .sr-only").textContent,
        overflow: Math.max(content.scrollHeight - content.clientHeight, document.documentElement.scrollHeight - window.innerHeight),
      };
    });
    const saveWind = async (on) => {
      await page.click("#btn-config");
      const checked = await page.isChecked("#config-show-wind");
      await page.setChecked("#config-show-wind", on);
      await page.click("#btn-config-save");
      await page.waitForSelector("#screen-start:not(.hidden)");
      return checked;
    };

    let view = await windView();
    check(!view.summary.includes("Wind") && view.cells.length === 0, "without a stored setting the forecast shows no wind");
    check(!view.description.includes("wind"), "without the setting the hour descriptions leave out wind");
    check(await saveWind(true) === false, "Settings shows the wind checkbox unchecked by default");
    view = await windView();
    check(view.summary.endsWith("°C.\nWind up to 40 km/h, gusts up to 70 km/h."), "saving the setting adds the wind summary");
    check(view.cells.length === 12 && view.cells[0] === "40" && view.cells[1] === "20" && view.visible === 12,
      `saving the setting shows twelve hourly wind cells (${view.cells.slice(0, 2).join(", ")}, ${view.visible} visible)`);
    check(view.legend === 0, "the forecast card has no legend, which the About guide replaces");
    check(view.description.endsWith(", wind 40 km/h from the southwest"), `the first hour description ends with its wind (${view.description})`);
    check(view.arrows.every((transform) => transform === "rotate(45deg)"),
      `every wind cell has an arrow pointing northeast above its speed (${view.arrows[0]})`);
    check(await page.evaluate(() => JSON.parse(localStorage.getItem("meteo_preferences")).showWind) === true,
      "localStorage remembers the wind setting");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check((await windView()).cells.length === 12, "a reload keeps the hourly wind shown");
    await captureViews(page, "wind-on");

    await openSearch(page);
    for (const [width, height, shown] of [[1280, 800, true], [390, 700, true], [1280, 799, false], [390, 667, false], [390, 844, true]]) {
      await page.setViewportSize({ width, height });
      view = await windView();
      const size = `${width}x${height}`;
      check(view.visible === (shown ? 12 : 0), `hourly wind is ${shown ? "shown" : "hidden"} at ${size}`);
      check(view.summary.includes("Wind up to 40 km/h"), `the wind summary stays at ${size}`);
      if (shown || size === "390x667") {
        check(view.overflow <= 0, `the forecast with search row fits without scrolling at ${size} (overflow ${view.overflow}px)`);
      }
    }

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    view = await windView();
    check(view.description.endsWith(", wind 40 km/u uit het zuidwesten") && view.summary.endsWith("Wind tot 40 km/u, windstoten tot 70 km/u."),
      "the wind row description and summary follow the Dutch language switch");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "en");

    const calm = forecastBody();
    delete calm.hourly.wind_direction_10m;
    await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: calm }));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    view = await windView();
    check(view.cells.length === 12 && view.arrows.every((transform) => transform === "")
      && view.description.endsWith(", wind 40 km/h"), "without directions the wind cells show no arrows and no direction");

    check(await saveWind(false) === true, "Settings shows the stored wind setting checked");
    view = await windView();
    check(!view.summary.includes("Wind") && view.cells.length === 0, "turning the setting off removes the wind summary and row");
    check(problems.length === 0, `no wind setting console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 15: sky conditions stay hidden until the setting is saved, and their hourly row needs a tall enough screen.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "sky setting scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    const skyView = () => page.evaluate(() => {
      const cells = [...document.querySelectorAll("#forecast-chart .forecast-sky")];
      const content = document.getElementById("start-content");
      return {
        summaryIcons: [...document.querySelectorAll("#forecast-summary svg")].map((svg) => svg.getAttribute("class")),
        icons: cells.map((cell) => cell.querySelector("svg")?.getAttribute("class") || ""),
        visible: cells.filter((cell) => cell.getClientRects().length > 0).length,
        description: document.querySelector("#forecast-chart .sr-only").textContent,
        overflow: Math.max(content.scrollHeight - content.clientHeight, document.documentElement.scrollHeight - window.innerHeight),
      };
    });
    const saveSky = async (on, wind = false) => {
      await page.click("#btn-config");
      const checked = await page.isChecked("#config-show-conditions");
      await page.setChecked("#config-show-conditions", on);
      await page.setChecked("#config-show-wind", wind);
      await page.click("#btn-config-save");
      await page.waitForSelector("#screen-start:not(.hidden)");
      return checked;
    };

    let view = await skyView();
    check(view.summaryIcons.length === 0 && view.icons.length === 0, "without a stored setting the forecast shows no condition icons");
    check(await saveSky(true) === false, "Settings shows the sky checkbox unchecked by default");
    view = await skyView();
    check(view.summaryIcons.length === 1 && view.summaryIcons[0].includes("icon-weather-rain"), "saving the setting adds the summary rain icon");
    check(view.icons.length === 12 && view.visible === 12 && view.icons[0].includes("icon-weather-rain")
      && view.icons[1].includes("icon-weather-clear-day"), `saving the setting shows twelve hourly icons (${view.icons.slice(0, 2).join(", ")})`);
    check(view.description.endsWith(", rain"), `the first hour description ends with its condition (${view.description})`);
    check(await page.evaluate(() => JSON.parse(localStorage.getItem("meteo_preferences")).showConditions) === true,
      "localStorage remembers the sky setting");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check((await skyView()).icons.length === 12, "a reload keeps the hourly icons shown");
    await captureViews(page, "sky-on");

    await saveSky(true, true);
    await captureViews(page, "sky-wind-on");
    await openSearch(page);
    for (const [width, height, shown] of [[1280, 800, true], [390, 700, true], [1280, 799, false], [390, 667, false], [320, 568, false]]) {
      await page.setViewportSize({ width, height });
      view = await skyView();
      const size = `${width}x${height}`;
      check(view.visible === (shown ? 12 : 0) && view.summaryIcons.length === 1,
        `hourly icons are ${shown ? "shown" : "hidden"} and the summary icon stays at ${size}`);
      if (shown || size === "390x667") {
        check(view.overflow <= 0, `the forecast with both rows and the search row fits at ${size} (overflow ${view.overflow}px)`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    view = await skyView();
    check(view.description.endsWith(", regen, wind 40 km/u uit het zuidwesten"), `the hour description follows the Dutch language switch (${view.description})`);
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "en");

    check(await saveSky(false) === true, "Settings shows the stored sky setting checked");
    view = await skyView();
    check(view.summaryIcons.length === 0 && view.icons.length === 0, "turning the setting off removes the summary and hourly icons");
    check(problems.length === 0, `no sky setting console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 16: the About guide numbers every element of a sample card with all options on.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    await mockOpenMeteo(context);
    check((await page.goto(`${server.url}?lang=en&view=about`, { waitUntil: "networkidle" })).status() === 200,
      "guide scenario receives HTTP 200");
    await page.waitForSelector("#screen-about:not(.hidden)");
    const guideView = () => page.evaluate(() => {
      // The sky item holds the icon list, which only has a size once its FAQ item is open.
      const sky = document.querySelectorAll(".guide-faq > button")[5];
      if (sky.getAttribute("aria-expanded") !== "true") {
        sky.click();
      }
      const sample = document.getElementById("guide-sample");
      const center = (node) => {
        const rect = node.getBoundingClientRect();
        return (rect.top + rect.bottom) / 2;
      };
      const columns = [...sample.querySelectorAll(".forecast-chart > li")];
      const wettest = columns[5];
      const last = columns[columns.length - 1];
      const targets = [
        sample.querySelector(".forecast-summary"), wettest.querySelector(".forecast-amount"),
        wettest.querySelector(".forecast-bar-track"), last.querySelector(".forecast-chance"),
        columns[0].querySelector(".forecast-time"), last.querySelector(".forecast-sky"),
        columns[0].querySelector(".forecast-temp"), last.querySelector(".forecast-wind"),
        sample.querySelector(".guide-place"), sample.querySelector(".guide-updated"),
      ];
      const badges = [...sample.querySelectorAll(".guide-badge")];
      const items = [...document.querySelectorAll(".guide-faq")];
      return {
        hidden: sample.getAttribute("aria-hidden"),
        summary: sample.querySelector(".forecast-summary").textContent.trim(),
        summaryIcons: sample.querySelectorAll(".forecast-summary svg").length,
        columns: columns.length,
        sky: [...sample.querySelectorAll(".forecast-sky")].filter((c) => c.querySelector("svg") && c.getClientRects().length).length,
        wind: [...sample.querySelectorAll(".forecast-wind")].filter((c) => c.getClientRects().length).length,
        firstTime: columns[0].querySelector(".forecast-time").textContent,
        badges: badges.map((badge) => badge.textContent),
        offsets: badges.map((badge, i) => Math.abs(center(badge) - center(targets[i]))),
        contained: [sample, ...badges].every((node) => {
          const rect = node.getBoundingClientRect();
          return rect.left >= 0 && rect.right <= innerWidth && rect.width > 0;
        }),
        overflow: document.documentElement.scrollWidth > innerWidth,
        icons: [...items[5].querySelectorAll(".guide-icons > li")].map((entry) => {
          const svg = entry.querySelector("svg");
          const rect = svg ? svg.getBoundingClientRect() : null;
          return {
            icon: svg ? [...svg.classList].find((name) => name.startsWith("icon-weather-")) : "",
            name: entry.querySelector(".guide-icon-name").textContent.trim(),
            text: entry.querySelector(".guide-icon-text").textContent.trim(),
            contained: Boolean(rect && rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth),
          };
        }),
        items: items.map((item) => [item.querySelector(".help-page__faq-question-text").textContent.trim(),
          item.querySelector(".guide-item-text").textContent.trim()]),
      };
    });

    for (const [width, height] of [[390, 844], [320, 568], [1280, 800], [390, 600]]) {
      await page.setViewportSize({ width, height });
      await settleLayout(page, width, height);
      const view = await guideView();
      const size = `${width}x${height}`;
      check(view.hidden === "true" && view.summaryIcons === 1 && view.summary.split("\n").length === 3
        && view.summary.startsWith("Rain expected from 13:00"), `the guide sample shows the full summary at ${size}`);
      check(view.columns === 12 && view.sky === 12 && view.wind === 12 && view.firstTime === "Now",
        `the guide sample shows every hourly row at ${size} (${view.sky} sky, ${view.wind} wind)`);
      check(view.badges.join(",") === "1,2,3,4,5,6,7,8,9,10" && view.offsets.every((offset) => offset <= 2),
        `ten badges sit on their elements at ${size} (max offset ${Math.max(...view.offsets).toFixed(1)}px)`);
      check(view.contained && !view.overflow, `the guide stays inside the viewport at ${size}`);
      check(view.items.length === 10 && view.items.every(([title, text]) => title && text && !text.startsWith("about.")),
        `the guide lists ten explained elements at ${size}`);
      const icons = ["clear-day", "clear-night", "partly-day", "partly-night", "cloudy", "fog", "rain", "snow", "thunder"];
      check(view.icons.map((entry) => entry.icon).join(",") === icons.map((icon) => `icon-weather-${icon}`).join(",")
        && view.icons.every((entry) => entry.name && entry.text && !entry.text.startsWith("about.") && entry.contained),
      `the sky item explains all nine weather icons at ${size} (${view.icons.length} listed)`);
      if (size === "390x844") {
        await captureViews(page, "guide");
      }
    }

    // The badges move in the rendering step after a layout change, never in the same task, so a reader must wait a frame.
    const narrowed = await page.evaluate(() => new Promise((resolve) => {
      const sample = document.getElementById("guide-sample");
      const offset = () => {
        const center = (node) => {
          const rect = node.getBoundingClientRect();
          return (rect.top + rect.bottom) / 2;
        };
        return Math.abs(center(sample.querySelector(".guide-badge")) - center(sample.querySelector(".forecast-summary")));
      };
      sample.style.width = "230px";
      const sync = offset();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const settled = offset();
        sample.style.width = "";
        resolve({ sync, settled });
      }));
    }));
    check(narrowed.sync > 2 && narrowed.settled <= 2,
      `the guide badges follow a layout change after the next frame (${narrowed.sync.toFixed(1)}px at once, ${narrowed.settled.toFixed(1)}px after)`);

    await page.click("#btn-about-back");
    await page.click("#btn-lang");
    await page.waitForFunction(() => document.documentElement.lang === "nl");
    await page.click("#btn-about");
    check((await guideView()).summary.startsWith("Regen verwacht vanaf 13:00"), "the guide sample follows the Dutch language switch");
    check((await guideView()).icons[0]?.name === "Helder", "the weather icon names follow the Dutch language switch");
    await captureViews(page, "guide-nl");
    check(problems.length === 0, `no guide console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 17: unit settings, prefilled from the country of the current location while never set.
{
  const { browser, context, page, problems } = await launchBrowser({
    viewport: { width: 390, height: 844 },
    geolocation: { latitude: 40.7128, longitude: -74.006 },
    permissions: ["geolocation"],
  });
  try {
    await mockOpenMeteo(context);
    let countryCode = "us";
    await context.route("https://nominatim.openstreetmap.org/**", (route) => route.fulfill({
      json: { name: "Town", address: { town: "Town", state: "State", country: "Country", country_code: countryCode } },
    }));
    await page.clock.install({ time: MOCK_NOW });
    const storedUnits = () => page.evaluate(() => JSON.parse(localStorage.getItem("meteo_preferences") || "{}").units || null);
    const chart = () => page.evaluate(() => {
      const hours = [...document.querySelectorAll("#forecast-chart > li")];
      return {
        summary: document.getElementById("forecast-summary").textContent.trim(),
        temps: hours.map((h) => h.querySelector(".forecast-temp").textContent),
        amounts: hours.map((h) => h.querySelector(".forecast-amount").textContent),
        wind: hours.map((h) => h.querySelector(".forecast-wind-speed")?.textContent || ""),
        description: hours[4].querySelector(".sr-only").textContent,
      };
    });
    const saveConfig = async (choices) => {
      await page.click("#btn-config");
      const shown = await page.evaluate(() => ["temperature", "precipitation", "wind"]
        .map((kind) => document.getElementById(`config-unit-${kind}`).value).join("/"));
      for (const [selector, value] of Object.entries(choices)) {
        await page.selectOption(selector, value);
      }
      await page.click("#btn-config-save");
      await page.waitForSelector("#screen-start:not(.hidden)");
      return shown;
    };

    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "units scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    let view = await chart();
    check(view.summary.includes("(up to 2.6 mm per hour)") && view.summary.endsWith("°C.") && view.temps[0] === "10°",
      "without stored units a searched place shows metric units");
    check(await saveConfig({ "#config-theme-color": "red" }) === "c/mm/kmh", "Settings shows the metric units by default");
    check(await storedUnits() === null, "an accent-only save stores no units");

    check(await saveConfig({ "#config-unit-temperature": "f", "#config-unit-precipitation": "in", "#config-unit-wind": "mph",
      "#config-theme-color": "blue" }) === "c/mm/kmh", "Settings still shows metric before choosing units");
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem("meteo_preferences"));
      localStorage.setItem("meteo_preferences", JSON.stringify({ ...prefs, showWind: true }));
      document.dispatchEvent(new Event("settingschange"));
    });
    view = await chart();
    check(view.summary.includes("(up to 0.10 in per hour)") && view.summary.includes("Temperature between 49 and 59 °F.")
      && view.summary.endsWith("Wind up to 25 mph, gusts up to 43 mph."), `the summary uses °F, in and mph (${view.summary})`);
    check(view.temps[0] === "49°" && view.amounts[3] === "0.02" && view.amounts[10] === "<0.01" && view.wind[0] === "25",
      `the chart uses °F, in and mph (${view.temps[0]}, ${view.amounts[3]}, ${view.amounts[10]}, ${view.wind[0]})`);
    check(view.description === "14:00: 0.05 in rain, 70% chance, 53 °F, wind 12 mph from the southwest", `the hour description uses the units (${view.description})`);
    const regionOf = () => page.$eval("#forecast", (node) => ({
      name: node.getAttribute("aria-label"), description: node.getAttribute("aria-description"),
      heading: document.getElementById("forecast-place").textContent,
      summary: document.getElementById("forecast-summary").textContent.replaceAll("\n", " "),
    }));
    let announced = await regionOf();
    check(announced.name === `Weather forecast for ${announced.heading}. ${announced.summary}` && announced.name.includes("°F."),
      `the region name follows the units (${announced.name})`);
    const unitsName = announced.name;
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem("meteo_preferences"));
      localStorage.setItem("meteo_preferences", JSON.stringify({ ...prefs, showConditions: true }));
      document.dispatchEvent(new Event("settingschange"));
    });
    announced = await regionOf();
    check(announced.name === unitsName, `the region name stays the summary when conditions are shown (${announced.name})`);
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem("meteo_preferences"));
      localStorage.setItem("meteo_preferences", JSON.stringify({ ...prefs, showConditions: false }));
      document.dispatchEvent(new Event("settingschange"));
    });
    check(JSON.stringify(await storedUnits()) === JSON.stringify({ temperature: "f", precipitation: "in", wind: "mph" }),
      "localStorage remembers the chosen units");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("#forecast:not(.hidden)");
    check((await chart()).temps[0] === "49°", "a reload keeps the chosen units");
    await captureViews(page, "units-imperial");
    await page.click("#btn-about");
    check((await page.textContent("#guide-summary")).includes("°F."), "the guide sample follows the chosen units");
    const amountText = await page.textContent("#about-faq-guide-amount .guide-item-text");
    check(amountText === "Rain or snow expected in that hour (in). Shown from 0.0039 in.", `the guide texts name the chosen units (${amountText})`);
    await page.click("#btn-about-back");

    await openSearch(page);
    await page.click("#btn-current-location");
    await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("Town"));
    check((await storedUnits()).temperature === "f", "stored units are kept when a current location follows");

    for (const [code, expected] of [["us", "f/in/mph"], ["be", "c/mm/kmh"]]) {
      countryCode = code;
      await page.evaluate(() => localStorage.clear());
      await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
      await page.click("#btn-current-location");
      await page.waitForFunction(() => document.getElementById("forecast-place").textContent.includes("Town"));
      await page.waitForFunction(() => Boolean(JSON.parse(localStorage.getItem("meteo_preferences") || "{}").units));
      const units = await storedUnits();
      check(`${units.temperature}/${units.precipitation}/${units.wind}` === expected, `a current location in ${code.toUpperCase()} prefills ${expected}`);
      view = await chart();
      check(view.temps[0] === (code === "us" ? "49°" : "10°"), `the forecast for ${code.toUpperCase()} shows the prefilled units`);
      if (code === "us") {
        await captureViews(page, "units-prefilled-us");
      }
    }

    await context.clearPermissions();
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    await page.click("#btn-current-location");
    await page.waitForSelector("#start-error:not(.hidden)");
    await page.fill("#location-input", "Brussel");
    await page.click("#btn-search");
    await page.waitForSelector("#forecast:not(.hidden)");
    check(await storedUnits() === null && (await chart()).temps[0] === "10°", "a denied location stores no units and keeps metric");
    check(problems.length === 0, `no units console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 18: hovering a section of the guide sample with a mouse explains it in a tooltip.
{
  const { browser, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    check((await page.goto(`${server.url}?lang=en&view=about`, { waitUntil: "networkidle" })).status() === 200,
      "guide hover scenario receives HTTP 200");
    await page.waitForSelector("#screen-about:not(.hidden)");
    const tipView = () => page.evaluate(() => {
      const tip = document.querySelector("#guide-sample .guide-tip");
      const sample = document.getElementById("guide-sample").getBoundingClientRect();
      const rect = tip ? tip.getBoundingClientRect() : null;
      const items = [...document.querySelectorAll(".guide-faq")];
      return {
        visible: Boolean(tip && !tip.classList.contains("hidden") && rect.width > 0),
        text: tip ? [...tip.querySelectorAll(".guide-tip-title, .guide-tip-text")].map((part) => part.textContent).join(" ") : "",
        inside: Boolean(rect && rect.left >= sample.left - 0.5 && rect.right <= sample.right + 0.5),
        activeTemps: document.querySelectorAll("#guide-sample .forecast-temp.is-guide-active").length,
        active: document.querySelectorAll("#guide-sample .is-guide-active").length,
        activeItems: items.map((item, i) => (item.classList.contains("is-guide-active") ? i + 1 : 0)).filter(Boolean),
        explanations: items.map((item) => [item.querySelector(".help-page__faq-question-text").textContent.trim(),
          item.querySelector(".guide-item-text").textContent.trim()]),
      };
    });
    const sections = [
      "#guide-sample .forecast-summary", "#guide-chart > li:nth-child(6) .forecast-amount",
      "#guide-chart > li:nth-child(6) .forecast-bar-track", "#guide-chart > li:nth-child(3) .forecast-chance",
      "#guide-chart > li:nth-child(3) .forecast-time", "#guide-chart > li:nth-child(3) .forecast-sky",
      "#guide-chart > li:nth-child(3) .forecast-temp", "#guide-chart > li:nth-child(3) .forecast-wind",
      "#guide-sample .guide-place", "#guide-sample .guide-updated",
    ];
    for (const [i, selector] of sections.entries()) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      await page.hover(selector);
      const view = await tipView();
      const [title, text] = view.explanations[i];
      check(view.visible && view.text.startsWith(`${i + 1}. ${title}`) && view.text.endsWith(text) && view.inside,
        `hovering section ${i + 1} explains ${title} in a tooltip inside the sample (${view.text.slice(0, 40)})`);
      check(view.activeItems.join(",") === String(i + 1), `hovering section ${i + 1} highlights its FAQ item`);
      if (i === 6) {
        check(view.activeTemps === 12, `hovering a temperature highlights all twelve temperatures (${view.activeTemps})`);
        await captureViews(page, "guide-hover-temp");
      }
    }
    await page.hover("#guide-sample .guide-badge:nth-of-type(6)");
    check((await tipView()).text.startsWith("6. Sky"), "hovering badge 6 shows the sky explanation");
    check(await page.locator("#guide-sample .guide-tip .guide-icons svg").count() === 9, "the sky tooltip shows the nine weather icons");
    await captureViews(page, "guide-hover-sky");
    await page.hover("#screen-about .help-page__toolbar");
    const left = await tipView();
    check(!left.visible && left.active === 0 && left.activeItems.length === 0, "leaving the sample hides the tooltip and highlights");
    check(problems.length === 0, `no guide hover console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

// Scenario 18b: touch phones keep the guide without hover tooltips.
{
  const { browser, page, problems } = await launchBrowser({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await page.goto(`${server.url}?lang=en&view=about`, { waitUntil: "networkidle" });
    await page.waitForSelector("#screen-about:not(.hidden)");
    await page.hover("#guide-chart > li:nth-child(3) .forecast-temp");
    const shown = await page.evaluate(() => {
      const tip = document.querySelector("#guide-sample .guide-tip");
      return Boolean(tip && !tip.classList.contains("hidden")) || document.querySelectorAll(".is-guide-active").length > 0;
    });
    check(!shown, "a touch phone shows no hover tooltip or highlight in the guide");
    check(problems.length === 0, `no touch guide console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

/**
 * Measure how the forecast card fills the main column of the start screen.
 *
 * @param {object} page - Playwright page showing a forecast.
 * @returns {Promise<object>} Content box of the main column, card box, bar track heights, and page overflow in pixels.
 */
function measureCardFill(page) {
  return page.evaluate(() => {
    const main = document.getElementById("main");
    const mainBox = main.getBoundingClientRect();
    const style = getComputedStyle(main);
    const card = document.querySelector("#forecast .forecast-card").getBoundingClientRect();
    const forecast = document.getElementById("forecast").getBoundingClientRect();
    const tracks = [...document.querySelectorAll("#forecast-chart .forecast-bar-track")].map((track) => track.getBoundingClientRect().height);
    const root = document.documentElement;
    return {
      contentLeft: mainBox.left + parseFloat(style.paddingLeft),
      contentRight: mainBox.right - parseFloat(style.paddingRight),
      contentBottom: mainBox.bottom - parseFloat(style.paddingBottom),
      cardLeft: card.left,
      cardRight: card.right,
      forecastBottom: forecast.bottom,
      trackMin: Math.min(...tracks),
      trackMax: Math.max(...tracks),
      overflowY: root.scrollHeight - innerHeight,
      overflowX: root.scrollWidth - innerWidth,
    };
  });
}

// Scenario 19: the forecast card uses the width of the main column and the chart grows to the height left over.
{
  const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
  try {
    await mockOpenMeteo(context);
    await page.clock.install({ time: MOCK_NOW });
    check((await page.goto(`${server.url}?lang=en&location=Brussel`, { waitUntil: "networkidle" })).status() === 200,
      "card fill scenario receives HTTP 200");
    await page.waitForSelector("#forecast:not(.hidden)");
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    // Before the change the page fit the window without a scroll bar at all five sizes, so none may gain one.
    const fitting = new Set(["320x568", "390x844", "768x1024", "1280x800", "1920x1080"]);
    const failures = [];
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1280, 800], [1920, 1080]]) {
      if (page.viewportSize().width !== width || page.viewportSize().height !== height) {
        await resizeViewport(page, width, height);
      }
      await settleLayout(page, width, height);
      for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        const size = `${width}x${height}/${scheme}`;
        const fill = await measureCardFill(page);
        const minTrack = width < 480 ? 100 : 120;
        if (Math.abs(fill.cardLeft - fill.contentLeft) > 1 || Math.abs(fill.cardRight - fill.contentRight) > 1) {
          failures.push(`${size}: the card spans ${fill.cardLeft.toFixed(1)}-${fill.cardRight.toFixed(1)}px, not the column ${fill.contentLeft.toFixed(1)}-${fill.contentRight.toFixed(1)}px`);
        }
        if (fill.trackMin < minTrack - 0.5) {
          failures.push(`${size}: the bars shrank to ${fill.trackMin.toFixed(1)}px, below ${minTrack}px`);
        }
        if (fill.overflowX > 0) {
          failures.push(`${size}: the page gained a horizontal scroll bar (${fill.overflowX}px)`);
        }
        if (fitting.has(`${width}x${height}`)) {
          if (fill.overflowY > 0) {
            failures.push(`${size}: the page gained a vertical scroll bar (${fill.overflowY}px)`);
          }
          if (Math.abs(fill.contentBottom - fill.forecastBottom) > 1) {
            failures.push(`${size}: the forecast ends ${(fill.contentBottom - fill.forecastBottom).toFixed(1)}px above the bottom of the column`);
          }
          if (fill.trackMax - fill.trackMin > 0.5) {
            failures.push(`${size}: the bars differ in height (${fill.trackMin.toFixed(1)}-${fill.trackMax.toFixed(1)}px)`);
          }
        }
        // Before the change these windows left 115 to 255px unused below the card.
        if (width >= 390 && height >= 800 && fill.trackMin < minTrack + 100) {
          failures.push(`${size}: the bars stay at ${fill.trackMin.toFixed(1)}px although the window has room`);
        }
        if (process.env.SCREENSHOT_DIR) {
          mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
          await page.screenshot({ path: join(process.env.SCREENSHOT_DIR, `card-fill-${width}-${scheme}.png`), fullPage: true });
        }
        if (process.env.CARD_FILL_LOG) {
          console.log(`${size} ${JSON.stringify(fill)}`);
        }
      }
    }
    check(failures.length === 0, `the card fills the column width and the chart the free height at 5 sizes in light and dark${failures.length ? `:\n${failures.join("\n")}` : ""}`);

    // The focusable region, summary and place line stay, and the short-screen rules still hide the sky and wind rows.
    await resizeViewport(page, 1280, 700);
    await settleLayout(page, 1280, 700);
    check(await page.$eval("#forecast", (node) => node.getAttribute("role") === "region" && node.tabIndex === 0),
      "the forecast stays a focusable region while it fills the window");
    check(await page.evaluate(() => [...document.querySelectorAll("#forecast-chart .forecast-sky, #forecast-chart .forecast-wind")]
      .every((row) => getComputedStyle(row).display === "none")), "the sky and wind rows stay hidden on a short window");
    check(problems.length === 0, `no card fill console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await browser.close();
  }
}

await server.close();
process.exit(failed ? 1 : 0);

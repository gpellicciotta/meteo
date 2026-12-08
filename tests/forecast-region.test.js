// @vitest-environment happy-dom
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Read a repository file as UTF-8 text.
 *
 * @param {string} rel - Path relative to the repository root.
 * @returns {string} File contents.
 */
function read(rel) {
  return readFileSync(join(ROOT, rel), "utf-8");
}

/**
 * Load a string dictionary.
 *
 * @param {string} lang - Language code.
 * @returns {Record<string, string>} Parsed dictionary.
 */
function strings(lang) {
  return JSON.parse(read(`data/strings.${lang}.json`));
}

const METRIC = { temperature: "c", precipitation: "mm", wind: "kmh" };
const IMPERIAL = { temperature: "f", precipitation: "in", wind: "mph" };
const RAINY_HOUR = { temperature: 9.6, condition: { name: "rain", icon: "weather-rain" } };
const SETTINGS = { showWind: false, showConditions: false, units: METRIC };

let view;
let i18n;

beforeAll(async () => {
  document.body.innerHTML = read("index.html").replace(/^[\s\S]*<body[^>]*>/, "").replace(/<script[\s\S]*?<\/script>/g, "");
  i18n = await import("../vendor/design/js/i18n.js");
  view = await import("../js/forecast-view.js");
});

beforeEach(() => {
  i18n.setCatalog(strings("en"));
});

describe("the forecast region markup", () => {
  it("is a focusable region that Tab reaches", () => {
    const section = document.getElementById("forecast");
    expect(section.getAttribute("role")).toBe("region");
    expect(section.getAttribute("tabindex")).toBe("0");
  });

  it("takes its name from script, not from the place heading alone", () => {
    expect(document.getElementById("forecast").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("has name strings in both languages", () => {
    for (const lang of ["en", "nl"]) {
      const dict = strings(lang);
      expect(dict["forecast.region_name"], lang).toContain("{place}");
      expect(dict["forecast.region_name_condition"], lang).toContain("{condition}");
    }
  });
});

describe("renderRegion", () => {
  /**
   * Render the region of the forecast element for a first hour.
   *
   * @param {object} hour - First visible hour.
   * @param {object} [settings] - Display settings and units.
   * @param {string} [description] - Summary text, with its sentences on separate lines.
   * @returns {HTMLElement} The forecast section.
   */
  function render(hour, settings = SETTINGS, description = "Dry.\nTemperature between 10 and 15 °C.") {
    const section = document.getElementById("forecast");
    view.renderRegion(section, "Gent, Flanders, Belgium", hour, settings, description);
    return section;
  }

  it("names the place and the temperature", () => {
    expect(render(RAINY_HOUR).getAttribute("aria-label")).toBe("Gent, Flanders, Belgium, 10 °C");
  });

  it("adds the conditions when they are shown", () => {
    const section = render(RAINY_HOUR, { ...SETTINGS, showConditions: true });
    expect(section.getAttribute("aria-label")).toBe("Gent, Flanders, Belgium, 10 °C, rain");
  });

  it("leaves the conditions out when the hour has none", () => {
    const section = render({ temperature: 9.6, condition: null }, { ...SETTINGS, showConditions: true });
    expect(section.getAttribute("aria-label")).toBe("Gent, Flanders, Belgium, 10 °C");
  });

  it("follows the units", () => {
    expect(render(RAINY_HOUR, { ...SETTINGS, units: IMPERIAL }).getAttribute("aria-label")).toBe("Gent, Flanders, Belgium, 49 °F");
  });

  it("follows the language", () => {
    i18n.setCatalog(strings("nl"));
    const section = render(RAINY_HOUR, { ...SETTINGS, showConditions: true });
    expect(section.getAttribute("aria-label")).toBe("Gent, Flanders, Belgium, 10 °C, regen");
  });

  it("names only the place when the temperature is unknown", () => {
    expect(render({ temperature: null, condition: null }).getAttribute("aria-label")).toBe("Gent, Flanders, Belgium");
  });

  it("describes the region with the summary on one line", () => {
    expect(render(RAINY_HOUR).getAttribute("aria-description")).toBe("Dry. Temperature between 10 and 15 °C.");
  });
});

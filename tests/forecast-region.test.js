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

  it("has a name string with the place in both languages", () => {
    for (const lang of ["en", "nl"]) {
      const dict = strings(lang);
      expect(dict["forecast.region_name"], lang).toContain("{place}");
      expect(dict["forecast.region_name"], lang).not.toContain("{summary}");
      expect(dict["forecast.region_name_condition"], lang).toBeUndefined();
    }
  });
});

describe("renderRegion", () => {
  const SUMMARY = ["Rain expected from 09:00 (up to 1.1 mm per hour).", "Temperature between 25 and 32 °C."].join("\n");

  /**
   * Render the region of the forecast element.
   *
   * @param {string} [summary] - Summary text, with its sentences on separate lines.
   * @returns {HTMLElement} The forecast section.
   */
  function render(summary = SUMMARY) {
    const section = document.getElementById("forecast");
    view.renderRegion(section, "Singapore", summary);
    return section;
  }

  it("names the region with the forecast intro, the place, and the whole summary", () => {
    expect(render().getAttribute("aria-label")).toBe(
      "Weather forecast for Singapore. Rain expected from 09:00 (up to 1.1 mm per hour). Temperature between 25 and 32 °C.");
  });

  it("puts everything in the name, because Narrator does not read descriptions", () => {
    expect(render().hasAttribute("aria-description")).toBe(false);
    expect(render().hasAttribute("aria-describedby")).toBe(false);
  });

  it("follows the language", () => {
    i18n.setCatalog(strings("nl"));
    expect(render(["Droog.", "Temperatuur tussen 10 en 15 °C."].join("\n")).getAttribute("aria-label"))
      .toBe("Weerbericht voor Singapore. Droog. Temperatuur tussen 10 en 15 °C.");
  });

  it("names only the intro and the place when there is no summary", () => {
    expect(render("").getAttribute("aria-label")).toBe("Weather forecast for Singapore");
  });
});

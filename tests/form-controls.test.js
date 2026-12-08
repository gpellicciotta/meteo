// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { attachField } from "../vendor/design/js/field.js";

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

const doc = new DOMParser().parseFromString(read("index.html").replace(/<link[^>]*>|<script[\s\S]*?<\/script>/g, ""), "text/html");
const css = read("css/style.css");
const scripts = readdirSync(join(ROOT, "js")).map((f) => read(`js/${f}`)).join("\n");
const html = read("index.html");

const FIELD_IDS = [
  "location-input", "config-language", "config-theme", "config-theme-color",
  "config-unit-temperature", "config-unit-precipitation", "config-unit-wind",
];
const CHECKBOX_IDS = ["config-show-wind", "config-show-conditions"];
const REPLACED_CLASSES = ["location-input", "config-select", "config-check", "config-checkbox", "config-label", "config-hint", "config-hint-flush"];

describe("field controls", () => {
  it.each(FIELD_IDS)("%s sits in the shared field skeleton", (id) => {
    const control = doc.getElementById(id);
    expect(control, id).not.toBeNull();
    expect(control.classList.contains("field__control")).toBe(true);
    const field = control.parentElement;
    expect(field.classList.contains("field")).toBe(true);
    const label = field.querySelector(`label.field__label[for="${id}"]`);
    expect(label, `${id} label`).not.toBeNull();
    expect(label.getAttribute("data-i18n"), `${id} label key`).toMatch(/^[\w]+\.[\w]+$/);
  });

  it("keeps the search label for assistive technology only", () => {
    const label = doc.querySelector('label[for="location-input"]');
    expect(label.classList.contains("field__label--hidden")).toBe(true);
    expect(label.getAttribute("data-i18n")).toBe("forecast.search_aria");
    expect(doc.getElementById("location-input").getAttribute("data-i18n-placeholder")).toBe("forecast.search_placeholder");
  });

  it("keeps the search input type and the select values", () => {
    expect(doc.getElementById("location-input").getAttribute("type")).toBe("search");
    const values = (id) => [...doc.getElementById(id).querySelectorAll("option")].map((o) => o.value);
    expect(values("config-language")).toEqual(["nl", "en"]);
    expect(values("config-theme")).toEqual(["system", "light", "dark"]);
    expect(values("config-theme-color")).toEqual(["blue", "yellow", "red"]);
    expect(values("config-unit-temperature")).toEqual(["c", "f"]);
    expect(values("config-unit-precipitation")).toEqual(["mm", "in"]);
    expect(values("config-unit-wind")).toEqual(["kmh", "mph", "ms"]);
  });

  it("gives the wind unit field a hint part that attachField describes", () => {
    const field = doc.getElementById("config-unit-wind").closest(".field");
    const hint = field.querySelector(".field__hint");
    expect(hint.getAttribute("data-i18n")).toBe("config.hint_units");
    const controller = attachField(field);
    expect(controller.control.id).toBe("config-unit-wind");
    expect(controller.control.getAttribute("aria-describedby")).toContain(hint.id);
    controller.destroy();
  });

  it("wires the wind unit field through attachField in the settings view", () => {
    expect(read("js/config-view.js")).toMatch(/attachField\(/);
    expect(read("js/app.js")).toMatch(/initConfigView\(\);/);
  });
});

describe("checkbox controls", () => {
  it.each(CHECKBOX_IDS)("%s sits in the shared checkbox skeleton", (id) => {
    const control = doc.getElementById(id);
    expect(control, id).not.toBeNull();
    expect(control.getAttribute("type")).toBe("checkbox");
    expect(control.classList.contains("checkbox__control")).toBe(true);
    const label = control.parentElement;
    expect(label.tagName).toBe("LABEL");
    expect(label.classList.contains("checkbox")).toBe(true);
    expect(label.querySelector("[data-i18n]").getAttribute("data-i18n")).toMatch(/^config\.label_show_/);
  });

  it("describes the sky conditions checkbox by its hint", () => {
    const control = doc.getElementById("config-show-conditions");
    const hint = control.closest(".field").querySelector(".field__hint");
    expect(hint.getAttribute("data-i18n")).toBe("config.hint_hourly");
    expect(control.getAttribute("aria-describedby")).toBe(hint.id);
  });
});

describe("replaced local styles", () => {
  it.each(REPLACED_CLASSES)("class %s is nowhere in the stylesheet, markup, or scripts", (name) => {
    const whole = new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(new RegExp(`\\.${name}(?![\\w-])`));
    expect(html.match(/class="[^"]*"/g).filter((c) => whole.test(c))).toEqual([]);
    expect(scripts.replace(/getElementById\("[^"]*"\)/g, "")).not.toMatch(new RegExp(`["'\\s.]${name}["'\\s]`));
  });
});

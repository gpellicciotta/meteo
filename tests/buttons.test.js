// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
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

const html = read("index.html");
const doc = new DOMParser().parseFromString(html.replace(/<link[^>]*>|<script[\s\S]*?<\/script>/g, ""), "text/html");
const css = read("css/style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const scripts = readdirSync(join(ROOT, "js")).map((f) => read(`js/${f}`)).join("\n");

const CLOSE_IDS = ["btn-about-back", "btn-config-close"];
const ICON_IDS = ["btn-current-location", "btn-change-place", "btn-config", "btn-lang", "btn-about", "btn-install"];
const TEXT_IDS = ["btn-search", "btn-config-save"];
const SHARED_CLASSES = ["button", "icon-button", "link-button"];
const REPLACED_CLASSES = [
  "btn-primary", "modal-close", "modal-close-icon", "view-close-btn", "btn-about-close", "btn-config-close",
  "btn-current-location", "btn-current-location-icon", "btn-start-arrow", "btn-lang", "btn-install",
  "start-meta-item", "start-meta-btn", "start-meta-btn-action", "start-about-btn", "start-meta-svg",
];

/**
 * Build a pattern matching a name that is not part of a longer identifier.
 *
 * @param {string} name - Class name.
 * @returns {RegExp} Whole-name pattern.
 */
function whole(name) {
  return new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
}

describe("buttons use the shared components", () => {
  it("gives every button in the markup a shared component class", () => {
    const buttons = [...doc.querySelectorAll("button")];
    expect(buttons.length).toBe(CLOSE_IDS.length + ICON_IDS.length + TEXT_IDS.length);
    for (const button of buttons) {
      expect(SHARED_CLASSES.some((c) => button.classList.contains(c)), button.id).toBe(true);
    }
  });

  it.each([...CLOSE_IDS, ...ICON_IDS])("%s is an icon button with an accessible name and a decorative icon", (id) => {
    const button = doc.getElementById(id);
    expect(button.classList.contains("icon-button"), id).toBe(true);
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-label")).toBeTruthy();
    expect(button.getAttribute("data-i18n-aria"), `${id} name key`).toMatch(/^\w+\.\w+$/);
    const glyph = button.querySelector("[data-icon], .btn-lang-label");
    expect(glyph, `${id} glyph`).not.toBeNull();
    expect(glyph.getAttribute("aria-hidden")).toBe("true");
  });

  it.each(CLOSE_IDS)("%s shows the shared close glyph", (id) => {
    expect(doc.getElementById(id).querySelector("[data-icon]").getAttribute("data-icon")).toBe("close");
  });

  it.each(TEXT_IDS)("%s is a shared button with its translated label", (id) => {
    const button = doc.getElementById(id);
    expect(button.classList.contains("button"), id).toBe(true);
    expect(button.getAttribute("data-i18n")).toMatch(/^\w+\.\w+$/);
  });

  it("builds the place choices as shared buttons", () => {
    expect(read("js/forecast-view.js")).toMatch(/button\.className = "button button--secondary place-choice"/);
  });
});

describe("replaced local button styles", () => {
  it.each(REPLACED_CLASSES)("class %s is nowhere in the stylesheet, markup, or scripts", (name) => {
    expect(css).not.toMatch(new RegExp(`\\.${name}(?![\\w-])`));
    expect((html.match(/class="[^"]*"/g) ?? []).filter((c) => whole(name).test(c))).toEqual([]);
    expect(scripts.replace(/getElementById\("[^"]*"\)/g, "")).not.toMatch(new RegExp(`["'\\s.]${name}["'\\s]`));
  });

  it("styles no bare button element", () => {
    expect(css).not.toMatch(/[)\s,]button\s*[{,]/);
  });

  it("leaves no inline style on a button", () => {
    expect([...doc.querySelectorAll("button, button *")].filter((n) => n.hasAttribute("style"))).toEqual([]);
  });
});

describe("settings action bar", () => {
  it("puts the Save button at the end edge", () => {
    const rule = css.match(/\.config-actions\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/justify-content:\s*flex-end/);
  });
});

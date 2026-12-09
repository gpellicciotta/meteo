// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Texts show their key, so the tests see which string the app asked for.
vi.mock("../vendor/design/js/i18n.js", () => ({ t: (key) => `t:${key}` }));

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
 * Load the real page body and a fresh copy of tooltips.js.
 *
 * @returns {Promise<object>} The tooltips.js module.
 */
async function loadTooltips() {
  const html = read("index.html").replace(/<link[^>]*>|<script[\s\S]*?<\/script>/g, "");
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/, "").replace(/<\/html>[\s\S]*$/, "");
  vi.resetModules();
  return import("../js/tooltips.js");
}

/**
 * Find the tooltip element that describes a button.
 *
 * @param {string} id - Button id.
 * @returns {HTMLElement|null} The element named by aria-describedby, or null.
 */
function descriptionOf(id) {
  const ids = (document.getElementById(id).getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  return ids.length ? document.getElementById(ids[0]) : null;
}

describe("tooltip sources", () => {
  it("leave no CSS data-tooltip or title tooltip in the markup, styles or scripts", () => {
    expect(read("index.html")).not.toMatch(/data-tooltip|\stitle="/);
    expect(read("css/style.css")).not.toMatch(/data-tooltip|suppress-tooltips/);
    expect(read("js/app.js")).not.toMatch(/data-tooltip|"title"|suppress-tooltips/);
    // The shared i18n writes title and data-tooltip; language.js may only remove them again.
    expect(read("js/language.js")).not.toMatch(/setAttribute\(\s*"(?:title|data-tooltip)"|suppress-tooltips/);
  });

  it("keep no unused tooltip strings", () => {
    for (const lang of ["en", "nl"]) {
      const dict = JSON.parse(read(`data/strings.${lang}.json`));
      expect(dict, lang).not.toHaveProperty("start.btn_change_place_tooltip");
      expect(dict, lang).not.toHaveProperty("start.btn_about_tooltip");
    }
  });
});

describe("description tooltips", () => {
  let tooltips;

  beforeEach(async () => {
    tooltips = await loadTooltips();
    tooltips.initTooltips();
    tooltips.refreshTooltips();
  });

  it.each(["btn-config", "btn-install"])("describe %s with its translated tooltip text", (id) => {
    const tip = descriptionOf(id);
    expect(tip).not.toBeNull();
    expect(tip.getAttribute("role")).toBe("tooltip");
    expect(tip.textContent).toBe(`t:${document.getElementById(id).dataset.i18nTooltip}`);
    expect(document.getElementById(id).hasAttribute("title")).toBe(false);
  });

  it("describes the language button with the runtime cycle label", () => {
    expect(descriptionOf("btn-lang")).not.toBeNull();
    tooltips.setTooltipText(document.getElementById("btn-lang"), "Language: [EN] → NL");
    expect(descriptionOf("btn-lang").textContent).toBe("Language: [EN] → NL");
  });

  it("opens on focus and closes on Escape without moving focus", () => {
    const button = document.getElementById("btn-config");
    button.focus();
    expect(descriptionOf("btn-config").hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(descriptionOf("btn-config").hidden).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it("never gives a description to a button whose tooltip repeats its name", () => {
    for (const id of ["btn-change-place", "btn-about", "btn-current-location", "btn-about-back", "btn-config-close"]) {
      expect(document.getElementById(id).hasAttribute("aria-describedby"), id).toBe(false);
    }
  });

  it("closes the description of a button that a screen change hides, so Escape still reaches the screen", async () => {
    const button = document.getElementById("btn-config");
    button.getClientRects = () => [];
    button.focus();
    expect(descriptionOf("btn-config").hidden).toBe(false);
    button.parentElement.classList.add("hidden");
    await Promise.resolve();
    expect(descriptionOf("btn-config").hidden).toBe(true);
  });

  it("refreshes the descriptions when the language changes", () => {
    const tip = descriptionOf("btn-config");
    tip.textContent = "stale";
    tooltips.refreshTooltips();
    expect(tip.textContent).toBe("t:start.btn_config_tooltip");
  });

  it("moves a tooltip that sits under a scroll bar back into the visible width", async () => {
    Object.defineProperty(document.documentElement, "clientWidth", { value: 305, configurable: true });
    Object.defineProperty(document.documentElement, "clientHeight", { value: 600, configurable: true });
    const tip = descriptionOf("btn-config");
    tip.getBoundingClientRect = () => ({ left: 300, right: 360, top: 10, bottom: 30, width: 60, height: 20 });
    document.getElementById("btn-config").focus();
    await new Promise((resolve) => setTimeout(resolve));
    expect(tip.style.left).toBe("241px");
  });

  it("creates the tooltips once", () => {
    const count = document.querySelectorAll(".tooltip").length;
    tooltips.initTooltips();
    expect(document.querySelectorAll(".tooltip").length).toBe(count);
  });
});

describe("label tooltips", () => {
  it.each(["btn-change-place", "btn-about", "btn-current-location", "btn-about-back", "btn-config-close"])(
    "show the accessible name of %s on focus, as text hidden from assistive technology",
    async (id) => {
      const tooltips = await loadTooltips();
      tooltips.initTooltips();
      const button = document.getElementById(id);
      button.focus();
      const tip = document.querySelector(".tooltip--label");
      expect(tip.hidden).toBe(false);
      expect(tip.textContent).toBe(button.getAttribute("aria-label"));
      expect(tip.getAttribute("aria-hidden")).toBe("true");
    },
  );
});

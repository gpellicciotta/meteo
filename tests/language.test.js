// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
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

const catalogs = {
  en: { "demo.title": "Hello", "demo.cycle": "Cycle: {cycle}", "demo.tip": "English tip" },
  nl: { "demo.title": "Hallo", "demo.cycle": "Cyclus: {cycle}", "demo.tip": "Nederlandse tip" }
};

/**
 * Serve the demo catalogs from a fake fetch.
 *
 * @returns {void}
 */
function stubCatalogs() {
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const lang = /strings\.(\w+)\.json/.exec(String(url))?.[1];
    return lang in catalogs
      ? { ok: true, json: async () => catalogs[lang] }
      : { ok: false, status: 404, json: async () => ({}) };
  }));
}

/**
 * Load fresh copies of the language module and the shared i18n module.
 *
 * @returns {Promise<{language: object, shared: object}>} The two modules.
 */
async function load() {
  vi.resetModules();
  return {
    language: await import("../js/language.js"),
    shared: await import("../vendor/design/js/i18n.js")
  };
}

describe("language module", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "";
    document.body.innerHTML = `
      <h1 id="title" data-i18n="demo.title"></h1>
      <button id="tip" data-i18n-tooltip="demo.tip"></button>`;
    stubCatalogs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("replaces meteo's own i18n.js with the vendored module", () => {
    expect(existsSync(join(ROOT, "js/i18n.js"))).toBe(false);
    for (const file of ["app.js", "config-view.js", "forecast-view.js", "about-changelog.js", "about-help.js", "guide.js", "pwa.js", "tooltips.js"]) {
      expect(read(`js/${file}`), file).not.toMatch(/from "\.\/i18n\.js"/);
    }
  });

  it("supports English and Dutch and starts in English", async () => {
    const { language } = await load();
    expect(language.SUPPORTED_LANGS).toEqual(["en", "nl"]);
    expect(language.getLang()).toBe("en");
  });

  it("looks up a key through the shared t, interpolates, and falls back to the key", async () => {
    const { language, shared } = await load();
    await language.setLang("nl");
    expect(shared.t("demo.title")).toBe("Hallo");
    expect(shared.t("demo.cycle", { cycle: "EN → [NL]" })).toBe("Cyclus: EN → [NL]");
    expect(shared.t("demo.missing")).toBe("demo.missing");
  });

  it("switches language: loads the catalog, stores meteo_lang, sets html lang, and fills the markup", async () => {
    const { language } = await load();
    await language.setLang("nl");
    expect(fetch).toHaveBeenCalledWith("data/strings.nl.json");
    expect(language.getLang()).toBe("nl");
    expect(localStorage.getItem("meteo_lang")).toBe("nl");
    expect(document.documentElement.lang).toBe("nl");
    expect(document.getElementById("title").textContent).toBe("Hallo");
    await language.setLang("en");
    expect(document.getElementById("title").textContent).toBe("Hello");
    expect(localStorage.getItem("meteo_lang")).toBe("en");
  });

  it("falls back to English for an unsupported language", async () => {
    const { language } = await load();
    await language.setLang("fr");
    expect(language.getLang()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("fires languagechange with the language after the markup is filled", async () => {
    const { language } = await load();
    const seen = [];
    document.addEventListener("languagechange", (event) => {
      seen.push([event.detail.lang, document.getElementById("title").textContent]);
    }, { once: true });
    await language.setLang("nl");
    expect(seen).toEqual([["nl", "Hallo"]]);
  });

  it("keeps the previous language and rejects when the catalog cannot be loaded", async () => {
    const { language } = await load();
    await language.setLang("nl");
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })));
    await expect(language.setLang("en")).rejects.toThrow(/en/);
    expect(language.getLang()).toBe("nl");
  });

  it("detects the language from the lang parameter, then meteo_lang, then the browser", async () => {
    const { language } = await load();
    localStorage.setItem("meteo_lang", "nl");
    expect(language.detectLang()).toBe("nl");
    window.history.replaceState({}, "", "/?lang=EN");
    expect(language.detectLang()).toBe("en");
    window.history.replaceState({}, "", "/");
    localStorage.clear();
    vi.stubGlobal("navigator", { language: "nl-BE" });
    expect(language.detectLang()).toBe("nl");
    vi.stubGlobal("navigator", { language: "de-DE" });
    expect(language.detectLang()).toBe("en");
  });

  it("leaves the tooltip text to tooltips.js: no title or data-tooltip stays on a described button", async () => {
    const { language } = await load();
    await language.setLang("nl");
    const button = document.getElementById("tip");
    expect(button.hasAttribute("title")).toBe(false);
    expect(button.hasAttribute("data-tooltip")).toBe(false);
  });
});

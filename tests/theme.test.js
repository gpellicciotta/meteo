// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = () => readFileSync(join(ROOT, "index.html"), "utf-8");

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
 * Run a classic script the way the page does, with `document.currentScript` carrying its data attributes.
 *
 * @param {string} rel - Script path relative to the repository root.
 * @param {Record<string, string>} [attributes] - Attributes of the script element.
 * @returns {void}
 */
function runClassic(rel, attributes = {}) {
  const script = document.createElement("script");
  for (const [name, value] of Object.entries(attributes)) {
    script.setAttribute(name, value);
  }
  Object.defineProperty(document, "currentScript", { configurable: true, get: () => script });
  try {
    new Function(read(rel))();
  }
  finally {
    delete document.currentScript;
  }
}

const BOOT = ["vendor/design/js/theme-boot.js", { "data-theme-switch-app": "meteo" }];

/**
 * Run the page's pre-paint scripts in their page order.
 *
 * @returns {void}
 */
function bootPage() {
  runClassic("js/theme-migrate.js");
  runClassic(...BOOT);
  runClassic("js/boot-params.js");
}

const root = document.documentElement;
const colorScheme = () => document.querySelector('meta[name="color-scheme"]').getAttribute("content");

beforeEach(() => {
  localStorage.clear();
  root.removeAttribute("data-theme");
  root.removeAttribute("data-accent");
  document.head.innerHTML = '<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#006796">';
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("page head", () => {
  const head = () => html().slice(0, html().indexOf("</head>"));

  it("declares the color scheme and loads the shared boot script before the stylesheet", () => {
    expect(head()).toContain('<meta name="color-scheme" content="light dark">');
    const boot = head().indexOf('<script src="vendor/design/js/theme-boot.js" data-theme-switch-app="meteo"></script>');
    expect(boot).toBeGreaterThan(-1);
    expect(boot).toBeLessThan(head().indexOf('<link rel="stylesheet"'));
  });

  it("migrates before the boot script and reads the URL after it, all from files", () => {
    const at = (name) => head().indexOf(`src="${name}"`);
    expect(at("js/theme-migrate.js")).toBeGreaterThan(-1);
    expect(at("js/theme-migrate.js")).toBeLessThan(at("vendor/design/js/theme-boot.js"));
    expect(at("vendor/design/js/theme-boot.js")).toBeLessThan(at("js/boot-params.js"));
  });

  it("has no inline script and does not pass the preferences blob as the legacy theme key", () => {
    expect(head().match(/<script(?![^>]*\bsrc=)[^>]*>/g)).toBeNull();
    expect(head()).not.toContain("data-theme-switch-legacy-key");
  });

  it("replaces the theme select with the shared segmented radios", () => {
    expect(html()).not.toContain('id="config-theme"');
    const values = [...html().match(/<fieldset[^>]*id="config-theme-switch"[\s\S]*?<\/fieldset>/)[0].matchAll(/<input type="radio" name="theme" value="(\w+)"/g)].map((m) => m[1]);
    expect(values).toEqual(["system", "light", "dark"]);
  });

  it("deletes theme.js and no longer uses data-theme-setting", () => {
    expect(existsSync(join(ROOT, "js/theme.js"))).toBe(false);
    expect(read("sw.js")).not.toContain("js/theme.js");
    expect(read("sw.js")).toContain('"vendor/design/js/theme-boot.js"');
    expect(read("sw.js")).toContain('"vendor/design/js/theme-switch.js"');
    expect(read("sw.js")).toContain('"js/boot-params.js"');
    expect(html()).not.toContain("data-theme-setting");
  });
});

describe("stored theme migration", () => {
  it.each(["light", "dark", "system"])("moves the stored %s theme to meteo.theme and keeps other preferences", (theme) => {
    localStorage.setItem("meteo_preferences", JSON.stringify({ theme, themeColor: "red", showWind: true }));
    runClassic("js/theme-migrate.js");
    expect(localStorage.getItem("meteo.theme")).toBe(theme);
    expect(JSON.parse(localStorage.getItem("meteo_preferences"))).toEqual({ themeColor: "red", showWind: true });
  });

  it("does not overwrite a theme already stored under meteo.theme", () => {
    localStorage.setItem("meteo.theme", "light");
    localStorage.setItem("meteo_preferences", JSON.stringify({ theme: "dark" }));
    runClassic("js/theme-migrate.js");
    expect(localStorage.getItem("meteo.theme")).toBe("light");
    expect(JSON.parse(localStorage.getItem("meteo_preferences"))).toEqual({});
  });

  it("drops an unknown stored theme without storing it", () => {
    localStorage.setItem("meteo_preferences", JSON.stringify({ theme: "sepia", themeColor: "blue" }));
    runClassic("js/theme-migrate.js");
    expect(localStorage.getItem("meteo.theme")).toBeNull();
    expect(JSON.parse(localStorage.getItem("meteo_preferences"))).toEqual({ themeColor: "blue" });
  });

  it("leaves preferences without a theme, and unreadable ones, untouched and never throws", () => {
    localStorage.setItem("meteo_preferences", JSON.stringify({ themeColor: "red" }));
    runClassic("js/theme-migrate.js");
    expect(localStorage.getItem("meteo_preferences")).toBe('{"themeColor":"red"}');
    localStorage.setItem("meteo_preferences", "{not json");
    expect(() => runClassic("js/theme-migrate.js")).not.toThrow();
    expect(localStorage.getItem("meteo_preferences")).toBe("{not json");
    expect(localStorage.getItem("meteo.theme")).toBeNull();
  });

  it("lets the shared boot script apply a migrated dark theme before first paint", () => {
    localStorage.setItem("meteo_preferences", JSON.stringify({ theme: "dark" }));
    bootPage();
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(colorScheme()).toBe("dark");
  });
});

describe("pre-paint boot", () => {
  it("applies the stored light or dark theme and leaves system to the stylesheet", () => {
    localStorage.setItem("meteo.theme", "light");
    bootPage();
    expect(root.getAttribute("data-theme")).toBe("light");
    root.removeAttribute("data-theme");
    localStorage.setItem("meteo.theme", "system");
    bootPage();
    expect(root.hasAttribute("data-theme")).toBe(false);
  });

  it("lets ?theme= override the stored theme for the visit without storing it", () => {
    localStorage.setItem("meteo.theme", "light");
    window.history.replaceState(null, "", "/?theme=dark");
    bootPage();
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(colorScheme()).toBe("dark");
    expect(localStorage.getItem("meteo.theme")).toBe("light");
  });

  it("lets ?theme=system clear a stored dark theme", () => {
    localStorage.setItem("meteo.theme", "dark");
    window.history.replaceState(null, "", "/?theme=SYSTEM");
    bootPage();
    expect(root.hasAttribute("data-theme")).toBe(false);
    expect(colorScheme()).toBe("light dark");
  });

  it("ignores an unknown ?theme= value", () => {
    localStorage.setItem("meteo.theme", "dark");
    window.history.replaceState(null, "", "/?theme=sepia");
    bootPage();
    expect(root.getAttribute("data-theme")).toBe("dark");
  });

  it.each([
    ["theme-color=geel", "yellow"], ["themecolor=Rood", "red"], ["theme_color=blauw", "blue"], ["theme-color=yellow", "yellow"],
  ])("reads ?%s as the %s accent", (query, accent) => {
    window.history.replaceState(null, "", `/?${query}`);
    bootPage();
    expect(root.getAttribute("data-accent")).toBe(accent);
  });

  it("falls back to the stored accent, then blue, and lets the URL win", () => {
    bootPage();
    expect(root.getAttribute("data-accent")).toBe("blue");
    localStorage.setItem("meteo_preferences", JSON.stringify({ themeColor: "red" }));
    bootPage();
    expect(root.getAttribute("data-accent")).toBe("red");
    localStorage.setItem("meteo_preferences", JSON.stringify({ themeColor: "purple" }));
    bootPage();
    expect(root.getAttribute("data-accent")).toBe("blue");
    localStorage.setItem("meteo_preferences", JSON.stringify({ themeColor: "red" }));
    window.history.replaceState(null, "", "/?theme-color=yellow");
    bootPage();
    expect(root.getAttribute("data-accent")).toBe("yellow");
  });

  it("never throws when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => bootPage()).not.toThrow();
    expect(root.getAttribute("data-accent")).toBe("blue");
  });
});

describe("theme-color meta", () => {
  it("maps the resolved theme and the accent to the browser chrome color", async () => {
    const { themeColorFor } = await import("../js/theme-color.js");
    expect(themeColorFor("light", "blue")).toBe("#006796");
    expect(themeColorFor("light", "yellow")).toBe("#b88000");
    expect(themeColorFor("light", "red")).toBe("#db2157");
    expect(themeColorFor("dark", "yellow")).toBe("#132c37");
    expect(themeColorFor("light", "unknown")).toBe("#006796");
  });

  it("follows data-theme and data-accent, including later changes", async () => {
    const { initThemeColor } = await import("../js/theme-color.js");
    const meta = () => document.querySelector('meta[name="theme-color"]').getAttribute("content");
    root.setAttribute("data-theme", "dark");
    const stop = initThemeColor(document);
    expect(meta()).toBe("#132c37");
    root.setAttribute("data-theme", "light");
    root.setAttribute("data-accent", "red");
    await Promise.resolve();
    expect(meta()).toBe("#db2157");
    stop();
  });

  it("resolves System through the OS preference and follows its changes", async () => {
    const { initThemeColor } = await import("../js/theme-color.js");
    const meta = () => document.querySelector('meta[name="theme-color"]').getAttribute("content");
    let dark = true;
    let listener = null;
    vi.spyOn(window, "matchMedia").mockImplementation(() => ({
      get matches() {
        return dark;
      },
      addEventListener: (_, handler) => {
        listener = handler;
      },
      removeEventListener: () => {},
    }));
    const stop = initThemeColor(document);
    expect(meta()).toBe("#132c37");
    dark = false;
    listener();
    expect(meta()).toBe("#006796");
    stop();
  });
});

describe("settings theme switch", () => {
  const SWITCH = `<fieldset id="config-theme-switch" class="segmented"><legend>Theme</legend><div class="segmented__options">
    <label><input type="radio" name="theme" value="system"><span>System</span></label>
    <label><input type="radio" name="theme" value="light"><span>Light</span></label>
    <label><input type="radio" name="theme" value="dark"><span>Dark</span></label></div></fieldset>`;
  const checked = () => document.querySelector('input[name="theme"]:checked')?.value;

  beforeEach(() => {
    document.body.innerHTML = SWITCH;
  });

  it("shows the stored theme and stores a change under meteo.theme", async () => {
    const { initTheme } = await import("../js/theme-setup.js");
    localStorage.setItem("meteo.theme", "light");
    const controller = initTheme(document);
    expect(checked()).toBe("light");
    expect(root.getAttribute("data-theme")).toBe("light");
    document.querySelector('input[value="dark"]').click();
    expect(localStorage.getItem("meteo.theme")).toBe("dark");
    expect(root.getAttribute("data-theme")).toBe("dark");
    document.querySelector('input[value="system"]').click();
    expect(localStorage.getItem("meteo.theme")).toBe("system");
    expect(root.hasAttribute("data-theme")).toBe(false);
    controller.destroy();
  });

  it("starts on System when nothing is stored", async () => {
    const { initTheme } = await import("../js/theme-setup.js");
    const controller = initTheme(document);
    expect(checked()).toBe("system");
    controller.destroy();
  });

  it("keeps a ?theme= override for the visit without storing it", async () => {
    const { initTheme } = await import("../js/theme-setup.js");
    localStorage.setItem("meteo.theme", "light");
    window.history.replaceState(null, "", "/?theme=dark");
    const controller = initTheme(document);
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(checked()).toBe("dark");
    expect(localStorage.getItem("meteo.theme")).toBe("light");
    controller.destroy();
  });

  it("applies an accent as data-accent, lowercased, defaulting to blue", async () => {
    const { applyAccent } = await import("../js/theme-setup.js");
    applyAccent("Yellow");
    expect(root.getAttribute("data-accent")).toBe("yellow");
    applyAccent(null);
    expect(root.getAttribute("data-accent")).toBe("blue");
    expect(root.hasAttribute("data-theme-color")).toBe(false);
  });
});

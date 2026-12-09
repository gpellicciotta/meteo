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

/**
 * Read a changelog from disk, opened with a development version when it has none.
 *
 * The page shows the newest release as in development only while the top heading is a `-pre` version,
 * which is absent between a release and the next opened version. The tests must not depend on that moment.
 *
 * @param {string} rel - Changelog path relative to the repository root.
 * @returns {string} Changelog text whose top heading is a `-pre` version.
 */
function changelog(rel) {
  const text = read(rel);
  const top = /^## (\S+)/m.exec(text)[1];
  return top.endsWith("-pre") ? text : text.replace(/^## /m, "## v99.0.0-pre\n- FrontEnd: An entry of the development version.\n\n## ");
}

/**
 * Serve the catalogs and changelogs from disk through a fake fetch.
 *
 * @returns {void}
 */
function stubFetch() {
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const rel = String(url).replace(/^\.?\//, "");
    if (/^(data\/strings\.\w+\.json|CHANGELOG(\.\w+)?\.md)$/.test(rel) && existsSync(join(ROOT, rel))) {
      const text = rel.startsWith("CHANGELOG") ? changelog(rel) : read(rel);
      return { ok: true, status: 200, text: async () => text, json: async () => JSON.parse(text) };
    }
    return { ok: false, status: 404, text: async () => "", json: async () => ({}) };
  }));
}

/**
 * Load fresh copies of the changelog, About help page, and language modules on a page with the About mount point.
 *
 * Like the app, the page is built again after each language change, before the changelog loads.
 *
 * @returns {Promise<{about: object, help: object, language: object, setLang: (lang: string) => Promise<void>}>} The modules and a language switch.
 */
async function load() {
  vi.resetModules();
  document.body.innerHTML = '<div id="about-help"></div>';
  const language = await import("../js/language.js");
  const help = await import("../js/about-help.js");
  return {
    about: await import("../js/about-changelog.js"),
    help,
    language,
    setLang: async (lang) => {
      await language.setLang(lang);
      help.mountAbout();
    }
  };
}

/**
 * Read the English catalog.
 *
 * @returns {Record<string, string>} The catalog.
 */
function catalogEn() {
  return JSON.parse(read("data/strings.en.json"));
}

/**
 * Find the release notes slot of the About help page.
 *
 * @returns {HTMLElement} The slot that holds the shared release notes.
 */
function body() {
  return document.querySelector("[data-help-page-release-notes]");
}

const SAMPLE = [
  "# Versioned Changes",
  "",
  "> A note that the About view skips.",
  "",
  "---",
  "",
  "## v2.0.0-pre",
  "- FrontEnd: Added the `forecast` card, see [docs](https://example.com/docs).",
  "- DevEx: Faster checks.",
  "",
  "## v1.9.0 [released: 2026-11-15]",
  "- Tooling: Plain **bold** text.",
  "",
  "## v1.8.0 [2026-11-02]",
  "- A bullet without an area.",
  "",
  "## v1.7.0 [broken]",
  "- FrontEnd: Broken release."
].join("\n");

describe("parseChangelog", () => {
  it("turns each version heading into a release and skips the title, quote, and rules", async () => {
    const { about } = await load();
    const releases = about.parseChangelog(SAMPLE);
    expect(releases.map((r) => r.version)).toEqual(["2.0.0-pre", "1.9.0", "1.8.0", "1.7.0"]);
    expect(releases[0].isPreRelease).toBe(true);
    expect(releases[1].isPreRelease).toBe(false);
  });

  it("keeps the bracketed status text as the release tag", async () => {
    const { about } = await load();
    expect(about.parseChangelog(SAMPLE).map((r) => r.tag)).toEqual(["", "released: 2026-11-15", "2026-11-02", "broken"]);
  });

  it("splits the area from the text and uses the lowercase area as the category", async () => {
    const { about } = await load();
    const [first] = about.parseChangelog(SAMPLE);
    expect(first.entries).toEqual([
      { area: "FrontEnd", category: "frontend", text: "Added the `forecast` card, see [docs](https://example.com/docs)." },
      { area: "DevEx", category: "devex", text: "Faster checks." }
    ]);
  });

  it("files a bullet without an area under the other category", async () => {
    const { about } = await load();
    expect(about.parseChangelog(SAMPLE)[2].entries).toEqual([{ area: "", category: "other", text: "A bullet without an area." }]);
  });
});

describe("loadChangelog", () => {
  beforeEach(() => {
    localStorage.clear();
    stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the English changelog through the shared release-notes component", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    const headings = [...changelog("CHANGELOG.md").matchAll(/^## /gm)].length;
    expect(body().classList.contains("release-notes")).toBe(true);
    expect(body().querySelectorAll("[data-release-notes-release]")).toHaveLength(headings);
    expect(body().querySelector("[data-release-notes-filters]")).toBeNull();
    expect(body().querySelector("[data-release-notes-more]")).toBeNull();
    expect(body().querySelector("[data-release-notes-category='frontend']").textContent).toBe("FrontEnd");
    expect(body().querySelector("[data-release-notes-category='devex']").textContent).toBe("DevEx");
    expect(body().querySelector(".changelog-version-title, .changelog-badge")).toBeNull();
  });

  it("opens only the newest release and shows status chips with dates", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    const toggles = [...document.querySelectorAll("[data-release-notes-release] > button[aria-controls]")];
    expect(toggles[0].getAttribute("aria-expanded")).toBe("true");
    expect(toggles.slice(1).every((toggle) => toggle.getAttribute("aria-expanded") === "false")).toBe(true);
    expect(toggles[0].querySelector("[data-release-notes-status]").textContent).toBe("In development");
    expect(document.querySelector("[data-release-notes-status='released']").textContent).toBe("Released");
    expect(toggles[1].textContent).toContain("2026-");
  });

  it("shows the version of the newest release in the version tag", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    expect(document.getElementById("about-version-tag").textContent).toBe(changelog("CHANGELOG.md").match(/^##\s+(\S+)/m)[1]);
  });

  it("renders the Dutch changelog with Dutch labels", async () => {
    const { about, setLang } = await load();
    await setLang("nl");
    await about.loadChangelog();
    expect(fetch).toHaveBeenCalledWith("CHANGELOG.nl.md");
    expect(body().querySelectorAll("[data-release-notes-release]")).toHaveLength([...changelog("CHANGELOG.nl.md").matchAll(/^## /gm)].length);
    expect(body().querySelector("[data-release-notes-status='released']").textContent).toBe("Uitgebracht");
    expect(body().querySelector("[data-release-notes-status='in-development']").textContent).toBe("In ontwikkeling");
    expect(body().textContent).toContain("gestart");
  });

  it("re-renders in the new language and does not stack release lists", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    await setLang("nl");
    expect(body().querySelector("[data-release-notes-release]")).toBeNull();
    await about.loadChangelog();
    expect(document.querySelectorAll(".release-notes")).toHaveLength(1);
    expect(document.querySelectorAll("[data-release-notes-filters], [data-release-notes-more]")).toHaveLength(0);
    expect(body().querySelector("[data-release-notes-status='released']").textContent).toBe("Uitgebracht");
  });

  it("keeps the loaded releases when the page is built again in the same language", async () => {
    const { about, help, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    const count = body().querySelectorAll("[data-release-notes-release]").length;
    help.mountAbout();
    expect(document.getElementById("about-version-tag").textContent).toBe(changelog("CHANGELOG.md").match(/^##\s+(\S+)/m)[1]);
    expect(body().querySelectorAll("[data-release-notes-release]")).toHaveLength(count);
  });

  it("shows a loading message until the changelog arrives", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    const pending = about.loadChangelog();
    const status = document.getElementById("about-changelog-status");
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe(catalogEn()["changelog.loading"]);
    await pending;
    expect(status.hidden).toBe(true);
  });

  it("finds the releases of the newest changelog by text in the shared search", async () => {
    const { about, help, setLang } = await load();
    await setLang("en");
    await about.loadChangelog();
    help.getAboutHelp().setQuery("zzz-no-such-text");
    expect(document.querySelector("[data-help-page-no-results]").hidden).toBe(false);
    help.getAboutHelp().setQuery("");
    expect(document.querySelector("[data-help-page-section][data-help-page-topics~='releases']").hidden).toBe(false);
  });

  it("shows the error and a direct link when the changelog cannot load", async () => {
    const { about, setLang } = await load();
    await setLang("en");
    const served = fetch;
    vi.stubGlobal("fetch", vi.fn(async (url) => (/CHANGELOG/.test(String(url)) ? { ok: false, status: 404, text: async () => "" } : served(url))));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await about.loadChangelog();
    expect(body().querySelector("[data-release-notes-release]")).toBeNull();
    const status = document.getElementById("about-changelog-status");
    expect(status.hidden).toBe(false);
    expect(status.textContent).toContain(catalogEn()["changelog.error"]);
    expect(status.querySelector("a[href='CHANGELOG.md']")).not.toBeNull();
    expect(document.getElementById("about-version-tag").textContent).toBe(catalogEn()["version.unknown"]);
  });
});

describe("retired changelog renderer", () => {
  it("removes js/changelog.js and the .changelog-* styles", () => {
    expect(existsSync(join(ROOT, "js/changelog.js"))).toBe(false);
    expect(read("css/style.css")).not.toMatch(/\.changelog-/);
    expect(read("index.html")).not.toMatch(/changelog-loading/);
  });
});

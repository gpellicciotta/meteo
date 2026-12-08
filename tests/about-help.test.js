// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const GUIDE_KEYS = ["summary", "amount", "bar", "chance", "hour", "sky", "temp", "wind", "place", "updated"];
const ICON_KEYS = ["location", "search", "config", "lang", "about", "install"];
const SKY_KEYS = ["clear_day", "clear_night", "partly_day", "partly_night", "cloudy", "fog", "rain", "snow", "thunder"];
const SOURCE_KEYS = ["forecast", "geocoding", "reverse"];
const SUPPORT_KEYS = ["github", "kofi", "stripe", "paypal"];
const TOPICS = ["all", "guide", "icons", "sources", "support", "releases"];
// The top bar and the footer show these; every other about.* text belongs to the help page.
const OUTSIDE_PAGE = ["about.title", "about.screen_aria", "about.btn_close_aria", "about.copyright"];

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
 * Read a string catalog from disk.
 *
 * @param {string} lang - Language code.
 * @returns {Record<string, string>} The catalog.
 */
function catalog(lang) {
  return JSON.parse(read(`data/strings.${lang}.json`));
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
      const text = read(rel);
      return { ok: true, status: 200, text: async () => text, json: async () => JSON.parse(text) };
    }
    return { ok: false, status: 404, text: async () => "", json: async () => ({}) };
  }));
}

/**
 * Mount the About help page in a fresh page, in one language.
 *
 * @param {string} lang - Language code.
 * @returns {Promise<{about: object, language: object, root: HTMLElement}>} The module, language module and mount point.
 */
async function mount(lang) {
  stubFetch();
  localStorage.clear();
  vi.resetModules();
  document.body.innerHTML = '<div id="about-help"></div>';
  const language = await import("../js/language.js");
  const about = await import("../js/about-help.js");
  await language.setLang(lang);
  about.mountAbout();
  return { about, language, root: document.getElementById("about-help") };
}

/**
 * Collapse whitespace so texts compare regardless of line breaks.
 *
 * @param {string} text - Raw text.
 * @returns {string} Trimmed text with single spaces.
 */
function flat(text) {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Find the section card of a topic.
 *
 * @param {HTMLElement} root - Help page mount point.
 * @param {string} topic - Topic key.
 * @returns {HTMLElement} The section.
 */
function section(root, topic) {
  return root.querySelector(`[data-help-page-section][data-help-page-topics~="${topic}"]`);
}

/**
 * List the questions of the FAQ items of a section.
 *
 * @param {HTMLElement} sectionEl - Section card.
 * @returns {string[]} Question texts in order.
 */
function questions(sectionEl) {
  return [...sectionEl.querySelectorAll("[data-help-page-faq-item] .help-page__faq-question-text")].map((q) => flat(q.textContent));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

describe.each(["en", "nl"])("About help page (%s)", (lang) => {
  const strings = catalog(lang);

  it("is the shared help page, with search, one chip per topic, and no leftover markup", async () => {
    const { root } = await mount(lang);
    expect(root.querySelector(".help-page[data-help-page]")).not.toBeNull();
    expect(root.querySelector("input[data-help-page-search]").placeholder).toBe(strings["help.search_placeholder"]);
    expect(root.querySelector("label.field__label").textContent).toBe(strings["help.search"]);
    const chips = [...root.querySelectorAll("[data-help-page-topic]")];
    expect(chips.map((chip) => chip.dataset.helpPageTopic)).toEqual(TOPICS);
    expect(chips.map((chip) => chip.textContent)).toEqual([
      strings["about.topic_all"], strings["about.guide_heading"], strings["about.icons_heading"],
      strings["about.sources_heading"], strings["about.support_heading"], strings["about.topic_releases"]
    ]);
    expect(root.textContent).not.toMatch(/\b(about|help|changelog)\.[a-z_]+/);
  });

  it("shows every about.* text of the catalog, with its placeholders filled", async () => {
    const { root } = await mount(lang);
    const text = flat(root.textContent);
    const keys = Object.keys(strings).filter((key) => key.startsWith("about.") && !OUTSIDE_PAGE.includes(key));
    expect(keys.length).toBeGreaterThan(70);
    const missing = keys.filter((key) => !strings[key].split(/\{\w+\}/).every((part) => text.includes(flat(part))));
    expect(missing).toEqual([]);
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it("lists the ten elements of the forecast sample as FAQ items, numbered like the sample's badges", async () => {
    const { root } = await mount(lang);
    const guide = section(root, "guide");
    expect(questions(guide)).toEqual(GUIDE_KEYS.map((key) => strings[`about.guide_${key}_title`]));
    const answers = [...guide.querySelectorAll("[data-help-page-faq-item] .collapsible__panel")];
    expect(answers).toHaveLength(10);
    answers.forEach((answer, i) => {
      expect(flat(answer.querySelector(".guide-item-text").textContent), GUIDE_KEYS[i]).not.toBe("");
    });
    const numbers = [...guide.querySelectorAll("[data-help-page-faq-item] .guide-badge")].map((badge) => badge.dataset.number);
    expect(numbers).toEqual(GUIDE_KEYS.map((_, i) => String(i + 1)));
    const sample = guide.querySelector("#guide-sample");
    expect(sample.getAttribute("aria-hidden")).toBe("true");
    expect(sample.querySelectorAll(".guide-badge")).toHaveLength(10);
    expect(sample.querySelectorAll("#guide-chart > li").length).toBeGreaterThan(8);
    expect(flat(sample.querySelector("#guide-place").textContent)).toBe(strings["about.guide_place"]);
  });

  it("explains the nine sky icons inside the sky answer", async () => {
    const { root } = await mount(lang);
    const icons = [...section(root, "guide").querySelectorAll(".guide-icons > li")];
    expect(icons.map((icon) => flat(icon.querySelector(".guide-icon-name").textContent)))
      .toEqual(SKY_KEYS.map((key) => strings[`about.guide_icon_${key}_title`]));
    expect(icons.map((icon) => flat(icon.querySelector(".guide-icon-text").textContent)))
      .toEqual(SKY_KEYS.map((key) => strings[`about.guide_icon_${key}_desc`]));
    expect(icons.every((icon) => icon.querySelector("svg"))).toBe(true);
  });

  it("lists the interface icons as FAQ items, each with its glyph", async () => {
    const { root } = await mount(lang);
    const icons = section(root, "icons");
    expect(questions(icons)).toEqual(ICON_KEYS.map((key) => strings[`about.icon_${key}_title`]));
    const answers = [...icons.querySelectorAll("[data-help-page-faq-item] .collapsible__panel")].map((panel) => flat(panel.textContent));
    expect(answers).toEqual(ICON_KEYS.map((key) => strings[`about.icon_${key}_desc`]));
    expect(icons.querySelectorAll(".about-glyph")).toHaveLength(6);
    expect(icons.querySelectorAll(".about-glyph svg")).toHaveLength(5);
  });

  it("links the data sources and support options as cards that open in a new tab", async () => {
    const { root } = await mount(lang);
    const sources = [...section(root, "sources").querySelectorAll("a.help-page__link")];
    expect(sources.map((link) => link.getAttribute("href"))).toEqual([
      "https://open-meteo.com/en/docs",
      "https://open-meteo.com/en/docs/geocoding-api",
      "https://nominatim.org/release-docs/latest/api/Reverse/"
    ]);
    expect(sources.map((link) => flat(link.querySelector(".card__title").textContent)))
      .toEqual(SOURCE_KEYS.map((key) => strings[`about.source_${key}_title`]));
    expect(sources.map((link) => flat(link.querySelector(".card__text").textContent)))
      .toEqual(SOURCE_KEYS.map((key) => strings[`about.source_${key}_description`]));
    const support = [...section(root, "support").querySelectorAll("a.help-page__link")];
    expect(support.map((link) => flat(link.querySelector(".card__title").textContent)))
      .toEqual(SUPPORT_KEYS.map((key) => strings[`about.support_${key}`]));
    expect(support.map((link) => new URL(link.href).hostname)).toEqual(["github.com", "ko-fi.com", "donate.stripe.com", "paypal.me"]);
    for (const link of [...sources, ...support]) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  it("keeps the app version and the release notes slot in the release notes section", async () => {
    const { root } = await mount(lang);
    const releases = section(root, "releases");
    expect(releases.querySelector("#about-version-tag")).not.toBeNull();
    expect(flat(releases.querySelector(".card__title").textContent)).toBe(strings["about.changelog_heading"]);
    expect(releases.querySelector("[data-help-page-release-notes]")).not.toBeNull();
  });

  it("filters the sections by topic chip and finds FAQ items by their text", async () => {
    const { root, about } = await mount(lang);
    const help = about.getAboutHelp();
    root.querySelector('[data-help-page-topic="icons"]').click();
    expect(help.getTopic()).toBe("icons");
    const visible = [...root.querySelectorAll("[data-help-page-section]")].filter((s) => !s.hidden).map((s) => s.dataset.helpPageTopics);
    expect(visible).toEqual(["icons"]);
    help.reset();
    const thunder = strings["about.guide_icon_thunder_title"];
    help.setQuery(thunder);
    const open = [...root.querySelectorAll("[data-help-page-faq-item]")].filter((item) => !item.hidden);
    expect(open).toHaveLength(1);
    expect(flat(open[0].textContent)).toContain(strings["about.guide_sky_title"]);
    expect(open[0].querySelector("button").getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps one working Expand All button for the FAQ items of every section", async () => {
    const { root } = await mount(lang);
    const toggles = root.querySelectorAll("[data-help-page-faq-toggle]");
    expect(toggles).toHaveLength(1);
    toggles[0].click();
    const items = [...root.querySelectorAll("[data-help-page-faq-item] > button")];
    expect(items).toHaveLength(GUIDE_KEYS.length + ICON_KEYS.length);
    expect(items.every((button) => button.getAttribute("aria-expanded") === "true")).toBe(true);
  });
});

describe("About help page rebuild", () => {
  it("keeps the chosen topic and search text when the language changes", async () => {
    const { about, language, root } = await mount("en");
    about.getAboutHelp().setTopic("icons");
    about.getAboutHelp().setQuery("search");
    await language.setLang("nl");
    about.mountAbout();
    const help = about.getAboutHelp();
    expect(help.getTopic()).toBe("icons");
    expect(help.getQuery()).toBe("search");
    expect(root.querySelectorAll(".help-page")).toHaveLength(1);
    expect(root.querySelector("input[data-help-page-search]").placeholder).toBe(catalog("nl")["help.search_placeholder"]);
  });

  it("opens at a topic named in the address, as ?topic= links do", async () => {
    window.history.replaceState({}, "", "/?topic=sources&q=open-meteo");
    const { about } = await mount("en");
    expect(about.getAboutHelp().getTopic()).toBe("sources");
    expect(about.getAboutHelp().getQuery()).toBe("open-meteo");
  });

  it("does nothing without a mount point", async () => {
    stubFetch();
    vi.resetModules();
    document.body.innerHTML = "";
    const about = await import("../js/about-help.js");
    expect(about.mountAbout()).toBeNull();
    expect(about.getAboutHelp()).toBeNull();
  });
});

describe("About view markup and styles", () => {
  const html = read("index.html");
  const css = read("css/style.css").replace(/\/\*[\s\S]*?\*\//g, "");

  it("holds one mount point for the help page instead of the hand-written cards", () => {
    expect(html).toMatch(/<section id="screen-about"[\s\S]*?<div id="about-help"[^>]*><\/div>[\s\S]*?<\/section>/);
    for (const removed of ["about-guide-card", "about-icons-card", "about-sources-card", "about-support-card", "about-version-card",
      "about-icon-item", "about-source-item", "about-changelog-body", "guide-list", "guide-item", "data-guide-text"]) {
      expect(html, removed).not.toContain(removed);
    }
    expect(html).not.toContain("about.guide_");
  });

  it("drops the about and guide rules that the shared component covers", () => {
    for (const removed of [".about-content", ".about-guide-card", ".about-icons-list", ".about-icon-item", ".about-icon-badge", ".about-icon-info",
      ".about-icon-name", ".about-icon-detail", ".about-icons-desc", ".about-section-heading", ".about-support", ".about-source",
      ".about-version", ".about-changelog-body", ".guide-list", ".guide-item "]) {
      expect(css, removed).not.toContain(removed);
    }
  });

  it("keeps only the sample, its badges, its hover tip, and the sky icon list as app styles", () => {
    for (const kept of [".guide-sample", ".guide-badge", ".guide-tip", ".guide-icons", ".about-glyph"]) {
      expect(css, kept).toContain(kept);
    }
  });

  it("loads the shared help page module from the app, and the old guide markup code is gone", () => {
    expect(read("js/about-help.js")).toMatch(/from "\.\.\/vendor\/design\/js\/help-page\.js"/);
    expect(read("js/dom.js")).not.toMatch(/guide|aboutChangelogBody|aboutVersionTag/);
  });
});

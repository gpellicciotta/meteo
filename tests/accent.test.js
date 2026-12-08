// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applyAccent } from "../js/theme-setup.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ACCENTS = ["blue", "yellow", "red"];
const GUIDE = "docs/specs/visual-style-guide.md";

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
 * Parse the plain rules of a stylesheet into selector and declarations.
 *
 * @param {string} css - Stylesheet text without nested blocks.
 * @returns {{selector: string, tokens: Record<string, string>}[]} Rules in source order.
 */
function rules(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim().replace(/\s+/g, " "),
    tokens: Object.fromEntries([...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim().toLowerCase()])),
  }));
}

/**
 * List the body rows of the Markdown table in one section of a document.
 *
 * @param {string} text - Markdown document.
 * @param {string} heading - Exact level-2 heading text of the section.
 * @returns {string[][]} Trimmed cells of each row, without the header and separator rows.
 */
function tableRows(text, heading) {
  // Checkouts with core.autocrlf have CRLF line ends.
  const section = text.replace(/\r\n/g, "\n").split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? "";
  const rows = section.split("\n").filter((line) => line.startsWith("|")).map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim()));
  return rows.filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell))).slice(1);
}

// Each meteo token rule, by the case label the style guide uses.
const LABELS = {
  ":root": "Default",
  ":root, :root[data-accent=\"blue\"]": "Light blue",
  ":root[data-accent=\"yellow\"]": "Light yellow",
  ":root[data-accent=\"red\"]": "Light red",
  ":root[data-theme=\"dark\"]": "Dark",
  ":root[data-theme=\"dark\"][data-accent=\"blue\"], :root[data-theme=\"dark\"]:not([data-accent=\"yellow\"]):not([data-accent=\"red\"])": "Dark blue",
  ":root[data-theme=\"dark\"][data-accent=\"yellow\"]": "Dark yellow",
  ":root[data-theme=\"dark\"][data-accent=\"red\"]": "Dark red",
};
const contract = new Set(JSON.parse(read("vendor/design/contract.json")).tokens.map((token) => token.name));
// The System dark copy sits in one media query at the end; the rules before it are the cases the guide lists.
const [plainCss, systemCss = ""] = read("css/tokens.css").split("@media (prefers-color-scheme: dark) {");
const appRules = rules(plainCss).filter((rule) => Object.keys(rule.tokens).length);
// Every contract token that meteo sets, in the plain rules or in the System copy.
const overrides = [...rules(plainCss), ...rules(systemCss)].map((rule) => ({
  ...rule,
  tokens: Object.fromEntries(Object.entries(rule.tokens).filter(([name]) => contract.has(name))),
})).filter((rule) => Object.keys(rule.tokens).length);
const primitives = rules(read("vendor/design/looks/bright/primitives.css"))[0].tokens;
const look = rules(read("vendor/design/looks/bright/look.css").split("@supports")[0]);

/**
 * Split a case label into its theme and accent.
 *
 * @param {string} label - Case label such as "Dark yellow" or "Default".
 * @returns {{dark: boolean, accent: string}} Theme and accent of the case.
 */
function caseOf(label) {
  const [theme, accent] = label.toLowerCase().split(" ");
  return { dark: theme === "dark", accent: accent ?? "blue" };
}

/**
 * Resolve a bright token for one case from the look's rules and primitives.
 *
 * @param {string} label - Case label.
 * @param {string} name - Token name.
 * @returns {string|undefined} Resolved value, or undefined when the look does not set it.
 */
function bright(label, name) {
  const { dark, accent } = caseOf(label);
  const accentRule = label === "Default" || label === "Dark" ? undefined : look.find((rule) => rule.selector === `[data-accent="${accent}"]`);
  const raw = accentRule?.tokens[name] ?? look.find((rule) => rule.selector === ":root").tokens[name];
  if (raw === undefined) {
    return undefined;
  }
  const picked = raw.startsWith("light-dark(") ? raw.slice(11, -1).split(",")[dark ? 1 : 0].trim() : raw;
  const ref = picked.match(/^var\((--[\w-]+)\)$/);
  return ref ? (primitives[ref[1]] ?? bright(label, ref[1])) : picked;
}

/**
 * Resolve the value a token takes for one case: meteo's own rule, else the look's value.
 *
 * @param {string} label - Case label such as "Light yellow".
 * @param {string} name - Token name.
 * @returns {string|undefined} Effective value.
 */
function effective(label, name) {
  const { dark } = caseOf(label);
  const applies = ["Default", ...(dark ? ["Dark"] : []), label];
  const values = appRules.filter((rule) => applies.includes(LABELS[rule.selector])).map((rule) => rule.tokens[name]).filter(Boolean);
  return values.at(-1) ?? bright(label, name);
}

/**
 * Compute the WCAG 2.2 contrast ratio of two hex colors.
 *
 * @param {string} a - First color, such as "#ffffff".
 * @param {string} b - Second color.
 * @returns {number} Contrast ratio from 1 to 21.
 */
function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

beforeEach(() => {
  document.documentElement.removeAttribute("data-accent");
  document.documentElement.removeAttribute("data-theme-color");
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("accent attribute", () => {
  it.each(ACCENTS)("applyAccent sets data-accent to %s and no data-theme-color", (accent) => {
    applyAccent(accent);
    expect(document.documentElement.getAttribute("data-accent")).toBe(accent);
    expect(document.documentElement.hasAttribute("data-theme-color")).toBe(false);
  });

  it("applyAccent lowercases the accent and defaults to blue", () => {
    applyAccent("Yellow");
    expect(document.documentElement.getAttribute("data-accent")).toBe("yellow");
    applyAccent(null);
    expect(document.documentElement.getAttribute("data-accent")).toBe("blue");
  });

  it("sets data-accent in the startup script from the URL and from the stored preference", () => {
    const script = read("js/boot-params.js");
    window.history.replaceState(null, "", "/?theme-color=geel");
    new Function(script)();
    expect(document.documentElement.getAttribute("data-accent")).toBe("yellow");
    window.history.replaceState(null, "", "/");
    localStorage.setItem("meteo_preferences", JSON.stringify({ themeColor: "red" }));
    new Function(script)();
    expect(document.documentElement.getAttribute("data-accent")).toBe("red");
    expect(document.documentElement.hasAttribute("data-theme-color")).toBe(false);
  });

  it("leaves no use of the renamed data-theme-color attribute", () => {
    const files = ["index.html", "sw.js", "README.md", ...readdirSync(join(ROOT, "js")).map((f) => `js/${f}`), ...readdirSync(join(ROOT, "css")).map((f) => `css/${f}`)];
    expect(files.filter((file) => read(file).includes("data-theme-color"))).toEqual([]);
  });

  it("sets the app's accent tokens with :root selectors, which outrank the look's rules whatever the load order", () => {
    expect(appRules.map((rule) => rule.selector).filter((selector) => !(selector in LABELS))).toEqual([]);
    expect(appRules.filter((rule) => /data-accent/.test(rule.selector) && !rule.selector.split(", ").every((s) => s.startsWith(":root"))))
      .toEqual([]);
  });
});

describe("System theme", () => {
  /**
   * Parse every plain rule of a stylesheet into selector and all declarations, keeping the values as written.
   *
   * @param {string} css - Stylesheet text without nested blocks.
   * @returns {{selector: string, declarations: string}[]} Rules in source order.
   */
  function allRules(css) {
    return [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      selector: m[1].trim().replace(/\s+/g, " "),
      declarations: m[2].trim().replace(/\s+/g, " "),
    }));
  }

  it("repeats every dark rule under the OS preference, selecting the root without data-theme", () => {
    const dark = allRules(plainCss).filter((rule) => rule.selector.includes('[data-theme="dark"]'));
    const system = allRules(systemCss.slice(0, systemCss.lastIndexOf("}")));
    expect(dark.length).toBeGreaterThan(0);
    expect(system).toEqual(dark.map((rule) => ({ ...rule, selector: rule.selector.replaceAll(':root[data-theme="dark"]', ":root:not([data-theme])") })));
  });

  it("ends the stylesheet with the System copy so it follows the light accent rules", () => {
    expect(read("css/tokens.css").trimEnd().endsWith("}")).toBe(true);
    expect(read("css/tokens.css").lastIndexOf("@media (prefers-color-scheme: dark) {")).toBeGreaterThan(read("css/tokens.css").lastIndexOf(':root[data-theme="dark"][data-accent="red"]'));
  });
});

const CASES = ["Light blue", "Light yellow", "Light red", "Dark blue", "Dark yellow", "Dark red"];
const GROUNDS = ["--color-bg", "--color-surface", "--color-surface-sunken"];
const FILLS = ["--color-primary", "--color-primary-hover", "--color-primary-active"];

/**
 * Find the lowest contrast of a foreground token over several background tokens, for one case.
 *
 * @param {string} label - Case label.
 * @param {string} fg - Foreground token name.
 * @param {string[]} backgrounds - Background token names.
 * @returns {{bg: string, ratio: number}} Worst background and its ratio, truncated to two decimals.
 */
function worst(label, fg, backgrounds) {
  const ratios = backgrounds.map((bg) => ({ bg, ratio: Math.floor(contrast(effective(label, fg), effective(label, bg)) * 100) / 100 }));
  return ratios.reduce((low, next) => (next.ratio < low.ratio ? next : low));
}

describe("palette", () => {
  it("overrides no contract token, in the plain rules or in the System copy", () => {
    expect(overrides).toEqual([]);
  });

  it("keeps only tokens the contract lacks", () => {
    const names = appRules.flatMap((rule) => Object.keys(rule.tokens));
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => contract.has(name))).toEqual([]);
  });

  it.each(CASES)("%s: labels pass AA on the fill and on its hover and pressed fills", (label) => {
    for (const fill of FILLS) {
      expect(contrast(effective(label, "--color-on-primary"), effective(label, fill)), `${label} on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(CASES)("%s: links pass AA on every shared ground", (label) => {
    for (const link of ["--color-link", "--color-link-hover"]) {
      for (const ground of GROUNDS) {
        expect(contrast(effective(label, link), effective(label, ground)), `${label} ${link} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(CASES)("%s: the accent fill and the focus ring pass 3:1 on every shared ground", (label) => {
    for (const token of ["--color-primary", "--color-focus"]) {
      for (const ground of GROUNDS) {
        expect(contrast(effective(label, token), effective(label, ground)), `${label} ${token} on ${ground}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it.each(CASES)("%s: the app's accent text and rain colors pass on their grounds", (label) => {
    const check = (fg, bg, minimum) => expect(contrast(effective(label, fg), effective(label, bg)), `${label} ${fg} on ${bg}`).toBeGreaterThanOrEqual(minimum);
    check("--color-primary-text", "--color-primary-tint", 4.5);
    check("--color-primary-dark", "--color-primary-tint", 4.5);
    check("--color-rain-text", "--color-bg", 4.5);
    check("--color-rain-text", "--color-card", 4.5);
    check("--color-rain", "--color-card", 3);
  });
});

describe("style guide", () => {
  it("dark-blue labels pass AA in every primary state", () => {
    for (const token of FILLS) {
      expect(contrast(effective("Dark blue", "--color-on-primary"), effective("Dark blue", token))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("dark-blue primary text and icons pass on every shared ground", () => {
    for (const ground of GROUNDS) {
      expect(contrast(effective("Dark blue", "--color-primary"), effective("Dark blue", ground))).toBeGreaterThanOrEqual(4.5);
    }
    expect(tableRows(read(GUIDE), "AA exceptions").filter(([label]) => label === "Dark blue")).toEqual([]);
  });

  it("is linked from docs/index.md", () => {
    expect(read("docs/index.md")).toContain("(specs/visual-style-guide.md)");
  });

  it("lists no palette override, with no table in that section", () => {
    const section = read(GUIDE).replace(/\r\n/g, "\n").split(/^## /m).find((part) => part.startsWith("Palette overrides\n")) ?? "";
    expect(section).toContain("None");
    expect(tableRows(read(GUIDE), "Palette overrides")).toEqual([]);
  });

  it("lists exactly the contrast pairs below AA, with their measured ratios", () => {
    const expected = CASES.flatMap((label) => [
      ["--color-on-primary", FILLS],
      ["--color-primary", GROUNDS],
    ].map(([fg, backgrounds]) => ({ label, fg, ...worst(label, fg, backgrounds) })).filter((row) => row.ratio < 4.5)
      .map((row) => `${row.label} \`${row.fg}\` \`${row.bg}\` ${row.ratio.toFixed(2)} 4.5`));
    const listed = tableRows(read(GUIDE), "AA exceptions").map(([label, fg, bg, ratio, minimum]) => `${label} ${fg} ${bg} ${ratio} ${minimum}`);
    expect(listed.sort()).toEqual(expected.sort());
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { themeColorFor } from "../js/theme-color.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BRIGHT = "vendor/design/looks/bright";
const ACCENTS = ["blue", "yellow", "red"];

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
 * Read a color primitive of the bright look.
 *
 * @param {string} name - Primitive name without the leading dashes, such as "blue-600".
 * @returns {string} Hex color.
 */
function primitive(name) {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(read(`${BRIGHT}/primitives.css`));
  expect(match, `primitive ${name}`).not.toBeNull();
  return match[1].toLowerCase();
}

/**
 * Name the primitive the bright look uses as the light primary fill of an accent.
 *
 * @param {string} accent - "blue", "yellow" or "red".
 * @returns {string} Primitive name, such as "blue-600".
 */
function lightFillName(accent) {
  const block = new RegExp(`\\[data-accent="${accent}"\\]\\s*\\{[^}]*?--color-primary:\\s*light-dark\\(var\\(--([a-z]+-\\d+)\\)`).exec(read(`${BRIGHT}/look.css`));
  expect(block, `light fill of ${accent}`).not.toBeNull();
  return block[1];
}

/**
 * Read the meta tag content of the page head.
 *
 * @param {string} name - Meta name.
 * @returns {string|null} Content value.
 */
function metaContent(name) {
  const tag = new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`).exec(read("index.html"));
  return tag?.[1] ?? null;
}

/**
 * Read the tokens of the first rule with this selector in a stylesheet.
 *
 * @param {string} css - Stylesheet text.
 * @param {string} selector - Exact selector text.
 * @returns {Record<string, string>} Token values, lowercased.
 */
function ruleTokens(css, selector) {
  const start = css.indexOf(`${selector} {`);
  expect(start, `rule ${selector}`).toBeGreaterThanOrEqual(0);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim().toLowerCase()]));
}

describe("dark card tokens follow the bright dark surfaces", () => {
  const [plainCss, systemCss] = read("css/tokens.css").replace(/\r\n/g, "\n").split("@media (prefers-color-scheme: dark) {");
  const look = read(`${BRIGHT}/look.css`);
  const expected = {
    "--color-card": primitive("slate-900"),
    "--color-card-subtle": primitive("slate-925"),
    "--color-card-border": primitive("slate-800"),
    "--color-border-subtle": primitive("slate-800"),
  };

  it("takes the dark card, sunken card, and border from the bright look's dark values", () => {
    expect(look).toMatch(/--color-surface:\s*light-dark\(var\(--white\),\s*var\(--slate-900\)\)/);
    expect(look).toMatch(/--color-surface-sunken:\s*light-dark\(var\(--slate-50\),\s*var\(--slate-925\)\)/);
    expect(look).toMatch(/--color-border:\s*light-dark\(var\(--slate-200\),\s*var\(--slate-800\)\)/);
  });

  it.each([
    ["the dark theme", () => ruleTokens(plainCss, ':root[data-theme="dark"]')],
    ["the System copy", () => ruleTokens(systemCss, ":root:not([data-theme])")],
  ])("sets the dark card tokens of %s to the bright dark primitives", (_label, tokens) => {
    const found = tokens();
    expect(Object.fromEntries(Object.keys(expected).map((name) => [name, found[name]]))).toEqual(expected);
  });
});

describe("browser chrome colors follow the bright look", () => {
  it.each(ACCENTS)("themeColorFor light %s is the accent fill of the bright look", (accent) => {
    expect(themeColorFor("light", accent)).toBe(primitive(lightFillName(accent)));
  });

  it("themeColorFor dark is the dark surface the top bar uses", () => {
    expect(read(`${BRIGHT}/look.css`)).toMatch(/--color-surface:\s*light-dark\(var\(--white\),\s*var\(--slate-900\)\)/);
    expect(themeColorFor("dark", "blue")).toBe(primitive("slate-900"));
    expect(themeColorFor("dark", "red")).toBe(primitive("slate-900"));
  });

  it("themeColorFor falls back to the blue fill for an unknown accent", () => {
    expect(themeColorFor("light", "unknown")).toBe(primitive("blue-600"));
  });

  it("starts the head theme-color meta at the default blue fill", () => {
    expect(metaContent("theme-color")).toBe(primitive("blue-600"));
  });

  it("sets the manifest theme_color to the default blue fill", () => {
    expect(JSON.parse(read("manifest.webmanifest")).theme_color).toBe(primitive("blue-600"));
  });

  it("sets the manifest background_color to the light page background", () => {
    expect(read(`${BRIGHT}/look.css`)).toMatch(/--color-bg:\s*light-dark\(var\(--slate-75\),/);
    expect(JSON.parse(read("manifest.webmanifest")).background_color).toBe(primitive("slate-75"));
  });
});

import { describe, expect, it } from "vitest";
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
 * Read the pixel size of a PNG file from its IHDR chunk.
 *
 * @param {string} rel - Path relative to the repository root.
 * @returns {{width: number, height: number}} Pixel size.
 */
function pngSize(rel) {
  const bytes = readFileSync(join(ROOT, rel));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/**
 * List the icon links of the page head.
 *
 * @returns {Array<{rel: string, href: string, type: string|null, sizes: string|null}>} Icon links.
 */
function headIconLinks() {
  const head = read("index.html").split("</head>")[0];
  return [...head.matchAll(/<link\s[^>]*>/g)]
    .map(([tag]) => ({
      rel: /\brel="([^"]*)"/.exec(tag)?.[1] ?? "",
      href: /\bhref="([^"]*)"/.exec(tag)?.[1] ?? "",
      type: /\btype="([^"]*)"/.exec(tag)?.[1] ?? null,
      sizes: /\bsizes="([^"]*)"/.exec(tag)?.[1] ?? null,
    }))
    .filter((link) => /icon/.test(link.rel));
}

describe("manifest icons", () => {
  const icons = JSON.parse(read("manifest.webmanifest")).icons;

  it.each([
    ["any", 192],
    ["any", 512],
    ["maskable", 192],
    ["maskable", 512],
  ])("lists a %s icon of %i px that exists at that size", (purpose, size) => {
    const matches = icons.filter((icon) => icon.purpose === purpose && icon.sizes === `${size}x${size}`);
    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("image/png");
    expect(existsSync(join(ROOT, matches[0].src))).toBe(true);
    expect(pngSize(matches[0].src)).toEqual({ width: size, height: size });
  });

  it("keeps the app icon paths the service worker already lists", () => {
    expect(icons.map((icon) => icon.src).sort()).toEqual([
      "assets/favicon.svg",
      "assets/icons/icon-192.png",
      "assets/icons/icon-512.png",
      "assets/icons/icon-maskable-192.png",
      "assets/icons/icon-maskable-512.png",
    ]);
  });

  it("precaches every manifest icon", () => {
    const worker = read("sw.js");
    for (const icon of icons) {
      expect(worker).toContain(`"${icon.src}"`);
    }
  });
});

describe("head icon links", () => {
  const links = headIconLinks();

  it("link the SVG icon, favicon.ico, and the apple touch icon", () => {
    expect(links).toContainEqual(expect.objectContaining({ rel: "icon", type: "image/svg+xml", href: "assets/favicon.svg" }));
    expect(links.some((link) => /\bicon\b/.test(link.rel) && link.href === "favicon.ico")).toBe(true);
    expect(links).toContainEqual(expect.objectContaining({ rel: "apple-touch-icon", href: "assets/icons/apple-touch-icon.png" }));
  });

  it("link no PNG icon, since the dimensional 192 px icon is for installing", () => {
    expect(links.filter((link) => link.type === "image/png" || /\.png$/.test(link.href) && link.rel === "icon")).toEqual([]);
  });

  it("point at existing files", () => {
    expect(links.filter((link) => !existsSync(join(ROOT, link.href))).map((link) => link.href)).toEqual([]);
  });

  it("render the apple touch icon at 180 px", () => {
    expect(pngSize("assets/icons/apple-touch-icon.png")).toEqual({ width: 180, height: 180 });
  });
});

describe("shared hexagon icon set", () => {
  it("uses the hexagon SVG as the favicon", () => {
    const svg = read("assets/favicon.svg");
    expect(svg).toMatch(/^<svg\s[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain("<polygon");
    expect(svg).toContain("<title>meteo</title>");
  });

  it("uses the blue-dimensional SVG with its gradients as the favicon", () => {
    const svg = read("assets/favicon.svg");
    expect(svg.match(/<linearGradient\b/g) ?? []).toHaveLength(2);
    expect(svg).toMatch(/<polygon [^>]*fill="url\(#gblue-dimensional0\)"/);
    expect(svg).toContain("<feDropShadow");
    expect(svg).not.toContain("blue-flat");
  });

  it("starts favicon.ico with the ICO header", () => {
    const bytes = readFileSync(join(ROOT, "favicon.ico"));
    expect(bytes.readUInt16LE(0)).toBe(0);
    expect(bytes.readUInt16LE(2)).toBe(1);
    expect(bytes.readUInt16LE(4)).toBeGreaterThan(0);
  });

  it("names blue-dimensional for every icon in the README, and blue-flat for none", () => {
    const readme = read("README.md");
    const section = readme.slice(readme.indexOf("### App Icons")).split(/\n### |\n## /)[0];
    expect(section).toMatch(/blue-dimensional`[^\n]*assets\/favicon\.svg/);
    expect(section).toMatch(/blue-dimensional`[^\n]*favicon\.ico/);
    expect(section).toMatch(/blue-dimensional`[^\n]*assets\/icons/);
    expect(section).not.toContain("blue-flat");
  });

  it("has retired the icon generation script", () => {
    expect(existsSync(join(ROOT, "scripts", "generate-pwa-icons.py"))).toBe(false);
  });
});

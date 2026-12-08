// Browser check of the application shell: start, Settings and About views.
// Usage: node tests/shell-browser.mjs   (set SCREENSHOT_DIR to save screenshots)
import { captureViews, check, launchBrowser, startStaticServer } from "./browser-harness.mjs";

const server = await startStaticServer();
const { browser, context, page, problems } = await launchBrowser({ viewport: { width: 1280, height: 800 } });
let failed = false;

try {
  await page.goto(`${server.url}?lang=nl`, { waitUntil: "networkidle" });
  check((await page.textContent("#start-title")) === "Meteo", "start view shows the Meteo title");
  check((await page.getAttribute("html", "lang")) === "nl", "Dutch is active with ?lang=nl");
  await captureViews(page, "start");
  const manifest = await (await page.request.get(`${server.url}manifest.webmanifest`)).json();
  const headIcons = await page.$$eval("link[rel~='icon'], link[rel='apple-touch-icon']", (links) => links.map((link) => link.getAttribute("href")));
  const iconUrls = [...new Set(["manifest.webmanifest", ...headIcons, ...manifest.icons.map((icon) => icon.src)])];
  check(iconUrls.length >= 7, `the page and manifest reference ${iconUrls.length} distinct icon files`);
  for (const asset of iconUrls) {
    check((await page.request.get(`${server.url}${asset}`)).status() === 200, `${asset} loads with HTTP 200`);
  }

  await page.click("#btn-config");
  check(await page.isVisible("#screen-config"), "Settings view opens");
  const languages = await page.$$eval("#config-language option", (opts) => opts.map((o) => o.value));
  check(languages.join(",") === "nl,en", "Settings offers only Dutch and English");
  await page.selectOption("#config-language", "en");
  await page.click("#btn-config-save");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  check(await page.isVisible("#screen-start"), "saving returns to the start view");
  check((await page.textContent("#btn-lang .btn-lang-label")) === "EN", "language button shows EN");

  await page.click("#btn-about");
  check(await page.isVisible("#screen-about"), "About view opens");
  await page.waitForFunction(() => /^v\d/.test(document.getElementById("about-version-tag").textContent));
  check(true, "About view shows the version tag");
  await captureViews(page, "about");
  await page.click("#btn-about-back");

  await page.click("#btn-lang");
  await page.waitForFunction(() => document.documentElement.lang === "nl");
  check(true, "language button switches back to Dutch");
  check(await page.evaluate(() => localStorage.getItem("lang") === null), "the language is not stored under the shared key \"lang\"");

  await page.click("#btn-about");
  await page.waitForFunction(() => document.querySelector("[data-help-page-release-notes]").textContent.includes("gestart"));
  check(true, "About shows the Dutch changelog in Dutch");
  await page.click("#btn-about-back");

  await page.click("#btn-config");
  check(await page.isChecked('#config-theme-switch input[value="system"]'), "Settings starts on the System theme");
  check(await page.getAttribute("html", "data-theme") === null, "the System theme leaves data-theme to the stylesheet");
  await page.check('#config-theme-switch input[value="dark"]', { force: true });
  check((await page.getAttribute("html", "data-theme")) === "dark", "choosing the dark theme applies it at once");
  check(await page.evaluate(() => localStorage.getItem("meteo.theme") === "dark"), "the theme is stored under meteo.theme at once");
  // No app label rule may leak into the shared segmented options: they need no margin and a regular weight until checked.
  const options = await page.$$eval("#config-theme-switch .segmented__option", (nodes) => nodes.map((node) => {
    const style = getComputedStyle(node);
    const track = node.parentElement.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return { value: node.querySelector("input").value, margin: style.marginBottom, weight: style.fontWeight, top: box.top - track.top, bottom: track.bottom - box.bottom };
  }));
  check(options.every((o) => o.margin === "0px"), `the theme options have no bottom margin (${options.map((o) => o.margin).join(", ")})`);
  check(options.filter((o) => o.value !== "dark").every((o) => o.weight === "400") && options.find((o) => o.value === "dark").weight === "600",
    `only the checked theme option is semibold (${options.map((o) => `${o.value} ${o.weight}`).join(", ")})`);
  check(options.every((o) => Math.abs(o.top - 4) < 1) && options.some((o) => Math.abs(o.bottom - 4) < 1),
    `the theme options sit evenly inside their track (top ${options.map((o) => o.top)}, bottom ${options.map((o) => o.bottom)})`);
  check((await page.getAttribute('meta[name="theme-color"]', "content")) === "#132c37", "the dark theme sets the dark theme-color");
  check(await page.evaluate(() => getComputedStyle(document.querySelector(".app__top-bar")).backgroundColor) === "rgb(19, 44, 55)", "the dark theme-color matches the dark top bar");
  await page.keyboard.press("Escape");
  check((await page.getAttribute("html", "data-theme")) === "dark", "closing Settings keeps the chosen theme");
  check(await page.isVisible("#screen-start"), "Escape returns to the start view");
  await page.reload({ waitUntil: "networkidle" });
  check((await page.getAttribute("html", "data-theme")) === "dark", "the stored theme applies again after a reload");
  await page.click("#btn-config");
  check(await page.isChecked('#config-theme-switch input[value="dark"]'), "Settings shows the stored theme");
  await page.check('#config-theme-switch input[value="system"]', { force: true });
  check(await page.getAttribute("html", "data-theme") === null, "choosing System removes data-theme again");
  check((await page.getAttribute('meta[name="theme-color"]', "content")) === "#006796", "the System theme with a light OS sets the blue theme-color");
  await page.keyboard.press("Escape");
  await page.click("#btn-config");
  await page.selectOption("#config-theme-color", "yellow");
  check((await page.getAttribute("html", "data-accent")) === "yellow", "choosing the yellow accent previews it as data-accent");
  await page.keyboard.press("Escape");
  check((await page.getAttribute("html", "data-accent")) === "blue", "closing Settings without saving reverts the accent preview");
  await page.click("#btn-config");
  await page.selectOption("#config-theme-color", "red");
  check((await page.getAttribute('meta[name="theme-color"]', "content")) === "#db2157", "previewing the red accent sets the red theme-color");
  await page.click("#btn-config-save");
  await page.reload({ waitUntil: "networkidle" });
  check((await page.getAttribute("html", "data-accent")) === "red", "the saved accent applies again after a reload");
  check(await page.evaluate(() => !("theme" in JSON.parse(localStorage.getItem("meteo_preferences")))), "saving stores no theme in the preferences blob");
  await page.click("#btn-config");
  await page.selectOption("#config-theme-color", "blue");
  await page.click("#btn-config-save");

  // A listener added after the app's own one sees whether the app prevented the browser's help.
  await page.evaluate(() => document.addEventListener("keydown", (e) => {
    window.f1Prevented = e.key === "F1" ? e.defaultPrevented : window.f1Prevented;
  }));
  await page.keyboard.press("F1");
  check(await page.isVisible("#screen-about") && await page.isHidden("#screen-start"), "F1 opens the About view from the start view");
  check(await page.evaluate(() => window.f1Prevented === true), "F1 prevents the browser's own help");
  await page.evaluate(() => window.scrollTo(0, 400));
  check(await page.evaluate(() => window.scrollY > 0), "the About view scrolls the page, as the shell's page scroll mode does");
  await page.keyboard.press("F1");
  check(await page.isVisible("#screen-about") && await page.evaluate(() => window.scrollY === 0),
    "F1 in the About view keeps it open and scrolls back to the guide");
  await captureViews(page, "about-f1");
  await page.keyboard.press("Escape");
  await page.click("#btn-config");
  await page.selectOption("#config-theme-color", "yellow");
  await page.keyboard.press("F1");
  check(await page.isVisible("#screen-about") && await page.isHidden("#screen-config"), "F1 in Settings opens the About view");
  check((await page.getAttribute("html", "data-accent")) === "blue", "F1 in Settings reverts the unsaved accent preview");
  await page.keyboard.press("Escape");
  check(await page.isVisible("#screen-start"), "Escape returns to the start view after F1");

  await context.setOffline(true);
  await page.waitForSelector("#offline-indicator.banner:not([hidden])");
  const banner = await page.evaluate(() => ({
    text: getComputedStyle(document.querySelector("#offline-indicator .banner__text")).color,
    body: getComputedStyle(document.body).color,
    icon: document.querySelector("#offline-indicator > svg.icon").getBoundingClientRect().width,
  }));
  check(banner.text === banner.body, `the offline banner text keeps the text color, not the app's muted paragraphs (${banner.text})`);
  check(banner.icon > 0, "the offline banner draws its sprite icon");
  await context.setOffline(false);
  await page.waitForSelector("#offline-indicator[hidden]", { state: "attached" });
  check(true, "the offline banner hides once the browser is back online");

  check(problems.length === 0, `no console, page or network errors${problems.length ? `:\n${problems.join("\n")}` : ""}`);
}
catch (err) {
  failed = true;
  console.error(err.message);
}
finally {
  await browser.close();
}

/**
 * Return the horizontal center of an element in CSS pixels.
 *
 * @param {object} page - Playwright page.
 * @param {string} selector - Element selector.
 * @returns {Promise<number>} Center x coordinate.
 */
function centerOf(page, selector) {
  return page.$eval(selector, (e) => {
    const r = e.getBoundingClientRect();
    return r.left + r.width / 2;
  });
}

// Header titles are centered on phones and desktops.
for (const width of [390, 1280]) {
  const { browser: sized, page: sizedPage, problems: sizedProblems } = await launchBrowser({ viewport: { width, height: 844 } });
  try {
    await sizedPage.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    const contentCenter = await centerOf(sizedPage, "#start-content");
    for (const selector of ["#start-title", "#start-desc"]) {
      const offset = Math.abs((await centerOf(sizedPage, selector)) - contentCenter);
      check(offset <= 1, `${selector} is centered at ${width}px (off by ${offset.toFixed(1)}px)`);
    }
    await sizedPage.click("#btn-about");
    const aboutOffset = Math.abs((await centerOf(sizedPage, ".about-title")) - (await centerOf(sizedPage, "#screen-about")));
    check(aboutOffset <= 1, `the About title is centered at ${width}px (off by ${aboutOffset.toFixed(1)}px)`);
    check(sizedProblems.length === 0, `no console, page or network errors at ${width}px${sizedProblems.length ? `:\n${sizedProblems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await sized.close();
  }
}

/**
 * Resolve a CSS color expression, such as a custom property, to the color the browser computes.
 *
 * @param {object} page - Playwright page.
 * @param {string} expression - CSS color value, such as "var(--color-focus)".
 * @returns {Promise<string>} Computed color, such as "rgb(0, 103, 150)".
 */
function resolveColor(page, expression) {
  return page.evaluate((value) => {
    const probe = document.createElement("span");
    probe.style.color = value;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, expression);
}

/**
 * Convert a #rrggbb color to the rgb() form of computed styles.
 *
 * @param {string} hex - Color such as "#006796".
 * @returns {string} Color such as "rgb(0, 103, 150)".
 */
function rgb(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

// The app shell at phone and desktop widths, in both themes.
for (const width of [390, 1440]) {
  for (const theme of ["light", "dark"]) {
    const size = `${width}px ${theme}`;
    const { browser: sized, page: sizedPage, problems: sizedProblems } = await launchBrowser({ viewport: { width, height: width === 390 ? 844 : 900 } });
    try {
      await sizedPage.goto(`${server.url}?lang=en&theme=${theme}`, { waitUntil: "networkidle" });
      const layout = await sizedPage.evaluate(() => {
        const main = document.getElementById("main");
        const style = getComputedStyle(main);
        return {
          horizontal: document.documentElement.scrollWidth - window.innerWidth,
          topBar: getComputedStyle(document.querySelector(".app__top-bar")).position,
          actionBar: getComputedStyle(document.querySelector(".app__action-bar")).position,
          column: main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
          narrow: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--width-narrow")) * 16,
          banners: getComputedStyle(document.querySelector(".app__banners")).display,
        };
      });
      check(layout.horizontal <= 0, `no horizontal scroll at ${size} (${layout.horizontal}px)`);
      check(layout.topBar === "sticky" && layout.actionBar === "sticky", `the top bar and the action bar stick at ${size}`);
      check(layout.column <= layout.narrow + 0.5 && (width < layout.narrow || layout.column >= layout.narrow - 0.5),
        `the main column fills up to --width-narrow, ${layout.narrow}px, at ${size} (${layout.column.toFixed(1)}px)`);
      check(layout.banners === "none", `the banners area takes no room while online at ${size}`);

      await sizedPage.keyboard.press("Tab");
      const skip = await sizedPage.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect();
        return { cls: document.activeElement.className, top: r.top, bottom: r.bottom };
      });
      check(skip.cls === "skip-link" && skip.top >= 0 && skip.bottom > skip.top, `Tab first reaches the visible skip link at ${size}`);
      await sizedPage.keyboard.press("Tab");
      const ring = await sizedPage.evaluate(() => {
        const style = getComputedStyle(document.activeElement);
        return { id: document.activeElement.id, style: style.outlineStyle, width: style.outlineWidth, shadow: style.boxShadow };
      });
      // The shared focus glow: a solid 2px contour in --color-focus drawn as a shadow, over a transparent outline kept for forced colors.
      const focusColor = await resolveColor(sizedPage, "var(--color-focus)");
      check(ring.id === "btn-current-location" && ring.style === "solid" && ring.width === "2px" && ring.shadow.startsWith(`${focusColor} 0px 0px 0px 2px`),
        `keyboard focus shows the shared 2px focus glow at ${size} (${ring.style} ${ring.width} ${ring.shadow})`);

      // Controls that set their own box-shadow must keep the glow too; script focus after a key press matches :focus-visible.
      const glowOf = async (selector) => sizedPage.evaluate((target) => {
        document.querySelector(target).focus();
        return getComputedStyle(document.querySelector(target)).boxShadow;
      }, selector);
      for (const selector of ["#btn-search", "#btn-config", "#btn-about", "#btn-lang", "#location-input"]) {
        const shadow = await glowOf(selector);
        check(shadow.startsWith(`${focusColor} 0px 0px 0px 2px`), `keyboard focus keeps the focus glow on ${selector} at ${size} (${shadow})`);
      }
      await sizedPage.focus("#btn-config");
      await sizedPage.keyboard.press("Enter");
      for (const selector of ["#config-language", "#btn-config-save", "#btn-config-close"]) {
        const shadow = await glowOf(selector);
        check(shadow.startsWith(`${focusColor} 0px 0px 0px 2px`), `keyboard focus keeps the focus glow on ${selector} at ${size} (${shadow})`);
      }
      await sizedPage.keyboard.press("Escape");

      const durations = await sizedPage.$$eval(".button, .icon-button, #location-input, #config-theme-switch .segmented__option",
        (nodes) => nodes.map((node) => getComputedStyle(node).transitionDuration));
      check(durations.length > 4 && durations.every((value) => value.split(",").every((part) => parseFloat(part) === 0)),
        `reduced motion turns every control transition off at ${size} (${[...new Set(durations)].join(" | ")})`);
      check(sizedProblems.length === 0, `no shell console, page or network errors at ${size}${sizedProblems.length ? `:\n${sizedProblems.join("\n")}` : ""}`);
    }
    catch (err) {
      failed = true;
      console.error(err.message);
    }
    finally {
      await sized.close();
    }
  }
}

// The bright look's palette, which meteo adopts without override; docs/specs/visual-style-guide.md explains the choice.
const PALETTE = {
  "light blue": { primary: "#006796", "primary-hover": "#004c6f", "primary-active": "#004c6f", "on-primary": "#ffffff", link: "#004c6f", "link-hover": "#004c6f", focus: "#006796" },
  "dark blue": { primary: "#00adf6", "primary-hover": "#7bc9fc", "primary-active": "#b2dffd", "on-primary": "#011a26", link: "#7bc9fc", "link-hover": "#7bc9fc", focus: "#00adf6" },
  "light yellow": { primary: "#b88000", "primary-hover": "#b88000", "primary-active": "#b88000", "on-primary": "#111827", link: "#004c6f", "link-hover": "#004c6f", focus: "#006796" },
  "dark yellow": { primary: "#d97706", "primary-hover": "#d97706", "primary-active": "#d97706", "on-primary": "#111827", link: "#7bc9fc", "link-hover": "#7bc9fc", focus: "#00adf6" },
  "light red": { primary: "#db2157", "primary-hover": "#b71747", "primary-active": "#b71747", "on-primary": "#ffffff", link: "#004c6f", "link-hover": "#004c6f", focus: "#006796" },
  "dark red": { primary: "#f77086", "primary-hover": "#fba4af", "primary-active": "#fdcace", "on-primary": "#011a26", link: "#7bc9fc", "link-hover": "#7bc9fc", focus: "#00adf6" },
};
const TEXT = {
  light: { bg: "#f4f7f9", text: "#011a26", "text-muted": "#53646c" },
  dark: { bg: "#011a26", text: "#f4f7f9", "text-muted": "#8ba6b3" },
};
{
  const { browser: palette, page: palettePage, problems: paletteProblems } = await launchBrowser({ viewport: { width: 390, height: 844 } });
  try {
    for (const [name, tokens] of Object.entries(PALETTE)) {
      const [theme, accent] = name.split(" ");
      await palettePage.goto(`${server.url}?lang=en&theme=${theme}&theme-color=${accent}`, { waitUntil: "networkidle" });
      check((await palettePage.getAttribute("html", "data-accent")) === accent, `the ${name} page sets data-accent="${accent}"`);
      const expected = { ...tokens, ...TEXT[theme] };
      const wrong = [];
      for (const [token, hex] of Object.entries(expected)) {
        const actual = await resolveColor(palettePage, `var(--color-${token})`);
        if (actual !== rgb(hex)) {
          wrong.push(`--color-${token} ${actual} instead of ${hex}`);
        }
      }
      check(wrong.length === 0, `the ${name} contract tokens follow the bright look${wrong.length ? `: ${wrong.join("; ")}` : ""}`);
    }
    check(paletteProblems.length === 0, `no palette console, page or network errors${paletteProblems.length ? `:\n${paletteProblems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await palette.close();
  }
}

// The System theme follows the OS: no data-theme, so the media-query copy of the dark tokens applies.
{
  const { browser: system, page: systemPage, problems: systemProblems } = await launchBrowser({
    viewport: { width: 390, height: 844 }, colorScheme: "dark",
  });
  try {
    await systemPage.goto(`${server.url}?lang=en&theme-color=yellow`, { waitUntil: "networkidle" });
    check(await systemPage.getAttribute("html", "data-theme") === null, "System with a dark OS leaves data-theme unset");
    for (const [token, hex] of Object.entries({ bg: "#011a26", "text": "#f4f7f9", primary: "#d97706" })) {
      check(await resolveColor(systemPage, `var(--color-${token})`) === rgb(hex), `System with a dark OS uses the dark yellow --color-${token}`);
    }
    check((await systemPage.getAttribute('meta[name="theme-color"]', "content")) === "#132c37", "System with a dark OS sets the dark theme-color");
    await systemPage.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    check(await resolveColor(systemPage, "var(--color-bg)") !== rgb("#011a26"), "System follows the OS back to light without a reload");
    // The media query change event reaches the page asynchronously.
    await systemPage.waitForFunction(() => document.querySelector('meta[name="theme-color"]').content === "#b88000", null, { timeout: 3000 })
      .then(() => check(true, "System follows the OS back to the yellow theme-color"),
        async () => check(false, `System follows the OS back to the yellow theme-color (${await systemPage.getAttribute('meta[name="theme-color"]', "content")})`));

    await systemPage.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("meteo_preferences", JSON.stringify({ theme: "dark", themeColor: "red", showWind: true }));
    });
    await systemPage.goto(`${server.url}?lang=en`, { waitUntil: "networkidle" });
    check(await systemPage.getAttribute("html", "data-theme") === "dark", "a theme stored in the old preferences keeps applying");
    check(await systemPage.getAttribute("html", "data-accent") === "red", "the accent stored in the preferences keeps applying");
    check(await systemPage.evaluate(() => localStorage.getItem("meteo.theme") === "dark"
      && JSON.stringify(JSON.parse(localStorage.getItem("meteo_preferences"))) === JSON.stringify({ themeColor: "red", showWind: true })),
    "the old stored theme moved to meteo.theme and the other preferences stayed");
    await systemPage.goto(`${server.url}?lang=en&theme=light`, { waitUntil: "networkidle" });
    check(await systemPage.getAttribute("html", "data-theme") === "light" && await systemPage.evaluate(() => localStorage.getItem("meteo.theme") === "dark"),
      "?theme= overrides the stored theme for the visit without storing it");
    check(systemProblems.length === 0, `no System-theme console, page or network errors${systemProblems.length ? `:\n${systemProblems.join("\n")}` : ""}`);
  }
  catch (err) {
    failed = true;
    console.error(err.message);
  }
  finally {
    await system.close();
  }
}

await server.close();
process.exit(failed ? 1 : 0);

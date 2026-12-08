/** Colors of the browser chrome: the dark top-bar surface, and the accent fill of the light look (bright primitives). */
const DARK_COLOR = "#132c37";
const ACCENT_COLORS = { blue: "#006796", yellow: "#b88000", red: "#db2157" };
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Pick the theme-color meta value for a resolved theme and accent.
 *
 * @param {string} theme - "light" or "dark".
 * @param {string|null|undefined} accent - "blue", "yellow" or "red"; anything else counts as blue.
 * @returns {string} Hex color.
 */
export function themeColorFor(theme, accent) {
  return theme === "dark" ? DARK_COLOR : (ACCENT_COLORS[accent] ?? ACCENT_COLORS.blue);
}

/**
 * Resolve the shown theme: the root's data-theme, else the OS preference when the setting is System.
 *
 * @param {Document} doc - Document whose root carries the theme attribute.
 * @returns {"light"|"dark"} Resolved theme.
 */
export function resolvedTheme(doc = document) {
  const set = doc.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") {
    return set;
  }
  return doc.defaultView?.matchMedia?.(DARK_QUERY)?.matches ? "dark" : "light";
}

/**
 * Write the theme-color meta tag for the theme and accent now on the root element.
 *
 * @param {Document} doc - Document to update.
 * @returns {void}
 */
export function syncThemeColor(doc = document) {
  const meta = doc.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", themeColorFor(resolvedTheme(doc), doc.documentElement.getAttribute("data-accent")));
}

/**
 * Keep the theme-color meta in sync with data-theme, data-accent and the OS dark-mode preference.
 *
 * @param {Document} doc - Document to watch.
 * @returns {() => void} Function that stops watching.
 */
export function initThemeColor(doc = document) {
  const win = doc.defaultView;
  const sync = () => syncThemeColor(doc);
  const observer = new win.MutationObserver(sync);
  observer.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
  const query = win.matchMedia?.(DARK_QUERY);
  query?.addEventListener?.("change", sync);
  sync();
  return () => {
    observer.disconnect();
    query?.removeEventListener?.("change", sync);
  };
}

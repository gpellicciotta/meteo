/**
 * Read the theme from the query string without applying a default.
 *
 * Used to decide whether the URL overrides the stored theme for this visit. The accent parameters
 * ("theme-color" and its aliases) are read before first paint by boot-params.js.
 *
 * @returns {string|null} "light", "dark" or "system", or null when absent or invalid.
 */
export function getThemeQueryOverride() {
  if (typeof window === "undefined" || !window.location) {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("theme");
  if (!raw) {
    return null;
  }
  const val = raw.trim().toLowerCase();
  return val === "dark" || val === "light" || val === "system" ? val : null;
}

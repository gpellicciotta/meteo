/**
 * Language selection for meteo.
 *
 * The shared module owns lookup, interpolation, and filling the data-i18n markup. This module owns what
 * stays app-specific: the supported languages, detection, the stored choice, and loading the catalogs.
 *
 * Supported languages: "en" (default) and "nl".
 *
 *   import { t } from "../vendor/design/js/i18n.js";
 *   import { getLang, setLang, SUPPORTED_LANGS } from "./language.js";
 *   await setLang("nl");   // load the catalog, fill the markup, fire "languagechange"
 */
import { applyTranslations, setCatalog } from "../vendor/design/js/i18n.js";

export const SUPPORTED_LANGS = ["en", "nl"];
// Prefixed, because sibling apps on the same GitHub Pages origin share localStorage.
const LANG_STORAGE_KEY = "meteo_lang";
let currentLang = "en";

/**
 * Return the active language code.
 *
 * @returns {string} Currently loaded language code.
 */
export function getLang() {
  return currentLang;
}

/**
 * Detect the preferred language from URL param → localStorage → browser language → "en".
 *
 * @returns {"en"|"nl"} Supported language code.
 */
export function detectLang() {
  try {
    const param = new URLSearchParams(window.location.search).get("lang");
    if (param && SUPPORTED_LANGS.includes(param.toLowerCase())) {
      return param.toLowerCase();
    }
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored && SUPPORTED_LANGS.includes(stored.toLowerCase())) {
      return stored.toLowerCase();
    }
  }
  catch (_) {
    // localStorage may be unavailable
  }
  const browserLang = (typeof navigator !== "undefined" && navigator.language) || "";
  return browserLang.toLowerCase().startsWith("nl") ? "nl" : "en";
}

/**
 * Fill the data-i18n markup from the loaded catalog.
 *
 * The shared module also writes `title` and `data-tooltip` for data-i18n-tooltip. Meteo shows those texts
 * with tooltips.js, which describes the button for assistive technology, so the native `title` and the
 * `data-tooltip` copy are removed again.
 *
 * @returns {void}
 */
export function applyAll() {
  applyTranslations(document);
  for (const element of document.querySelectorAll("[data-i18n-tooltip]")) {
    element.removeAttribute("title");
    element.removeAttribute("data-tooltip");
  }
}

/**
 * Load the catalog for `lang`, apply it to the DOM, and fire a "languagechange" event so modules can
 * re-render dynamic strings.
 *
 * @param {string} lang - Language code to load; unsupported values fall back to "en".
 * @returns {Promise<void>} Resolves once the catalog is loaded and applied.
 * @throws {Error} When the catalog for the language cannot be fetched; the previous language stays active.
 */
export async function setLang(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) {
    lang = "en";
  }
  const res = await fetch(`data/strings.${lang}.json`);
  if (!res.ok) {
    throw new Error(`Could not load strings for language: ${lang}`);
  }
  setCatalog(await res.json());
  currentLang = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }
  catch (_) {
    // localStorage may be unavailable
  }
  document.documentElement.lang = lang;
  applyAll();
  document.dispatchEvent(new CustomEvent("languagechange", { detail: { lang } }));
}

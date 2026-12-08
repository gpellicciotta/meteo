import { applyTheme, attachThemeSwitch } from "../vendor/design/js/theme-switch.js";
import { getThemeQueryOverride } from "./params.js";
import { initThemeColor } from "./theme-color.js";

/** Storage prefix of the shared theme switch; the theme lives under "meteo.theme". */
export const THEME_APP_NAME = "meteo";
const ACCENTS = ["blue", "yellow", "red"];

/**
 * Set the accent color on the root element; unknown values count as blue.
 *
 * @param {string|null|undefined} accent - "blue", "yellow" or "red".
 * @returns {void}
 */
export function applyAccent(accent) {
  const value = String(accent ?? "").toLowerCase();
  document.documentElement.setAttribute("data-accent", ACCENTS.includes(value) ? value : "blue");
}

/**
 * Attach the shared theme switch to the Settings radios and keep the theme-color meta in sync.
 *
 * A "?theme=" override shows for this visit only: it is applied after the switch has rendered the stored
 * theme, and it is never stored.
 *
 * @param {Document} doc - Document holding the #config-theme-switch fieldset.
 * @returns {{destroy: () => void}} Switch controller whose destroy also stops the theme-color sync.
 */
export function initTheme(doc = document) {
  const controller = attachThemeSwitch(doc.getElementById("config-theme-switch"), { appName: THEME_APP_NAME, document: doc });
  const override = getThemeQueryOverride();
  if (override) {
    applyTheme(doc, override);
    for (const radio of doc.querySelectorAll('#config-theme-switch input[name="theme"]')) {
      radio.checked = radio.value === override;
    }
  }
  const stopColor = initThemeColor(doc);
  return {
    ...controller,
    destroy() {
      controller.destroy();
      stopColor();
    },
  };
}

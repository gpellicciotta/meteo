import { el } from "./dom.js";
import { initTheme } from "./theme.js";
import { applyStoredPreferences } from "./preferences.js";
import { currentScreen, showScreen } from "./screens.js";
import { initConfigView, openConfigView, closeConfigView, saveConfig, previewTheme, touchUnits } from "./config-view.js";
import { loadChangelog } from "./changelog.js";
import { registerServiceWorker, updateOnlineStatus, syncInstallButtonState } from "./pwa.js";
import { t } from "../vendor/design/js/i18n.js";
import { setLang, detectLang, getLang, applyAll, SUPPORTED_LANGS } from "./language.js";
import { renderDataIcons } from "./icons.js";
import { initForecastView } from "./forecast-view.js";
import { initGuide } from "./guide.js";
import { initTooltips, refreshTooltips, setTooltipText } from "./tooltips.js";

initTooltips();

/**
 * Replace every [data-icon] placeholder in the document with its SVG icon.
 *
 * @returns {void}
 */
function hydrateAppIcons() {
  renderDataIcons(document);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", hydrateAppIcons, { once: true });
}
else {
  hydrateAppIcons();
}

initConfigView();
el.btnAbout.addEventListener("click", () => showScreen("about"));
el.btnAboutBack.addEventListener("click", () => showScreen("start"));
el.btnConfig.addEventListener("click", openConfigView);
el.btnConfigClose.addEventListener("click", closeConfigView);
el.btnConfigSave.addEventListener("click", saveConfig);
el.configTheme.addEventListener("change", previewTheme);
el.configThemeColor.addEventListener("change", previewTheme);
for (const select of [el.configUnitTemperature, el.configUnitPrecipitation, el.configUnitWind]) {
  select.addEventListener("change", touchUnits);
}

/**
 * Open the About view at its forecast guide, leaving Settings without saving first.
 *
 * @returns {void}
 */
function openHelp() {
  if (currentScreen() === "config") {
    closeConfigView();
  }
  showScreen("about");
}

document.addEventListener("keydown", (e) => {
  // F1 opens help, as in desktop apps, instead of the browser's own help page.
  if (e.key === "F1") {
    e.preventDefault();
    openHelp();
    return;
  }
  if (e.key !== "Escape" || e.defaultPrevented) {
    return;
  }
  if (currentScreen() === "config") {
    closeConfigView();
  }
  else if (currentScreen() === "about") {
    showScreen("start");
  }
});

/**
 * Act on the query string parameters that open a given view directly.
 *
 * @returns {void}
 */
function checkAutoStart() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("install") === "1" || params.get("pwa") === "1") {
    el.btnInstall.classList.remove("hidden");
    syncInstallButtonState();
  }
  if (params.get("modal") === "config" || params.get("config") === "1") {
    openConfigView();
  }
  else if (params.get("view") === "about" || params.has("about")) {
    showScreen("about");
  }
}

// ── Language switcher ─────────────────────────────────────────────────────────

/**
 * Build the language cycle label shown in the language button tooltip.
 *
 * Brackets the active language, since a tooltip holds plain text and cannot bold it.
 *
 * @param {string} lang - Active language code.
 * @returns {string} Label listing every language in cycle order, such as "[EN] → NL".
 */
function buildLangCycleLabel(lang) {
  return SUPPORTED_LANGS.map((code) => {
    const upper = code.toUpperCase();
    return code === lang ? `[${upper}]` : upper;
  }).join(" → ");
}

/**
 * Refresh the language button's label, tooltip and accessible name.
 *
 * @returns {void}
 */
function updateLangButton() {
  const lang = getLang();
  el.btnLang.querySelector(".btn-lang-label").textContent = lang.toUpperCase();
  const tooltip = t("start.btn_lang_tooltip", { cycle: buildLangCycleLabel(lang) });
  el.btnLang.setAttribute("aria-label", t("start.btn_lang_aria"));
  setTooltipText(el.btnLang, tooltip);
}

el.btnLang.addEventListener("click", () => {
  const index = SUPPORTED_LANGS.indexOf(getLang());
  setLang(SUPPORTED_LANGS[(index + 1) % SUPPORTED_LANGS.length]).catch((err) => console.warn(err));
});

// Re-render all dynamic strings on language change (covers module-local renders)
document.addEventListener("languagechange", () => {
  applyAll();
  refreshTooltips();
  updateLangButton();
  if (currentScreen() === "about") {
    loadChangelog();
  }
});

// ── Application startup ───────────────────────────────────────────────────────
syncInstallButtonState();
setLang(detectLang())
  .then(() => {
    initTheme();
    applyStoredPreferences();
    updateOnlineStatus();
    syncInstallButtonState();
    checkAutoStart();
    initForecastView();
    initGuide();
  })
  .catch((err) => {
    console.error(err);
    el.startError.textContent = "The interface texts could not be loaded. Please reload the page.";
    el.startError.classList.remove("hidden");
  })
  .finally(registerServiceWorker);

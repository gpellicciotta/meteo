import { t } from "../vendor/design/js/i18n.js";
import { getLang } from "./language.js";
import { renderChart, renderSummary, unitLabel } from "./forecast-view.js";
import { MIN_SCALE_MM, RAIN_THRESHOLD_MM, STRONG_GUST_THRESHOLD_KMH } from "./forecast.js";
import { guideHours } from "./guide-sample.js";
import { createIcon } from "./icons.js";
import { getStoredPreferences } from "./preferences.js";
import { activeUnits, convertValue } from "./units.js";

// Every optional part of the card is on in the guide, whatever the settings.
const GUIDE_OPTIONS = { showWind: true, showConditions: true };

// Column of the wettest sample hour, and of the last hour, whose cells the badges point at.
const WETTEST_COLUMN = 5;
const LAST_COLUMN = 11;

// The elements of the sample in badge order: the catalog key of the explanation, the selector of the element
// the badge points at, and the chart column that holds it, where a null column searches the whole sample.
const GUIDE_ELEMENTS = [
  ["summary", ".forecast-summary", null],
  ["amount", ".forecast-amount", WETTEST_COLUMN],
  ["bar", ".forecast-bar-track", WETTEST_COLUMN],
  ["chance", ".forecast-chance", LAST_COLUMN],
  ["hour", ".forecast-time", 0],
  ["sky", ".forecast-sky", LAST_COLUMN],
  ["temp", ".forecast-temp", 0],
  ["wind", ".forecast-wind", LAST_COLUMN],
  ["place", ".guide-place", null],
  ["updated", ".guide-updated", null],
];

const SKY_ICON_OPTIONS = { width: 18, height: 18 };

// The weather icons the sky explanation names: the catalog key and the icon.
const SKY_ICONS = [
  ["clear_day", () => createIcon("weather-clear-day", SKY_ICON_OPTIONS)],
  ["clear_night", () => createIcon("weather-clear-night", SKY_ICON_OPTIONS)],
  ["partly_day", () => createIcon("weather-partly-day", SKY_ICON_OPTIONS)],
  ["partly_night", () => createIcon("weather-partly-night", SKY_ICON_OPTIONS)],
  ["cloudy", () => createIcon("weather-cloudy", SKY_ICON_OPTIONS)],
  ["fog", () => createIcon("weather-fog", SKY_ICON_OPTIONS)],
  ["rain", () => createIcon("weather-rain", SKY_ICON_OPTIONS)],
  ["snow", () => createIcon("weather-snow", SKY_ICON_OPTIONS)],
  ["thunder", () => createIcon("weather-thunder", SKY_ICON_OPTIONS)],
];

// Hover explanations need a mouse that can hover; touch screens use the badges and list only.
const HOVER_QUERY = window.matchMedia("(hover: hover) and (pointer: fine)");

// Gap between the tooltip and the hovered element, in pixels.
const TIP_GAP = 6;

// The guide on the page: the sample card, the explanation texts, and the FAQ item of every element.
const guide = { sample: null, summary: null, chart: null, place: null, updated: null, texts: [], items: [], resizeObserver: null };
const hover = { section: -1, anchor: null, tip: null };

/**
 * Create an element with a class and text.
 *
 * @param {string} tag - Tag name.
 * @param {string} [className] - Class names.
 * @param {string} [text] - Text content.
 * @returns {HTMLElement} The new element.
 */
function node(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/**
 * Find the guide section a node of the sample belongs to.
 *
 * @param {EventTarget|null} target - Node under the pointer.
 * @returns {{section: number, anchor: Element|null}} Index into GUIDE_ELEMENTS and the hovered element,
 *          or -1 and null for gaps between sections.
 */
function sectionAt(target) {
  if (!(target instanceof Element) || !guide.sample.contains(target)) {
    return { section: -1, anchor: null };
  }
  const badge = target.closest(".guide-badge");
  if (badge) {
    return { section: Number(badge.textContent) - 1, anchor: badge };
  }
  for (const [i, [, selector]] of GUIDE_ELEMENTS.entries()) {
    const anchor = target.closest(selector);
    if (anchor && guide.sample.contains(anchor)) {
      return { section: i, anchor };
    }
  }
  return { section: -1, anchor: null };
}

/**
 * Place the tooltip above its element, or below it without room above, inside the sample's width.
 *
 * @param {Element} anchor - Hovered element.
 * @returns {void}
 */
function positionTip(anchor) {
  const tip = hover.tip;
  const box = guide.sample.getBoundingClientRect();
  const rect = anchor.getBoundingClientRect();
  const left = (rect.left + rect.right) / 2 - box.left - tip.offsetWidth / 2;
  const above = rect.top - tip.offsetHeight - TIP_GAP;
  tip.style.left = `${Math.max(0, Math.min(left, box.width - tip.offsetWidth))}px`;
  tip.style.top = `${(above >= 0 ? above : rect.bottom + TIP_GAP) - box.top}px`;
}

/**
 * Show the explanation of a section next to the hovered element, highlighting the section and its FAQ item.
 *
 * @param {number} section - Index into GUIDE_ELEMENTS, or -1 to hide the explanation.
 * @param {Element|null} anchor - Hovered element of the section.
 * @returns {void}
 */
function showSection(section, anchor) {
  if (section === hover.section && anchor === hover.anchor) {
    return;
  }
  if (section !== hover.section) {
    document.querySelectorAll(".is-guide-active").forEach((active) => active.classList.remove("is-guide-active"));
  }
  Object.assign(hover, { section, anchor });
  if (section < 0) {
    hover.tip.classList.add("hidden");
    return;
  }
  const item = guide.items[section];
  guide.sample.querySelectorAll(GUIDE_ELEMENTS[section][1]).forEach((cell) => cell.classList.add("is-guide-active"));
  item.classList.add("is-guide-active");
  const [title, text] = hover.tip.children;
  title.textContent = `${section + 1}. ${item.querySelector(".help-page__faq-question-text").textContent.trim()}`;
  text.textContent = item.querySelector(".guide-item-text").textContent.trim();
  // The sky explanation refers to its icons, so the tooltip shows them too, by name only.
  const icons = item.querySelector(".guide-icons");
  hover.tip.querySelector(".guide-icons")?.remove();
  if (icons) {
    hover.tip.append(icons.cloneNode(true));
  }
  hover.tip.classList.remove("hidden");
  positionTip(anchor);
}

/**
 * Explain the hovered section of the sample with a tooltip, for mouse pointers on hover devices.
 *
 * @returns {void}
 */
function initHoverTips() {
  hover.section = -1;
  hover.anchor = null;
  hover.tip = node("div", "guide-tip hidden");
  hover.tip.append(node("span", "guide-tip-title"), node("span", "guide-tip-text"));
  guide.sample.append(hover.tip);
  guide.sample.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && HOVER_QUERY.matches) {
      const { section, anchor } = sectionAt(e.target);
      showSection(section, anchor);
    }
  });
  guide.sample.addEventListener("pointerleave", () => showSection(-1, null));
}

/**
 * Center each numbered badge vertically on its element of the sample card.
 *
 * Odd numbers sit in the left gutter and even numbers in the right one, so neighboring rows never collide.
 *
 * @returns {void}
 */
function positionBadges() {
  const sample = guide.sample;
  if (!sample) {
    return;
  }
  const top = sample.getBoundingClientRect().top;
  const columns = sample.querySelectorAll(".forecast-chart > li");
  sample.querySelectorAll(".guide-badge").forEach((badge, i) => {
    const [, selector, column] = GUIDE_ELEMENTS[i];
    const scope = column === null ? sample : columns[column];
    const target = scope && scope.querySelector(selector);
    if (!target) {
      return;
    }
    const rect = target.getBoundingClientRect();
    badge.style.top = `${(rect.top + rect.bottom) / 2 - top - badge.offsetHeight / 2}px`;
  });
}

/**
 * Build the text values the explanations fill in: the thresholds and units of the chosen settings.
 *
 * @returns {{units: object, vars: Record<string, string>}} The active units and the catalog variables.
 */
function guideVars() {
  const units = activeUnits(getStoredPreferences());
  // Two significant digits keep small thresholds readable, such as 0.0039 in instead of <0.01 in.
  const threshold = new Intl.NumberFormat(getLang(), { maximumSignificantDigits: 2 });
  const amount = (kind, value) => `${threshold.format(convertValue(kind, value, units[kind]))} ${unitLabel(kind, units)}`;
  return {
    units,
    vars: {
      gust: amount("wind", STRONG_GUST_THRESHOLD_KMH),
      wet: amount("precipitation", RAIN_THRESHOLD_MM),
      scale: amount("precipitation", MIN_SCALE_MM),
      rain_unit: unitLabel("precipitation", units),
      temp_unit: unitLabel("temperature", units),
      wind_unit: unitLabel("wind", units),
    },
  };
}

/**
 * Build the list of weather icons that the sky explanation names.
 *
 * @returns {HTMLElement} List with an icon, a name and a description per sky condition.
 */
function skyIconList() {
  const list = node("ul", "guide-icons");
  for (const [key, icon] of SKY_ICONS) {
    const entry = node("li", "guide-icon");
    const glyph = node("span", "guide-icon-svg");
    glyph.append(icon());
    const info = node("span", "guide-icon-info");
    info.append(node("strong", "guide-icon-name", t(`about.guide_icon_${key}_title`)), node("span", "guide-icon-text", t(`about.guide_icon_${key}_desc`)));
    entry.append(glyph, info);
    list.append(entry);
  }
  return list;
}

/**
 * Build the numbered sample card, hidden from assistive technology because the FAQ items carry the same information.
 *
 * @returns {HTMLElement} The sample with its summary, chart, place, update time and badges.
 */
function sampleCard() {
  const sample = node("div", "guide-sample");
  sample.id = "guide-sample";
  sample.setAttribute("aria-hidden", "true");
  const card = node("div", "forecast-card");
  guide.summary = node("p", "forecast-summary");
  guide.summary.id = "guide-summary";
  guide.chart = node("ol", "forecast-chart");
  guide.chart.id = "guide-chart";
  card.append(guide.summary, guide.chart);
  guide.place = node("p", "forecast-place guide-place");
  guide.place.id = "guide-place";
  guide.updated = node("p", "forecast-updated guide-updated");
  guide.updated.id = "guide-updated";
  const badges = GUIDE_ELEMENTS.map((_, i) => node("span", `guide-badge ${i % 2 === 0 ? "is-left" : "is-right"}`, String(i + 1)));
  sample.append(card, guide.place, guide.updated, ...badges);
  return sample;
}

/**
 * Describe the guide as a help page section: the numbered sample, then one FAQ item per element of the sample.
 *
 * The page the section ends up in must be passed to `attachGuide` right after it is built.
 *
 * @returns {{id: string, topics: string[], title: string, content: Node[], faq: {items: object[]}}} Section for `createHelpPage`.
 */
export function guideSection() {
  const { vars } = guideVars();
  guide.sample = sampleCard();
  guide.texts = GUIDE_ELEMENTS.map(([key]) => node("p", "card__text guide-item-text", t(`about.guide_${key}_desc`, vars)));
  const items = GUIDE_ELEMENTS.map(([key], i) => ({
    id: `guide-${key}`,
    question: t(`about.guide_${key}_title`),
    answer: key === "sky" ? [guide.texts[i], skyIconList()] : [guide.texts[i]],
  }));
  return {
    id: "guide",
    topics: ["guide"],
    title: t("about.guide_heading"),
    content: [t("about.guide_description"), guide.sample],
    faq: { items },
  };
}

/**
 * Render the sample card of the guide and the explanation texts in the active language and units.
 *
 * @returns {void}
 */
export function renderGuide() {
  if (!guide.sample) {
    return;
  }
  const { units, vars } = guideVars();
  const settings = { ...GUIDE_OPTIONS, units };
  GUIDE_ELEMENTS.forEach(([key], i) => {
    guide.texts[i].textContent = t(`about.guide_${key}_desc`, vars);
  });
  const hours = guideHours();
  renderSummary(guide.summary, hours, true, settings);
  renderChart(guide.chart, hours, true, settings);
  guide.place.textContent = t("about.guide_place");
  guide.updated.textContent = t("forecast.updated", { time: "10:20" });
  // A re-render replaces the hovered cells, so the next pointer move shows the explanation again.
  showSection(-1, null);
  positionBadges();
}

/**
 * Connect the guide to the help page that holds it: number the FAQ items like the badges, render the sample,
 * and keep its badges in place.
 *
 * @param {HTMLElement} root - The help page built from `guideSection`.
 * @param {string} idPrefix - The `idPrefix` the page was built with.
 * @returns {void}
 */
export function attachGuide(root, idPrefix) {
  guide.resizeObserver?.disconnect();
  guide.items = GUIDE_ELEMENTS.map(([key], i) => {
    const panel = root.querySelector(`[id="${idPrefix}-faq-guide-${key}"]`);
    const item = panel.closest("[data-help-page-faq-item]");
    item.classList.add("guide-faq");
    const badge = node("span", "guide-badge");
    badge.dataset.number = String(i + 1);
    badge.setAttribute("aria-hidden", "true");
    item.querySelector(".help-page__faq-question-text").prepend(badge);
    return item;
  });
  initHoverTips();
  renderGuide();
  // The About view starts hidden, so the badges are placed once it is shown and whenever it resizes.
  guide.resizeObserver = new ResizeObserver(positionBadges);
  guide.resizeObserver.observe(guide.sample);
}

document.addEventListener("settingschange", renderGuide);

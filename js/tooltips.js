import { createTooltip, attachLabelTooltips } from "../vendor/design/js/tooltip.js";
import { t } from "../vendor/design/js/i18n.js";

/** Buttons whose tooltip adds a description to their name. */
const DESCRIBED = "[data-i18n-tooltip], [data-runtime-tooltip]";
/** Buttons whose tooltip would only repeat their name, so it shows the name and describes nothing. */
const NAMED = "[data-label-tooltip]";

const controllers = new Map();
let labels = null;

/**
 * Attach the tooltips of the top bar and action bar buttons.
 *
 * A button with data-i18n-tooltip or data-runtime-tooltip gets a tooltip that describes it, announced by
 * assistive technology after its name. A button with data-label-tooltip shows its name on hover and focus.
 * Calling it again does nothing.
 *
 * @returns {void}
 */
export function initTooltips() {
  if (labels) {
    return;
  }
  for (const trigger of document.querySelectorAll(DESCRIBED)) {
    controllers.set(trigger, createTooltip(document, { trigger, text: "" }));
  }
  labels = attachLabelTooltips(document, { selector: NAMED });
  // A screen change or an install hides a button whose hovered tooltip would otherwise stay open and catch Escape.
  new MutationObserver((records) => {
    if (records.some((record) => !record.target.classList?.contains("tooltip"))) {
      closeHiddenTooltips();
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
}

/**
 * Close the tooltips of buttons that are no longer shown.
 *
 * @returns {void}
 */
function closeHiddenTooltips() {
  for (const [trigger, controller] of controllers) {
    if (controller.isOpen() && (!trigger.isConnected || trigger.getClientRects().length === 0)) {
      controller.close();
    }
  }
}

/**
 * Set the text of the tooltip that describes a button.
 *
 * @param {HTMLElement} trigger - Button with a described tooltip.
 * @param {string} text - Plain text to show and announce.
 * @returns {void}
 */
export function setTooltipText(trigger, text) {
  const controller = controllers.get(trigger);
  if (controller) {
    controller.element.textContent = text;
  }
}

/**
 * Fill the tooltips whose text comes from a dictionary key, in the active language.
 *
 * @returns {void}
 */
export function refreshTooltips() {
  for (const trigger of controllers.keys()) {
    const key = trigger.getAttribute("data-i18n-tooltip");
    if (key) {
      setTooltipText(trigger, t(key));
    }
  }
}

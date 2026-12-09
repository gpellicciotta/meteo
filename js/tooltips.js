import { createTooltip, attachLabelTooltips } from "../vendor/design/js/tooltip.js";
import { t } from "../vendor/design/js/i18n.js";

/** Buttons whose tooltip adds a description to their name. */
const DESCRIBED = "[data-i18n-tooltip], [data-runtime-tooltip]";
/** Buttons whose tooltip would only repeat their name, so it shows the name and describes nothing. */
const NAMED = "[data-label-tooltip]";

/** Smallest distance between a tooltip and the edge of the visible viewport, in pixels. */
const EDGE_GAP = 4;

const controllers = new Map();
let labels = null;

/**
 * Keep a tooltip inside the visible viewport, which excludes the space of classic scroll bars.
 *
 * The shared tooltip code clamps against window.innerWidth, which includes the scroll bar, so beside a scroll bar a
 * tooltip near the right edge would sit under it. This clamps again after every placement it makes.
 *
 * @param {HTMLElement} element - Tooltip element that the shared code places with fixed positioning.
 * @returns {void}
 */
function keepInView(element) {
  const root = document.documentElement;
  const fit = () => {
    if (element.hidden || !element.style.left) {
      return;
    }
    const box = element.getBoundingClientRect();
    // A tooltip without a layout box has nothing to clamp, and writing would only trigger this observer again.
    if (box.width === 0 || box.height === 0) {
      return;
    }
    const left = Math.max(EDGE_GAP, Math.min(box.left, root.clientWidth - box.width - EDGE_GAP));
    const top = Math.max(EDGE_GAP, Math.min(box.top, root.clientHeight - box.height - EDGE_GAP));
    if (Math.abs(left - box.left) > 0.5 && element.style.left !== `${left}px`) {
      element.style.left = `${left}px`;
    }
    if (Math.abs(top - box.top) > 0.5 && element.style.top !== `${top}px`) {
      element.style.top = `${top}px`;
    }
  };
  new MutationObserver(fit).observe(element, { attributes: true, attributeFilter: ["style"] });
}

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
    const controller = createTooltip(document, { trigger, text: "" });
    keepInView(controller.element);
    controllers.set(trigger, controller);
  }
  labels = attachLabelTooltips(document, { selector: NAMED });
  keepInView(labels.element);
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

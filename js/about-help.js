import { createHelpPage } from "../vendor/design/js/help-page.js";
import { t } from "../vendor/design/js/i18n.js";
import { setSpriteUrl } from "../vendor/design/js/icon.js";
import { attachGuide, guideSection } from "./guide.js";
import { createIcon } from "./icons.js";
import { getLang } from "./language.js";

const SPRITE_URL = "vendor/design/looks/bright/icons.svg";
const ID_PREFIX = "about";
const GLYPH_OPTIONS = { width: 16, height: 16 };
const LINK_ICON_OPTIONS = { width: 14, height: 14 };

// The topics of the page, in chip order: the topic key and the catalog key of its chip.
const TOPICS = [
  ["all", "about.topic_all"],
  ["guide", "about.guide_heading"],
  ["icons", "about.icons_heading"],
  ["sources", "about.sources_heading"],
  ["support", "about.support_heading"],
  ["releases", "about.topic_releases"],
];

// The interface icons: the catalog key, and the glyph that shows the icon, or the text of the language button.
const INTERFACE_ICONS = [
  ["location", () => createIcon("locate", GLYPH_OPTIONS), ""],
  ["search", () => createIcon("search", GLYPH_OPTIONS), ""],
  ["config", () => createIcon("settings", GLYPH_OPTIONS), ""],
  ["lang", null, "EN"],
  ["about", () => createIcon("help", GLYPH_OPTIONS), ""],
  ["install", () => createIcon("install", GLYPH_OPTIONS), ""],
];

// The services meteo reads from: the catalog key and the documentation page.
const SOURCES = [
  ["forecast", "https://open-meteo.com/en/docs"],
  ["geocoding", "https://open-meteo.com/en/docs/geocoding-api"],
  ["reverse", "https://nominatim.org/release-docs/latest/api/Reverse/"],
];

// The ways to support the project: the catalog key, the page, and the icon of the service.
const SUPPORT = [
  ["github", "https://github.com/sponsors/gpellicciotta", () => createIcon("github", GLYPH_OPTIONS)],
  ["kofi", "https://ko-fi.com/gpellicciotta", () => createIcon("coffee", GLYPH_OPTIONS)],
  ["stripe", "https://donate.stripe.com/4gM5kDdELg3t822g3j8AE00", () => createIcon("creditcard", GLYPH_OPTIONS)],
  ["paypal", "https://paypal.me/gpellicciotta", () => createIcon("paypal", GLYPH_OPTIONS)],
];

let help = null;
let version = "";
let status = { text: "", link: null };
let releases = null;

/**
 * Create a text element.
 *
 * @param {string} tag - Tag name.
 * @param {string} className - Class names.
 * @param {string} text - Text content.
 * @returns {HTMLElement} The new element.
 */
function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/**
 * Build the version line and the loading or error message that sit above the release notes.
 *
 * @returns {HTMLElement} Block with the app version badge and the status message.
 */
function versionBlock() {
  const block = document.createElement("div");
  const line = node("p", "card__text", `${t("about.version_label")} `);
  const tag = node("span", "badge", version);
  tag.id = "about-version-tag";
  line.append(tag);
  const message = node("p", "card__text", "");
  message.id = "about-changelog-status";
  message.setAttribute("role", "status");
  message.hidden = true;
  block.append(line, message);
  return block;
}

/**
 * Describe the sections of the page in the active language.
 *
 * @returns {object[]} Section definitions for `createHelpPage`.
 */
function sections() {
  return [
    guideSection(),
    {
      id: "icons",
      topics: ["icons"],
      title: t("about.icons_heading"),
      content: [t("about.icons_description")],
      faq: {
        items: INTERFACE_ICONS.map(([key]) => ({
          id: `icon-${key}`,
          question: t(`about.icon_${key}_title`),
          answer: [t(`about.icon_${key}_desc`)],
        })),
      },
    },
    {
      id: "sources",
      topics: ["sources"],
      title: t("about.sources_heading"),
      links: SOURCES.map(([key, href]) => ({
        href,
        title: t(`about.source_${key}_title`),
        text: t(`about.source_${key}_description`),
      })),
    },
    {
      id: "support",
      topics: ["support"],
      title: t("about.support_heading"),
      content: [t("about.support_description")],
      links: SUPPORT.map(([key, href]) => ({ href, title: t(`about.support_${key}`) })),
    },
    {
      id: "releases",
      topics: ["releases"],
      title: t("about.changelog_heading"),
      content: [versionBlock()],
      releaseNotes: true,
    },
  ];
}

/**
 * Put the glyph of each interface icon in front of its FAQ question.
 *
 * @param {HTMLElement} root - The help page.
 * @returns {void}
 */
function addIconGlyphs(root) {
  for (const [key, icon, text] of INTERFACE_ICONS) {
    const question = root.querySelector(`[id="${ID_PREFIX}-faq-icon-${key}"]`)
      .closest("[data-help-page-faq-item]")
      .querySelector(".help-page__faq-question-text");
    const glyph = node("span", "about-glyph", "");
    glyph.setAttribute("aria-hidden", "true");
    if (icon) {
      glyph.append(icon());
    }
    else {
      glyph.dataset.glyph = text;
    }
    question.prepend(glyph);
  }
}

/**
 * Make the link cards open in a new tab, and give them the service icon and the external link icon.
 *
 * @param {HTMLElement} root - The help page.
 * @returns {void}
 */
function decorateLinks(root) {
  const cards = [...root.querySelectorAll("a.help-page__link")];
  const icons = [...SOURCES.map(() => null), ...SUPPORT.map(([, , icon]) => icon)];
  cards.forEach((card, i) => {
    card.setAttribute("target", "_blank");
    card.setAttribute("rel", "noopener noreferrer");
    const title = card.querySelector(".card__title");
    if (icons[i]) {
      title.prepend(icons[i](), " ");
    }
    title.append(" ", createIcon("externalLink", LINK_ICON_OPTIONS));
  });
}

/**
 * Keep the one Expand All button that the shared page wires, since it toggles every FAQ item of the page.
 *
 * @param {HTMLElement} root - The help page.
 * @returns {void}
 */
function keepFirstFaqToggle(root) {
  for (const toggle of [...root.querySelectorAll("[data-help-page-faq-toggle]")].slice(1)) {
    toggle.parentElement.remove();
  }
}

/**
 * Build the About help page in the About view, replacing the previous one.
 *
 * The page is rebuilt for each language, since its texts come from the catalog. The chosen topic and search
 * text carry over; without a previous page, the topic and search text come from the address.
 *
 * @returns {object|null} The help page controller, or null when the page has no About view.
 */
export function mountAbout() {
  const container = document.getElementById("about-help");
  if (!container) {
    return null;
  }
  const route = help ? { topic: help.getTopic(), q: help.getQuery() } : undefined;
  help?.destroy();
  setSpriteUrl(SPRITE_URL);
  help = createHelpPage(document, {
    idPrefix: ID_PREFIX,
    topics: TOPICS.map(([key, label]) => ({ key, label: t(label) })),
    sections: sections(),
    route,
    labels: {
      search: t("help.search"),
      searchPlaceholder: t("help.search_placeholder"),
      clearSearch: t("help.clear_search"),
      topicGroup: t("help.topic_group"),
      noResultsTitle: t("help.no_results_title"),
      noResultsPrefix: t("help.no_results_prefix"),
      noResultsSuffix: t("help.no_results_suffix"),
      resetSearch: t("help.reset_search"),
      expandAll: t("help.expand_all"),
      collapseAll: t("help.collapse_all"),
    },
  });
  addIconGlyphs(help.element);
  decorateLinks(help.element);
  keepFirstFaqToggle(help.element);
  container.replaceChildren(help.element);
  attachGuide(help.element, ID_PREFIX);
  setAboutStatus(status.text, status.link);
  // Releases of another language would show with the wrong labels, so the changelog loads again for it.
  if (releases?.lang === getLang()) {
    setAboutReleases(releases.list, releases.options);
  }
  // Once connected, the FAQ items get their collapsible behavior and the first filter pass runs on the final page.
  help.refresh();
  return help;
}

/**
 * Return the help page that the About view shows.
 *
 * @returns {object|null} The help page controller, or null before `mountAbout` found an About view.
 */
export function getAboutHelp() {
  return help;
}

/**
 * Show the app version beside the release notes.
 *
 * @param {string} text - Version text.
 * @returns {void}
 */
export function setAboutVersion(text) {
  version = text;
  const tag = document.getElementById("about-version-tag");
  if (tag) {
    tag.textContent = text;
  }
}

/**
 * Show a message above the release notes, such as loading or an error; an empty text hides it.
 *
 * @param {string} text - Message text.
 * @param {{text: string, href: string}|null} [link] - Link shown after the message, opened in a new tab.
 * @returns {void}
 */
export function setAboutStatus(text, link = null) {
  status = { text, link };
  const message = document.getElementById("about-changelog-status");
  if (!message) {
    return;
  }
  message.textContent = text;
  if (link) {
    const anchor = node("a", "", link.text);
    anchor.href = link.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    message.append(" ", anchor);
  }
  message.hidden = text === "";
}

/**
 * Show the parsed releases in the release notes of the page, and keep them for the next rebuild in the same language.
 *
 * @param {Array<object>} list - Parsed releases, newest first.
 * @param {object} options - Options for the shared release notes component.
 * @returns {void}
 */
export function setAboutReleases(list, options) {
  releases = { list, options, lang: getLang() };
  help?.setReleases(list, options);
}

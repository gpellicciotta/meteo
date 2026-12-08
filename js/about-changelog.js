import { t } from "../vendor/design/js/i18n.js";
import { setAboutReleases, setAboutStatus, setAboutVersion } from "./about-help.js";
import { getLang } from "./language.js";

const AREA_PATTERN = /^([A-Za-z]+):\s*(.*)$/;
const STATUSES = ["released", "frozen", "in-development", "broken"];

let cache = null;

/**
 * Resolve the changelog file name for a UI language.
 *
 * @param {string} lang - Language code; English uses the untranslated file.
 * @returns {string} Relative path of the changelog to fetch.
 */
function changelogPathForLang(lang) {
  return lang && lang !== "en" ? `CHANGELOG.${lang}.md` : "CHANGELOG.md";
}

/**
 * Parse a changelog document into the release objects the shared release-notes component draws.
 *
 * Each `## ` heading starts a release: the version without its `v`, and the bracketed status text as the
 * tag. Each bullet becomes an entry; a leading `Area:` becomes the area, and its lowercase form the
 * category that the component shows as a badge. The title, rules, quotes, and loose paragraphs are dropped.
 *
 * @param {string} md - Full changelog markdown.
 * @returns {Array<{version: string, tag: string, isPreRelease: boolean, entries: Array<{area: string, category: string, text: string}>}>} Releases, newest first.
 */
export function parseChangelog(md) {
  const releases = [];
  for (const rawLine of md.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("## ")) {
      const match = line.slice(3).trim().match(/^(\S+)\s*(?:\[(.*)\])?/);
      const version = match[1].replace(/^v(?=\d)/, "");
      releases.push({ version, tag: (match[2] ?? "").trim(), isPreRelease: /-pre$/i.test(version), entries: [] });
    }
    else if (line.startsWith("- ") && releases.length > 0) {
      const content = line.slice(2).trim();
      const match = content.match(AREA_PATTERN);
      const entry = match
        ? { area: match[1], category: match[1].toLowerCase(), text: match[2] }
        : { area: "", category: "other", text: content };
      releases.at(-1).entries.push(entry);
    }
  }
  return releases;
}

/**
 * Read the current version from the first version heading in the changelog.
 *
 * @param {string} md - Full changelog markdown.
 * @returns {string} Version string, or the localized "unknown" label when no heading was found.
 */
function extractVersionFromChangelog(md) {
  const match = md.match(/^##\s+([^\s[]+)/m);
  return match ? match[1] : t("version.unknown");
}

/**
 * Build the category labels that keep the area names as written in the changelog.
 *
 * @param {Array<{entries: Array<{area: string, category: string}>}>} releases - Parsed releases.
 * @returns {Record<string, string>} Label per lowercase area key, plus the label for entries without area.
 */
function areaLabels(releases) {
  const labels = { other: t("changelog.area_other") };
  for (const release of releases) {
    for (const entry of release.entries) {
      if (entry.area) {
        labels[entry.category] = entry.area;
      }
    }
  }
  return labels;
}

/**
 * Show the parsed releases in the release notes of the About help page.
 *
 * Releases are collapsible with the newest open, show a status chip and date, and have no filter or paging,
 * because the changelog has no user-facing marker and the column is narrow.
 *
 * @param {Array<object>} releases - Parsed releases.
 * @returns {void}
 */
function showReleases(releases) {
  setAboutStatus("");
  setAboutReleases(releases, {
    showFilter: false,
    showStatus: true,
    showLatest: false,
    categoryLabels: areaLabels(releases),
    statusLabels: Object.fromEntries(STATUSES.map((status) => [status, t(`changelog.status_${status.replace("-", "_")}`)])),
    labels: {
      empty: t("changelog.empty"),
      emptyEntries: t("changelog.empty_entries"),
      noDate: t("changelog.no_date"),
      otherArea: t("changelog.area_other")
    }
  });
}

/**
 * Load and show the changelog for the active language.
 *
 * The parsed releases are cached per language. A missing translation falls back to the English
 * changelog, and a failed load shows an error with a direct file link. The version badge in the
 * release notes section is updated as well.
 *
 * @returns {Promise<void>} Resolves once the changelog or an error message is shown.
 */
export async function loadChangelog() {
  const lang = getLang();
  if (cache?.lang === lang) {
    setAboutVersion(cache.version);
    showReleases(cache.releases);
    return;
  }
  setAboutStatus(t("changelog.loading"));
  try {
    let res = await fetch(changelogPathForLang(lang));
    if (!res.ok && lang !== "en") {
      res = await fetch("CHANGELOG.md");
    }
    if (!res.ok) {
      throw new Error(`Failed to load CHANGELOG.md: ${res.status}`);
    }
    const md = await res.text();
    cache = { lang, version: extractVersionFromChangelog(md), releases: parseChangelog(md) };
    setAboutVersion(cache.version);
    showReleases(cache.releases);
  }
  catch (err) {
    console.warn("Failed to load changelog:", err);
    cache = null;
    setAboutVersion(t("version.unknown"));
    setAboutStatus(t("changelog.error"), { text: t("changelog.error_link"), href: "CHANGELOG.md" });
  }
}

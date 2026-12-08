// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const api = vi.hoisted(() => ({ searchPlaces: vi.fn(), reversePlace: vi.fn(), fetchForecast: vi.fn(), getCurrentCoordinates: vi.fn() }));

vi.mock("../js/weather-api.js", () => ({
  searchPlaces: api.searchPlaces, reversePlace: api.reversePlace, fetchForecast: api.fetchForecast,
}));
vi.mock("../js/geolocation.js", () => ({ getCurrentCoordinates: api.getCurrentCoordinates }));

// 10:20 in Brussels, inside the first hour of the forecast.
const NOW = new Date("2026-10-28T09:20:00Z");
const GENT = { id: 2797656, name: "Gent", admin1: "Flanders", country: "Belgium", latitude: 51.05, longitude: 3.71667 };
const GENT_NL = { id: 2797657, name: "Gent", admin1: "Gelderland", country: "Netherlands", latitude: 51.8, longitude: 5.7 };

/**
 * Read a repository file as UTF-8 text.
 *
 * @param {string} rel - Path relative to the repository root.
 * @returns {string} File contents.
 */
function read(rel) {
  return readFileSync(join(ROOT, rel), "utf-8");
}

/**
 * Build a parsed forecast of 13 hourly steps from 10:00 Brussels time.
 *
 * @returns {object} Forecast as returned by fetchForecast().
 */
function forecast() {
  return {
    timezone: "Europe/Brussels",
    hours: Array.from({ length: 13 }, (_, i) => ({
      time: `2026-10-28T${String(10 + i).padStart(2, "0")}:00`, label: `${10 + i}:00`, temperature: 9.6 + i / 2,
      precipitation: 0, probability: 5, windSpeed: 20, windGusts: 30, windDirection: 225, condition: { name: "rain", icon: "weather-rain" },
    })),
  };
}

/**
 * Let pending promise callbacks and timers run.
 *
 * @returns {Promise<void>} Resolves after the queued work.
 */
async function settle() {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolveTimer) => setTimeout(resolveTimer, 0));
  }
}

let forecastEl;
let focusEvents;
let listeners = [];

/**
 * Load a fresh page and forecast view, then start the view.
 *
 * @param {object} [stored] - Preferences to store before the view starts.
 * @param {string} [search] - Query string of the page address.
 * @returns {Promise<void>} Resolves once the start-up work has settled.
 */
async function start(stored = {}, search = "") {
  localStorage.setItem("meteo_preferences", JSON.stringify(stored));
  window.history.replaceState(null, "", `/${search}`);
  document.body.innerHTML = read("index.html").replace(/^[\s\S]*<body[^>]*>/, "").replace(/<script[\s\S]*?<\/script>/g, "");
  (await import("../vendor/design/js/i18n.js")).setCatalog(JSON.parse(read("data/strings.en.json")));
  forecastEl = document.getElementById("forecast");
  focusEvents = [];
  forecastEl.addEventListener("focus", () => focusEvents.push({ hidden: forecastEl.classList.contains("hidden") }));
  (await import("../js/forecast-view.js")).initForecastView();
  await settle();
}

/**
 * Tell whether the forecast region has focus.
 *
 * @returns {boolean} True when it is the active element.
 */
function regionFocused() {
  return document.activeElement === forecastEl;
}

beforeEach(() => {
  vi.resetModules();
  // Each test starts the view again, so drop the listeners that earlier starts left on the document and window.
  for (const target of [document, window]) {
    const add = target.addEventListener.bind(target);
    vi.spyOn(target, "addEventListener").mockImplementation((type, listener, options) => {
      listeners.push([target, type, listener]);
      add(type, listener, options);
    });
  }
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  api.searchPlaces.mockReset().mockResolvedValue([GENT]);
  api.reversePlace.mockReset().mockResolvedValue(null);
  api.fetchForecast.mockReset().mockImplementation(async () => forecast());
  api.getCurrentCoordinates.mockReset().mockResolvedValue({ latitude: 50.85, longitude: 4.35 });
});

afterEach(() => {
  for (const [target, type, listener] of listeners) {
    target.removeEventListener(type, listener);
  }
  listeners = [];
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/**
 * Store a saved forecast for Gent, as left by an earlier visit.
 *
 * @returns {object} Preferences to pass to start().
 */
function savedVisit() {
  const place = { kind: "place", id: GENT.id, name: GENT.name, label: "Gent, Flanders, Belgium", latitude: GENT.latitude, longitude: GENT.longitude };
  return { lastPlace: place, lastForecast: { placeKey: String(GENT.id), fetchedAt: NOW.toISOString(), forecast: forecast() } };
}

describe("focus after the user picks a place", () => {
  it("moves to the forecast region after a place is chosen from the list", async () => {
    api.searchPlaces.mockResolvedValue([GENT, GENT_NL]);
    await start();
    document.getElementById("location-input").value = "Gent";
    document.getElementById("location-form").dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(regionFocused()).toBe(false);
    document.querySelector("#place-list button").click();
    await settle();
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(regionFocused()).toBe(true);
  });

  it("moves to the forecast region after a single search result shows", async () => {
    await start();
    document.getElementById("location-input").value = "Gent";
    document.getElementById("location-form").dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(regionFocused()).toBe(true);
  });

  it("moves to the forecast region after the current location shows", async () => {
    await start();
    document.getElementById("btn-current-location").click();
    await settle();
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(regionFocused()).toBe(true);
  });

  it("moves only once the forecast has rendered", async () => {
    await start();
    document.getElementById("location-input").value = "Gent";
    document.getElementById("location-form").dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(focusEvents).toEqual([{ hidden: false }]);
  });

  it("stays put while the forecast is still loading", async () => {
    let finish;
    api.fetchForecast.mockImplementation(() => new Promise((resolveFetch) => {
      finish = () => resolveFetch(forecast());
    }));
    await start();
    document.getElementById("btn-current-location").click();
    await settle();
    expect(regionFocused()).toBe(false);
    finish();
    await settle();
    expect(regionFocused()).toBe(true);
  });

  it("stays put when the forecast fails to load", async () => {
    api.fetchForecast.mockRejectedValue(Object.assign(new Error("down"), { code: "network" }));
    await start();
    document.getElementById("btn-current-location").click();
    await settle();
    expect(forecastEl.classList.contains("hidden")).toBe(true);
    expect(regionFocused()).toBe(false);
  });

  it("stays put when a newer request supersedes the first", async () => {
    const answers = [];
    api.fetchForecast.mockImplementation(() => new Promise((resolveFetch) => answers.push(resolveFetch)));
    await start();
    document.getElementById("btn-current-location").click();
    await settle();
    document.getElementById("btn-current-location").click();
    await settle();
    answers[0](forecast());
    await settle();
    expect(regionFocused()).toBe(false);
  });
});

describe("focus stays put without a user-picked place", () => {
  it("does not move at start-up from a saved place", async () => {
    await start(savedVisit());
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(focusEvents).toEqual([]);
    expect(regionFocused()).toBe(false);
  });

  it("does not move at start-up from a ?location= search", async () => {
    await start({}, "?location=Gent");
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(regionFocused()).toBe(false);
  });

  it("does not move when the saved forecast shows offline", async () => {
    api.fetchForecast.mockRejectedValue(Object.assign(new Error("offline"), { code: "network" }));
    await start(savedVisit());
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(regionFocused()).toBe(false);
  });

  it("does not move on a background refresh", async () => {
    await start(savedVisit());
    vi.setSystemTime(new Date(NOW.getTime() + 20 * 60 * 1000));
    api.fetchForecast.mockClear();
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(api.fetchForecast).toHaveBeenCalledTimes(1);
    expect(regionFocused()).toBe(false);
  });

  it("does not move on a language or settings change", async () => {
    await start(savedVisit());
    document.dispatchEvent(new Event("languagechange"));
    document.dispatchEvent(new Event("settingschange"));
    await settle();
    expect(forecastEl.classList.contains("hidden")).toBe(false);
    expect(regionFocused()).toBe(false);
  });

  it("does not take focus back after the user moves on", async () => {
    await start();
    document.getElementById("btn-current-location").click();
    await settle();
    document.getElementById("location-input").focus();
    document.dispatchEvent(new Event("settingschange"));
    document.dispatchEvent(new Event("languagechange"));
    await settle();
    expect(document.activeElement).toBe(document.getElementById("location-input"));
  });
});

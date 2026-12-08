/* Move the theme out of the meteo_preferences blob into meteo.theme, where the shared theme-boot.js reads it.
   Runs once per browser before theme-boot.js, so existing users keep their choice. Never throws. */
(function () {
  try {
    var raw = localStorage.getItem("meteo_preferences");
    if (!raw) {
      return;
    }
    var prefs = JSON.parse(raw);
    if (!prefs || typeof prefs !== "object" || !("theme" in prefs)) {
      return;
    }
    var theme = typeof prefs.theme === "string" ? prefs.theme.trim().toLowerCase() : "";
    if ((theme === "light" || theme === "dark" || theme === "system") && localStorage.getItem("meteo.theme") === null) {
      localStorage.setItem("meteo.theme", theme);
    }
    delete prefs.theme;
    localStorage.setItem("meteo_preferences", JSON.stringify(prefs));
  }
  catch (e) {
    // Storage may be blocked or hold unreadable preferences; the app falls back to the system theme.
  }
})();

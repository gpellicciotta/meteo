/* Apply the ?theme= override and the accent before first paint; runs after the shared theme-boot.js.
   ?theme= wins over the stored theme for this visit only. The accent comes from ?theme-color= (or its aliases),
   else the stored themeColor preference, else blue. Never throws. */
(function () {
  try {
    var root = document.documentElement;
    var params = new URLSearchParams(window.location.search);

    var theme = (params.get("theme") || "").trim().toLowerCase();
    if (theme === "light" || theme === "dark" || theme === "system") {
      var meta = document.querySelector('meta[name="color-scheme"]');
      if (theme === "system") {
        root.removeAttribute("data-theme");
      }
      else {
        root.setAttribute("data-theme", theme);
      }
      if (meta) {
        meta.setAttribute("content", theme === "system" ? "light dark" : theme);
      }
    }

    var accents = { blue: "blue", blauw: "blue", yellow: "yellow", geel: "yellow", red: "red", rood: "red" };
    var known = function (value) {
      return typeof value === "string" && Object.prototype.hasOwnProperty.call(accents, value.trim().toLowerCase()) ? accents[value.trim().toLowerCase()] : null;
    };
    var accent = known(params.get("theme-color") || params.get("themecolor") || params.get("theme_color"));
    if (!accent) {
      try {
        accent = known((JSON.parse(localStorage.getItem("meteo_preferences")) || {}).themeColor);
      }
      catch (e2) {
        accent = null;
      }
    }
    root.setAttribute("data-accent", accent || "blue");
  }
  catch (e) {
    // Without the accent attribute the stylesheet falls back to blue.
  }
})();

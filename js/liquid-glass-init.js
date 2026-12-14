/* Real Liquid Glass is intentionally limited to the bottom navigation only. */
(() => {
  "use strict";
  const SELECTOR = "nav.mobile-dock";
  let lens = null;
  let observer = null;

  function attachDock(element) {
    if (!window.LiquidGlass || lens || !element || !element.isConnected) return;
    if (getComputedStyle(element).display === "none") return;
    try {
      lens = new LiquidGlass(document.body, {
        anchor: element,
        container: document.body,
        throttle: 180,
        refraction: 10,
        frost: 0.8,
        chroma: 0.06,
        zoom: 1.015,
        specular: 0.24,
        fresnel: 0.18,
        rim: 0.62,
        brightness: 0.015,
        saturation: 0.04,
        tint: "rgba(255,255,255,0.04)"
      });
      element.dataset.realLiquidGlass = "true";
    } catch (error) {
      console.warn("Liquid Glass dock could not be attached:", error);
    }
  }

  function start() {
    const dock = document.querySelector(SELECTOR);
    if (!dock || !window.LiquidGlass) return;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some(entry => entry.isIntersecting)) attachDock(dock);
      }, { threshold: 0.01 });
      observer.observe(dock);
    } else {
      attachDock(dock);
    }
    window.addEventListener("pagehide", () => {
      try { if (lens && typeof lens.destroy === "function") lens.destroy(); } catch (_) {}
      lens = null;
      observer?.disconnect();
    }, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

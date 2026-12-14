/* Real Liquid Glass: SVG displacement lens over live page content.
   Uses @dazecoop/liquid-glass (MIT), with visible-surface activation
   so off-screen cards do not keep expensive page copies alive. */
(() => {
  "use strict";

  const SELECTOR = ".glass-panel, .glass, .admin-card, .analytics-card";
  const active = new Map();
  let observer;

  function attachSurface(element) {
    if (!window.LiquidGlass || active.has(element) || active.size >= 8) return;
    if (!element.isConnected || element.closest("[hidden]")) return;

    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return;

    try {
      const lens = new LiquidGlass(document.body, {
        anchor: element,
        container: document.body,
        throttle: 110,
        refraction: 17,
        frost: 1.2,
        chroma: 0.12,
        zoom: 1.035,
        specular: 0.34,
        fresnel: 0.26,
        rim: 0.82,
        brightness: 0.025,
        saturation: 0.08,
        tint: "rgba(255,255,255,0.055)"
      });
      active.set(element, lens);
      element.dataset.realLiquidGlass = "true";
    } catch (error) {
      console.warn("Liquid Glass could not be attached:", error);
    }
  }

  function detachSurface(element) {
    const lens = active.get(element);
    if (!lens) return;
    try { lens.destroy(); } catch (error) {
      console.warn("Liquid Glass cleanup failed:", error);
    }
    active.delete(element);
    delete element.dataset.realLiquidGlass;
  }

  function scan(root) {
    if (root instanceof Element && root.matches(SELECTOR)) observer.observe(root);
    if (root.querySelectorAll) root.querySelectorAll(SELECTOR).forEach((element) => observer.observe(element));
  }

  function start() {
    if (!window.LiquidGlass || !("IntersectionObserver" in window)) return;

    observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) attachSurface(target);
        else detachSurface(target);
      });
    }, { rootMargin: "90px 0px", threshold: 0.01 });

    scan(document);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node);
        });
      });
      // Drop detached elements and free their lens resources.
      for (const element of active.keys()) {
        if (!element.isConnected) detachSurface(element);
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("pagehide", () => {
      for (const element of [...active.keys()]) detachSurface(element);
      observer.disconnect();
      mutations.disconnect();
    }, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

(function exposeSolarEphemerisLoader(global) {
  "use strict";

  // The two authoritative Solar System datasets (JPL Horizons DE441 2025–2028, ~25 MB, and the
  // long-horizon DE441 + N-body reconstruction, ~13 MB) used to be parser-blocking <script> tags,
  // so the whole Observatory waited for ~38 MB before anything after them ran. Only Deep Space and
  // its temporal engines read them, so they now load the first time Deep Space opens.
  // Same files, same ?v= tokens, same bytes: loading moved, data did not.
  const SCRIPTS = Object.freeze([
    "./data/solar-system/normalized/major-bodies-horizons-de441.js?v=ss-02b",
    "./data/solar-system/normalized/major-bodies-long-horizon.js?v=pcs-ss-lh-2026-08",
  ]);
  let pending = null;

  function loaded() {
    return Boolean(global.PCSSolarSystemMajorBodyDataset && global.PCSSolarSystemLongHorizonDataset);
  }
  function inject(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => { script.remove(); reject(new Error(`Ephemeris dataset failed to load: ${src}`)); };
      document.head.append(script);
    });
  }
  // Long-horizon first: the DE441 ephemeris module consults it when choosing a provider.
  function attach() {
    global.PCSSolarSystemLongHorizon?.attachDataset?.();
    global.PCSDeepSpaceEphemeris?.attachDatasets?.();
  }
  function load() {
    if (loaded()) { attach(); return Promise.resolve(true); }
    if (!pending) {
      pending = Promise.all(SCRIPTS.map(inject))
        .then(() => { attach(); return true; })
        .catch((error) => { pending = null; throw error; });
    }
    return pending;
  }

  global.PCSSolarEphemerisData = Object.freeze({ SCRIPTS, load, loaded });
})(window);

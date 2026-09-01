(function exposeCompactTransientLayer(global) {
  "use strict";

  const COLORS = Object.freeze({
    PULSAR: "#66d9ff",
    MAGNETAR: "#b388ff",
    X_RAY_BINARY: "#ffd166",
    SUPERNOVA: "#ff6b6b",
    GRB: "#ff9f43",
    FRB: "#55efc4",
  });

  const SHELLS = Object.freeze({
    MILKY_WAY: { radius: 30, unit: "kpc", domain: "milky-way" },
    GALACTIC_CENTER: { radius: 12, unit: "kpc", domain: "milky-way" },
    MAGELLANIC_SYSTEM: { radius: 100, unit: "kpc", domain: "milky-way" },
    LOCAL_GROUP: { radius: 1600, unit: "kpc", domain: "local-group" },
    NEARBY_GALAXY_GROUPS: { radius: 15, unit: "mpc", domain: "nearby-groups" },
    VIRGO_CLUSTER: { radius: 25, unit: "mpc", domain: "virgo" },
    LANIAKEA: { radius: 120, unit: "mpc", domain: "laniakea" },
    LOCAL_COSMIC_WEB: { radius: 500, unit: "mpc", domain: "local-cosmic-web" },
    COSMIC_WEB: { radius: 1800, unit: "mpc", domain: "cosmic-web" },
    OBSERVABLE_UNIVERSE: { radius: 14165, unit: "mpc", domain: "observable-universe" },
  });

  function deterministicSample(records, maximum) {
    if (records.length <= maximum) return records;
    const stride = Math.ceil(records.length / maximum);
    return records.filter((_, index) => index % stride === 0).slice(0, maximum);
  }

  function shellRadius(scaleId, mode, phase3, phase4) {
    const shell = SHELLS[scaleId];
    if (!shell) return null;
    return shell.unit === "kpc"
      ? phase3.sceneRadiusKpc(shell.radius, mode, shell.domain)
      : phase4.sceneRadiusMpc(shell.radius, mode, shell.domain);
  }

  function directionalPosition(record, radius, phase4) {
    if (!Number.isFinite(record?.raDeg) || !Number.isFinite(record?.decDeg) || !Number.isFinite(radius)) return null;
    return phase4.sphericalToCartesian(record.raDeg, record.decDeg, radius);
  }

  class CompactTransientLayer {
    constructor(viewer, phase3 = global.PCSPhase3Coordinates, phase4 = global.PCSPhase4Coordinates) {
      this.viewer = viewer;
      this.phase3 = phase3;
      this.phase4 = phase4;
      this.points = null;
      this.stats = { sourceRecords: 0, positionedRecords: 0, renderedRecords: 0, classes: [] };
    }

    load(entries, { scaleId, mode = "exhibition", mobile = false } = {}) {
      this.unload();
      const radius = shellRadius(scaleId, mode, this.phase3, this.phase4);
      if (!Number.isFinite(radius)) return this.debug();
      const positioned = entries.filter(entry => directionalPosition(entry.record, radius, this.phase4));
      const maximum = mobile ? 1800 : 9000;
      const sampled = deterministicSample(positioned, maximum);
      this.points = this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());
      for (const entry of sampled) {
        const position = directionalPosition(entry.record, radius, this.phase4);
        const color = Cesium.Color.fromCssColorString(COLORS[entry.classId] || "#c7d2fe");
        this.points.add({
          position: new Cesium.Cartesian3(...position),
          pixelSize: entry.classId === "MAGNETAR" ? 6 : 4,
          color: color.withAlpha(0.9),
          outlineColor: Cesium.Color.BLACK.withAlpha(0.8),
          outlineWidth: 1,
          id: { routingObject: entry.record, routingClassId: entry.classId, placement: "ANGULAR_SKY_DIRECTION" },
        });
      }
      this.stats = {
        sourceRecords: entries.length,
        positionedRecords: positioned.length,
        renderedRecords: sampled.length,
        classes: [...new Set(sampled.map(entry => entry.classId))],
        placement: "OBSERVER_CENTERED_ANGULAR_SKY",
        exactDistanceImplied: false,
        sampled: sampled.length < positioned.length,
      };
      this.viewer.scene.requestRender();
      return this.debug();
    }

    unload() {
      if (this.points && !this.points.isDestroyed?.()) this.viewer.scene.primitives.remove(this.points);
      this.points = null;
      this.stats = { sourceRecords: 0, positionedRecords: 0, renderedRecords: 0, classes: [] };
      this.viewer?.scene?.requestRender?.();
    }

    dispose() { this.unload(); }
    debug() { return { active: Boolean(this.points), ...this.stats }; }
  }

  global.PCSCompactTransientLayer = Object.freeze({ CompactTransientLayer, COLORS, SHELLS, deterministicSample, shellRadius, directionalPosition });
})(typeof window === "undefined" ? globalThis : window);

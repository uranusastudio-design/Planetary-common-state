(function exposeCompactTransientLayer(global) {
  "use strict";

  const COLORS = Object.freeze({
    NEUTRON_STAR: "#8be9fd",
    PULSAR: "#66d9ff",
    MAGNETAR: "#b388ff",
    X_RAY_BINARY: "#ffd166",
    SUPERNOVA: "#ff6b6b",
    GRB: "#ff9f43",
    FRB: "#55efc4",
  });

  const Spatial=global.PCSCompactObjectSpatial;

  function deterministicSample(records, maximum) {
    if (records.length <= maximum) return records;
    const stride = Math.ceil(records.length / maximum);
    return records.filter((_, index) => index % stride === 0).slice(0, maximum);
  }

  class CompactTransientLayer {
    constructor(viewer, phase3 = global.PCSPhase3Coordinates, phase4 = global.PCSPhase4Coordinates) {
      this.viewer = viewer;
      this.phase3 = phase3;
      this.phase4 = phase4;
      this.points = null;
      this.angularGuides = null;
      this.stats = { sourceRecords: 0, positionedRecords: 0, renderedRecords: 0, classes: [] };
    }

    load(entries, { scaleId, mode = "exhibition", mobile = false, positionMode = Spatial.MODES.PHYSICAL } = {}) {
      this.unload();
      const canonical=Spatial.canonicalize(entries),selected=Spatial.select(canonical.entries,{scaleId,positionMode}),positionFor=entry=>positionMode===Spatial.MODES.PHYSICAL?Spatial.physicalPosition(entry.record,this.phase3,mode):Spatial.angularPosition(entry.record,this.phase3,mode);
      const positioned = selected.map(entry=>({entry,spatial:positionFor(entry)})).filter(item=>item.spatial);
      const maximum = mobile ? 1800 : 9000;
      const sampled = deterministicSample(positioned, maximum);
      this.points = this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());
      for (const item of sampled) {
        const {entry,spatial}=item,position=spatial.displayCartesian;
        const color = Cesium.Color.fromCssColorString(COLORS[entry.classId] || "#c7d2fe");
        this.points.add({
          position: new Cesium.Cartesian3(...position),
          pixelSize: positionMode===Spatial.MODES.ANGULAR?(entry.classId === "MAGNETAR" ? 7 : 5):(entry.classId === "MAGNETAR" ? 6 : 4),
          color: color.withAlpha(positionMode===Spatial.MODES.ANGULAR?.7:.95),
          outlineColor: positionMode===Spatial.MODES.ANGULAR?Cesium.Color.WHITE.withAlpha(.85):Cesium.Color.BLACK.withAlpha(0.8),
          outlineWidth: positionMode===Spatial.MODES.ANGULAR?2:1,
          id: { routingObject: Object.freeze({...entry.record,_pcsRenderedSpatial:spatial}), routingClassId: entry.classId, placement: positionMode },
        });
      }
      if(positionMode===Spatial.MODES.ANGULAR)this.addAngularGuides(mode);
      this.stats = {
        sourceRecords: canonical.sourceRecords,
        canonicalObjects: canonical.canonicalObjects,
        duplicatesSuppressed: canonical.duplicatesSuppressed,
        selectedRecords:selected.length,
        positionedRecords: positioned.length,
        renderedRecords: sampled.length,
        excludedFromWhere:positionMode===Spatial.MODES.PHYSICAL?canonical.entries.length-selected.length:0,
        classes: [...new Set(sampled.map(item => item.entry.classId))],
        placement: positionMode,
        observer:positionMode===Spatial.MODES.ANGULAR?"SUN":null,
        distanceApplied:positionMode===Spatial.MODES.PHYSICAL,
        sampled: sampled.length < positioned.length,
      };
      this.viewer.scene.requestRender();
      return this.debug();
    }

    addAngularGuides(mode){const center=this.phase3.scenePosition(this.phase3.FRAME.sun,mode,"milky-way"),radius=this.phase3.sceneRadiusKpc(4,mode,"milky-way");this.angularGuides=this.viewer.scene.primitives.add(new Cesium.PolylineCollection());for(const plane of ["xy","xz","yz"]){const positions=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,c=Math.cos(a)*radius,s=Math.sin(a)*radius,p=plane==="xy"?[c,s,0]:plane==="xz"?[c,0,s]:[0,c,s];positions.push(new Cesium.Cartesian3(center[0]+p[0],center[1]+p[1],center[2]+p[2]));}this.angularGuides.add({positions,width:1,material:Cesium.Material.fromType("Color",{color:Cesium.Color.WHITE.withAlpha(.18)})});}}

    unload() {
      if (this.points && !this.points.isDestroyed?.()) this.viewer.scene.primitives.remove(this.points);
      if (this.angularGuides && !this.angularGuides.isDestroyed?.()) this.viewer.scene.primitives.remove(this.angularGuides);
      this.points = null;
      this.angularGuides = null;
      this.stats = { sourceRecords: 0, positionedRecords: 0, renderedRecords: 0, classes: [] };
      this.viewer?.scene?.requestRender?.();
    }

    dispose() { this.unload(); }
    debug() { return { active: Boolean(this.points), ...this.stats }; }
  }

  global.PCSCompactTransientLayer = Object.freeze({ CompactTransientLayer, COLORS, deterministicSample });
})(typeof window === "undefined" ? globalThis : window);

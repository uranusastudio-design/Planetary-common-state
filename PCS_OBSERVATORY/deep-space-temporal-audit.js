(function exposeDeepSpaceTemporalAudit(global) {
  "use strict";
  const bodyRegistry=global.PCSDeepSpaceRegistry?.BODY_REGISTRY || {};
  const solar=Object.values(bodyRegistry).map(body=>Object.freeze({
    objectProduct:body.name, source:body.ephemerisSource, coordinateFrame:body.coordinateFrame,
    position:"Authoritative Horizons vector inside promoted coverage", velocity:"Available in promoted state vectors",
    observationEpoch:null, catalogEpoch:"Requested Horizons ephemeris epoch", timeStandard:"TDB (UTC display)",
    distance:"Derived from vector", lightTravelTime:"Derivable against a supported observer",
    currentTimeSemantics:"Geometric ephemeris state", readiness:"4D_READY"
  }));
  const families=[
    ["Dwarf planets / SBDB small bodies","JPL SBDB orbital elements","Heliocentric ecliptic J2000","Orbital state","Element rates/model","solution epoch","element epoch","TDB","Derived","Derivable only with observer state","Model state at requested epoch","4D_READY"],
    ["Interstellar objects","NASA/JPL Horizons cached vectors","ICRF / ecliptic J2000","Horizons vector","Horizons velocity","retrieval-specific","vector epoch","TDB","Derived","Derivable only with observer state","Observed arc + historical/ephemeris segments","4D_READY"],
    ["Nearby stars / Gaia GCNS","Gaia EDR3 GCNS","Heliocentric Galactic Cartesian","3D where parallax supports it","Proper motion; radial velocity nullable","Gaia observing interval","J2016.0","TCB catalog convention","Catalog-derived","Past-light travel derivable only from supported distance","Past-light-cone catalog observation","POSITION_ONLY"],
    ["Milky Way observed catalog layers","Gaia / HMSFR source catalogs","Galactocentric PCS frame","Catalog/reconstructed","Partial","source-specific","source-specific","source-specific","Source-specific","Not uniformly supported","Mixed observation and reconstruction","EPOCH_UNKNOWN"],
    ["Milky Way reconstructed/model layers","PCS documented dynamical reconstruction","Galactocentric PCS frame","Reconstructed/model coordinates","Explicit model only","not observation","model reference epoch","model time","Model coordinate","Not applicable","Dynamical reconstruction, not observed future","STATIC_RECONSTRUCTION"],
    ["Local Group","Frozen canonical catalog sources","PCS Local Group Cartesian","Catalog coordinates","Partial/null","source-specific","source-specific","source-specific","Available for most members","Past-light travel only where distance exists","Past-light-cone catalog","POSITION_ONLY"],
    ["Nearby galaxy groups","Frozen group/member catalogs","Supergalactic Cartesian","Group and partial member coordinates","Partial radial velocity","source-specific","source-specific","source-specific","Group centres; partial members","Past-light travel only where distance exists","Past-light-cone catalog","POSITION_ONLY"],
    ["Virgo Cluster","Frozen member catalog","Catalog sky/redshift frame","Angular/redshift distribution","Radial velocity available","source-specific","source-specific","source-specific","No individual distance","Not derivable per member","Past-light-cone angular/redshift catalog","ANGULAR_ONLY"],
    ["Laniakea / Local Cosmic Web","CF2/CF4 reconstructions","Supergalactic Cartesian","Reconstructed positions","Peculiar velocity where supplied","survey/source-specific","reconstruction epoch not uniform","source-specific","Reconstruction-derived","Not a signal-arrival product","Static reconstruction unless explicit model used","STATIC_RECONSTRUCTION"],
    ["Cosmic Web","Frozen catalog/density/filament/ZOBOV products","Survey/comoving frames","Catalog and derived geometry","Not a temporal propagation field","survey-specific","product-specific","source-specific","Redshift/distance dependent","Past-light-cone survey semantics","Past-light-cone / static derived products","TIME_NOT_APPLICABLE"],
    ["Observable Universe / Planck","Planck and survey products","Sky / HEALPix / spectral domain","Angular maps or spectra","Not object velocity","mission/survey-specific","product-specific","mission-specific","Not spatial distance for spectra","Not applicable","Past-light-cone map, frequency map, component map, or spectrum","TIME_NOT_APPLICABLE"]
  ].map(values=>Object.freeze(Object.fromEntries(["objectProduct","source","coordinateFrame","position","velocity","observationEpoch","catalogEpoch","timeStandard","distance","lightTravelTime","currentTimeSemantics","readiness"].map((key,index)=>[key,values[index]]))));
  global.PCSDeepSpaceTemporalAudit=Object.freeze({ version:"phase-1", generatedFrom:"Existing frozen/source registries; no source coordinate mutation", records:Object.freeze([...solar,...families]) });
})(window);

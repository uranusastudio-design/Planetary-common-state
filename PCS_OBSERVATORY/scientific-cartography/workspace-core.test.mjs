import test from "node:test";
import assert from "node:assert/strict";
import {SUPPORTED_CONTEXTS,productMatches,readBridgeContext,trackAReturnHref} from "./workspace-core.mjs";

test("bridge preserves a compatible Halley context",()=>{
  const context=readBridgeContext("?object=sbdb%3A1000036&frame=HELIOCENTRIC_ECLIPTIC_J2000&epoch=2026-09-07T00%3A00%3A00.000Z&source=NASA%2FJPL%20SBDB");
  assert.equal(context.state,"COMPATIBLE");
  assert.equal(context.supported.productId,"pcs-cartography:composite:halley-showers:phase-1");
  assert.match(trackAReturnHref(context),/cartographyReturn=1/);
  assert.match(trackAReturnHref(context),/object=sbdb%3A1000036/);
});

test("bridge rejects unsupported objects and incompatible frames without fabricating a view",()=>{
  assert.equal(readBridgeContext("?object=unknown%3A1").state,"NO_COMPATIBLE_LAYER");
  assert.equal(readBridgeContext("?object=sbdb%3A1000036&frame=ICRF_J2000").state,"CONTEXT_MISMATCH");
});

test("external return URLs are not accepted",()=>{
  assert.equal(readBridgeContext("?return=https%3A%2F%2Fexample.com").returnHref,"../");
});

test("Hale-Bopp uses its existing canonical identity and fail-closed source contract",()=>{
  const context=readBridgeContext("?object=sbdb%3A1000132&frame=HELIOCENTRIC_ECLIPTIC_J2000&epoch=2026-09-07T00%3A00%3A00.000Z&source=NASA%2FJPL%20SBDB&context=solar");
  assert.equal(context.state,"COMPATIBLE");
  assert.equal(context.supported.productId,"pcs-cartography:c-1995-o1-hale-bopp:solar-system-context:sequence-32:v1");
  assert.match(trackAReturnHref(context),/object=sbdb%3A1000132/);
  assert.equal(readBridgeContext("?object=sbdb%3A1000132&frame=ICRS").state,"CONTEXT_MISMATCH");
});

test("registry filters keep source, type, fidelity, scale and object independent",()=>{
  const product={...SUPPORTED_CONTEXTS["sbdb:1000036"],objectId:"sbdb:1000036",productType:"COMPOSITE_SCIENTIFIC_MAP",scientificFidelity:"OBSERVATION-DERIVED",physicalScale:"SOLAR_SYSTEM",sourceDatasets:["NASA/JPL SBDB","IMO 2026"]};
  assert.equal(productMatches(product,{object:"sbdb:1000036",source:"IMO 2026",type:"COMPOSITE_SCIENTIFIC_MAP",fidelity:"OBSERVATION-DERIVED",scale:"SOLAR_SYSTEM"}),true);
  assert.equal(productMatches(product,{source:"Cosmicflows-4"}),false);
});

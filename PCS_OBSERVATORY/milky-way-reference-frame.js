(function exposeMilkyWayReferenceFrame(global){
  "use strict";
  const Coordinates=global.PCSPhase3Coordinates;
  if(!Coordinates)return;
  const FRAME_ID="pcs-milky-way-display-frame-v1",SCIENTIFIC_FRAME_ID=Coordinates.FRAME.id;
  const finiteVector=value=>Array.isArray(value)&&value.length===3&&value.every(item=>Number.isFinite(Number(item)));
  const immutableVector=value=>Object.freeze(Array.from(value,Number));
  function scientificPosition(record){const value=record?.scientificGalactocentric||record?.galactocentricCartesianKpc||record?.position;return finiteVector(value)?immutableVector(value):null;}
  function worldPosition(scientificGalactocentric,mode="exhibition",domain="milky-way"){return finiteVector(scientificGalactocentric)?immutableVector(Coordinates.scenePosition(scientificGalactocentric,mode,domain)):null;}
  function resetCameraTransform(viewer){if(!viewer?.camera||!global.Cesium?.Matrix4?.IDENTITY)return false;viewer.camera.lookAtTransform(global.Cesium.Matrix4.IDENTITY);return true;}
  function applyCollectionFrame(collection){if(collection&&"modelMatrix" in collection&&global.Cesium?.Matrix4?.IDENTITY)collection.modelMatrix=global.Cesium.Matrix4.clone(global.Cesium.Matrix4.IDENTITY,collection.modelMatrix);return collection;}
  function pairwiseDistances(records){const positions=records.map(record=>({id:record.id||record.sourceId||record.canonicalName,position:scientificPosition(record)})).filter(item=>item.position),values={};for(let left=0;left<positions.length;left+=1)for(let right=left+1;right<positions.length;right+=1){const a=positions[left],b=positions[right];values[`${a.id}::${b.id}`]=Math.hypot(a.position[0]-b.position[0],a.position[1]-b.position[1],a.position[2]-b.position[2]);}return Object.freeze(values);}
  global.PCSMilkyWayReferenceFrame=Object.freeze({FRAME_ID,SCIENTIFIC_FRAME_ID,scientificPosition,worldPosition,resetCameraTransform,applyCollectionFrame,pairwiseDistances});
})(typeof window==="undefined"?globalThis:window);

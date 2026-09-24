import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const manager=fs.readFileSync(path.join(root,'deep-space.js'),'utf8');
const bundle=JSON.parse(fs.readFileSync(path.join(root,'assets/deep-space/phase-4d/cosmic-web.json'),'utf8'));

test('normal Cosmic Web camera applies authoritative large-scale clipping before flight',()=>{
 const body=manager.match(/function setCosmicWebCamera\(\)\{([^}]+)\}/)?.[1]||'';
 assert.match(body,/sceneRadiusMpc\(1800,mode,"cosmic-web"\)/);
 assert.match(body,/setLargeScaleClip\(distance\)/);
 assert.ok(body.indexOf('setLargeScaleClip(distance)')<body.indexOf('viewer.camera.flyTo'),'clip range must be active before the first meaningful flight frame');
 assert.match(manager,/function setLargeScaleClip\(distance\)\{viewer\.camera\.frustum\.near=Math\.max\(1,distance\/100000\);viewer\.camera\.frustum\.far=distance\*4;/);
});

test('science lock preserves Cosmic Web membership and filament geometry',()=>{
 assert.deepEqual(bundle.deployedCounts,{galaxyLodSample:48041,richGroupLod:2686,densityCells:18054,filaments:2306,filamentPoints:102417,voids:1228});
 assert.equal(bundle.walls?.length||0,0);
 const hash=crypto.createHash('sha256').update(JSON.stringify(bundle.filaments)).digest('hex');
 assert.equal(hash,'c057c74f36c8089bdbfcde643d5c3a5c3c5c7b1869a80bc1d76140cf84573cb0');
});

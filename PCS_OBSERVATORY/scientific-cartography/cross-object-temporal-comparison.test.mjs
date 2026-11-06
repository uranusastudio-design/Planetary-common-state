import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARISON_STATUS,comparePair,compareSelection,validateContract} from './cross-object-temporal-comparison-engine.mjs';
const base={productId:'a',canonicalObjectId:'object:a',quantity:'flux',units:'e-/s',measurementDefinition:'same',timeCoordinate:'BJD',timeSystem:'TDB',sampling:'long cadence',source:'MAST',provenanceHash:'a',dataLevel:'SOURCE_MEASUREMENT'};
test('requires every traceability field',()=>{const bad={...base};delete bad.timeSystem;assert.deepEqual(validateContract(bad).missing,['timeSystem']);assert.equal(compareSelection([base,bad]).status,COMPARISON_STATUS.INSUFFICIENT);});
test('same contract is comparable',()=>assert.equal(comparePair(base,{...base,productId:'b',canonicalObjectId:'object:b',provenanceHash:'b'}).status,COMPARISON_STATUS.LIMITED));
test('quantity units measurement and time mismatches are non-comparable',()=>{for(const change of [{quantity:'position'},{units:'AU'},{measurementDefinition:'different'},{timeCoordinate:'epoch'},{timeSystem:'UTC'}])assert.equal(comparePair(base,{...base,...change,productId:'b'}).status,COMPARISON_STATUS.NOT);});
test('sampling never authorizes resampling',()=>{const result=comparePair(base,{...base,productId:'b',sampling:'daily'});assert.equal(result.status,COMPARISON_STATUS.LIMITED);assert.match(result.limitations.join(' '),/sampling differs/);});
test('selection produces every pair and conservative aggregate',()=>{const result=compareSelection([base,{...base,productId:'b',canonicalObjectId:'object:b'},{...base,productId:'c',quantity:'position'}]);assert.equal(result.pairs.length,3);assert.equal(result.status,COMPARISON_STATUS.NOT);assert.match(result.prohibitions.join(' '),/No interpolation/);});

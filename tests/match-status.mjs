import assert from 'node:assert/strict';
import {test} from 'node:test';
import {matchMarkers} from '../dist/beint/match-status.js';

test('appearance markers distinguish a zero-point appearance, an unused player and missing data',()=>{
  const player={phase:'finished',points:0};
  assert.deepEqual(matchMarkers({...player,games:1}),['played']);
  assert.deepEqual(matchMarkers({...player,games:0}),['unused']);
  assert.deepEqual(matchMarkers({...player,games:null}),['finished']);
  assert.deepEqual(matchMarkers({phase:'unknown',games:null}),['unknown']);
});

test('a live fixture tells us whether the club is playing, even for an unused substitute',()=>{
  assert.deepEqual(matchMarkers({phase:'playing',games:1}),['playing','played']);
  assert.deepEqual(matchMarkers({phase:'playing',games:0,squadStatus:'bench'}),['playing']);
});

test('a future fixture can coexist with a previous appearance in a double gameweek',()=>{
  const player={phase:'upcoming',games:1};
  assert.deepEqual(matchMarkers({...player,hasStartedFixture:false}),['upcoming']);
  assert.deepEqual(matchMarkers({...player,hasStartedFixture:true}),['upcoming','played']);
  assert.deepEqual(matchMarkers({...player,games:0,hasStartedFixture:true}),['upcoming']);
  assert.deepEqual(matchMarkers({...player,games:0,placeholderReason:'noMinutes'}),['upcoming']);
});

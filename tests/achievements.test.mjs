import test from 'node:test';
import assert from 'node:assert/strict';
import { observe } from '../src/lib/achievements.ts';

function tracker() {
  let last = { seen: [] };
  return (solved, states = [], target = 100, imported = false) => {
    const phases = [{id: 1, milestones: states.map(done => ({done}))}];
    const result = observe({
      leetcode: { username: 'test', solved }, goals: { leetcodeTarget: target },
      phases: imported ? [] : phases
    }, imported ? [{id: 'other', phases}] : [], last);
    last = result.history;
    return result.wins.map(win => win.number);
  };
}

test('crossings survive sync gaps and do not repeat on stale counts or edits', () => {
  const track = tracker();
  assert.deepEqual(track(99), []);
  assert.deepEqual(track(null), []);
  assert.deepEqual(track(102), ['100']);
  assert.deepEqual(track(99), []);
  assert.deepEqual(track(100), []);
  assert.deepEqual(track(100, [], 90), []);
  assert.deepEqual(track(100, [], 120), []);
  assert.deepEqual(track(120, [], 120), ['120']);
});

for (const imported of [true, false]) {
  test('only a whole phase triggers once, imported=' + imported, () => {
    const track = tracker();
    const check = states => track(90, states, 100, imported);
    assert.deepEqual(check([]), []);
    assert.deepEqual(check([false,false]), []);
    assert.deepEqual(check([true,false]), []);
    assert.deepEqual(check([true,true]), ['M1']);
    assert.deepEqual(check([true,false]), []);
    assert.deepEqual(check([true,true]), []);
    assert.deepEqual(tracker()(90,[true,true],100,imported), []);
  });
}

test('queues simultaneous wins and catches an offline target on unlock', () => {
  assert.deepEqual(tracker()(100), ['100']);
  const track = tracker();
  track(99,[false]);
  assert.deepEqual(track(100,[true]), ['100','M1']);
});

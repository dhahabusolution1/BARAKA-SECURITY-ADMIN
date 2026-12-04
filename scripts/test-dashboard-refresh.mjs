import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { createDashboardRefresh } from '../src/lib/dashboardRefresh.ts';

test('bursts are grouped and events during an ongoing fetch trigger another fetch', async () => {
  let count = 0;
  let finishFirst;
  let started;
  let finished;
  const firstStarted = new Promise(resolve => { started = resolve; });
  const secondFinished = new Promise(resolve => { finished = resolve; });
  const queue = createDashboardRefresh(async () => {
    count++;
    if (count === 1) {
      started();
      await new Promise(resolve => { finishFirst = resolve; });
    } else finished();
  }, 0);
  try {
    queue.request(); queue.request(); queue.request();
    await firstStarted;
    assert.equal(count, 1);
    queue.request(); queue.request();
    assert.equal(count, 1);
    finishFirst();
    await secondFinished;
    assert.equal(count, 2);
  } finally { queue.dispose(); }
});

test('dispose cancels pending work', async () => {
  let count = 0;
  const queue = createDashboardRefresh(async () => { count++; }, 0);
  queue.request(); queue.dispose(); queue.request();
  await wait(20);
  assert.equal(count, 0);
});

test('a failed refresh does not prevent future refreshes', async () => {
  let count = 0;
  let first;
  let second;
  const failed = new Promise(resolve => { first = resolve; });
  const recovered = new Promise(resolve => { second = resolve; });
  const queue = createDashboardRefresh(async () => {
    count++;
    if (count === 1) { first(); throw new Error('offline'); }
    second();
  }, 0);
  try {
    queue.request(); await failed;
    queue.request(); await recovered;
    assert.equal(count, 2);
  } finally { queue.dispose(); }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptsEvent } from './media.ts';

const src = 'https://example.invalid/a.wav';
const active = { src, currentSrc: src, paused: false, ended: false, error: null, readyState: 4 };

test('external pause and resume require the current source and matching native state', () => {
  const paused = { ...active, paused: true };
  assert.ok(acceptsEvent(paused, 'pause'));
  assert.ok(acceptsEvent(active, 'play'));
  assert.ok(!acceptsEvent(active, 'pause'));
  assert.ok(!acceptsEvent(paused, 'play'));
  for (const change of [{ ended: true }, { currentSrc: 'old' }, { error: { code: 3 } as MediaError }]) {
    assert.ok(!acceptsEvent({ ...paused, ...change }, 'pause'));
    assert.ok(!acceptsEvent({ ...active, ...change }, 'play'));
  }
});

test('AC-4: only current, ready, active audio confirms playback', () => {
  assert.ok(acceptsEvent(active, 'playing'));
  for (const change of [{ currentSrc: 'old' }, { paused: true }, { ended: true }, { readyState: 2 }]) {
    assert.ok(!acceptsEvent({ ...active, ...change }, 'playing'));
  }
});

test('AC-4/6: queued waiting, error and end events require matching media state', () => {
  const buffering = { ...active, readyState: 2 };
  const failed = { ...active, error: { code: 3 } as MediaError };
  const ended = { ...active, paused: true, ended: true };
  for (const [event, state] of [['waiting', buffering], ['error', failed], ['ended', ended]] as const) {
    assert.ok(acceptsEvent(state, event));
    assert.ok(!acceptsEvent(active, event));
    assert.ok(!acceptsEvent({ ...state, currentSrc: 'old' }, event));
    assert.ok(!acceptsEvent(state, 'playing'));
  }
  assert.ok(!acceptsEvent({ ...buffering, paused: true }, 'waiting'));
});

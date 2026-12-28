import assert from 'node:assert/strict';
import test from 'node:test';
import type { Track } from '@/types';
import { initialState, playbackError, reducer } from './playback.ts';

const tracks: Track[] = ['/a.wav', '  ', '/c.wav'].map((audioUrl, i) => ({
  id: String(i), title: `Track ${i}`, audioUrl, artist: '', cover: '', genre: '', duration: null,
}));
const ready = reducer(initialState, { type: 'loaded', tracks });
const pending = reducer(ready, { type: 'toggle' });

test('external pause cancels only the active attempt and preserves position for resume', () => {
  const active = reducer(pending, { type: 'playing', attempt: pending.attempt });
  const position = reducer(active, { type: 'time', seconds: 4 });
  const pause = { type: 'paused', attempt: active.attempt } as const;
  const paused = reducer(position, pause);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.wantsPlay, false);
  assert.ok(paused.attempt > active.attempt);
  assert.equal(reducer(paused, pause), paused);
  const resumed = reducer(paused, { type: 'toggle' });
  assert.equal(resumed.currentTime, 4);
  assert.equal(reducer(resumed, pause), resumed);
  assert.equal(reducer(resumed, { type: 'failed', attempt: active.attempt }), resumed);
});

test('natural end skips gaps; replay starts at zero while resume keeps position', () => {
  const next = reducer(pending, { type: 'ended', attempt: pending.attempt });
  assert.equal(next.index, 2);
  assert.equal(next.status, 'loading');
  const last = reducer(next, { type: 'playing', attempt: next.attempt });
  const position = reducer(last, { type: 'time', seconds: 5 });
  assert.equal(position.currentTime, 5);
  assert.equal(reducer(position, { type: 'time', seconds: NaN }), position);
  const paused = reducer(position, { type: 'toggle' });
  const resumed = reducer(paused, { type: 'toggle' });
  assert.equal(resumed.currentTime, 5);
  const end = reducer(resumed, { type: 'ended', attempt: resumed.attempt });
  assert.equal(end.status, 'paused');
  assert.equal(end.wantsPlay, false);
  const replay = reducer(end, { type: 'toggle' });
  assert.equal(replay.index, 2);
  assert.equal(replay.currentTime, 0);
  assert.equal(replay.status, 'loading');
});

test('volume clamps finite values and ignores nonfinite input', () => {
  for (const value of [Infinity, -Infinity, NaN]) {
    assert.equal(reducer(pending, { type: 'volume', value }), pending);
  }
  for (const [value, expected] of [[-1, 0], [0.5, 0.5], [2, 1]]) {
    assert.equal(reducer(pending, { type: 'volume', value }).volume, expected);
  }
});

test('motion defaults on and toggles independently of playback', () => {
  assert.equal(pending.motionEnabled, true);
  const off = reducer(pending, { type: 'toggleMotion' });
  assert.deepEqual(off, { ...pending, motionEnabled: false });
  assert.deepEqual(reducer(off, { type: 'toggleMotion' }), pending);
});

test('AC-11: buffering retains intent until confirmation or cancellation', () => {
  const attempt = pending.attempt;
  const active = reducer(pending, { type: 'playing', attempt });
  const buffering = reducer(active, { type: 'waiting', attempt });
  assert.equal(buffering.status, 'loading');
  assert.equal(buffering.wantsPlay, true);
  assert.deepEqual(reducer(buffering, { type: 'playing', attempt }), active);
  const paused = reducer(buffering, { type: 'toggle' });
  assert.equal(paused.wantsPlay, false);
  assert.equal(reducer(paused, { type: 'waiting', attempt }), paused);
});

test('AC-11: only playable selections supersede the active request', () => {
  for (const index of [-1, 1, 3, 0.5, NaN, Infinity]) {
    assert.equal(reducer(pending, { type: 'select', index }), pending);
  }
  const switched = reducer(pending, { type: 'select', index: 2 });
  assert.equal(switched.index, 2);
  assert.ok(switched.attempt > pending.attempt);
  for (const type of ['playing', 'failed'] as const) {
    assert.equal(reducer(switched, { type, attempt: pending.attempt }), switched);
  }
  assert.equal(reducer(pending, { type: 'next' }).index, 2);
  assert.equal(reducer(switched, { type: 'prev' }).index, 0);
  const missing = reducer(initialState, { type: 'loaded', tracks: [tracks[1]] });
  assert.equal(reducer(missing, { type: 'toggle' }), missing);
  const list = reducer(initialState, { type: 'loaded', tracks: tracks.slice(1) });
  assert.equal(reducer(list, { type: 'toggle' }).index, 1);
});

test('AC-11: error announces retry; only the fresh attempt confirms the same URL', () => {
  assert.equal(reducer(pending, { type: 'retryPlayback' }), pending);
  const failed = reducer(pending, { type: 'failed', attempt: pending.attempt });
  assert.equal(failed.status, 'error');
  assert.equal(failed.wantsPlay, false);
  assert.match(playbackError(failed.status)!, /playback failed.*retry/i);
  const retry = reducer(failed, { type: 'retryPlayback' });
  assert.equal(retry.tracks[retry.index], tracks[0]);
  assert.ok(retry.attempt > failed.attempt);
  assert.equal(retry.status, 'loading');
  assert.equal(playbackError(retry.status), null);
  for (const type of ['playing', 'failed'] as const) {
    assert.equal(reducer(retry, { type, attempt: failed.attempt }), retry);
  }
  const playing = reducer(retry, { type: 'playing', attempt: retry.attempt });
  assert.equal(playing.status, 'playing');
  assert.equal(reducer(playing, { type: 'retryPlayback' }), playing);
});

test('AC-11: cancelling pending play invalidates late success and failure', () => {
  assert.equal(ready.status, 'idle');
  assert.equal(ready.wantsPlay, false);
  assert.equal(pending.status, 'loading');
  assert.equal(pending.wantsPlay, true);
  assert.ok(pending.attempt > ready.attempt);
  const cancelled = reducer(pending, { type: 'toggle' });
  assert.equal(cancelled.status, 'paused');
  assert.equal(cancelled.wantsPlay, false);
  assert.ok(cancelled.attempt > pending.attempt);
  for (const type of ['playing', 'failed'] as const) {
    assert.equal(reducer(cancelled, { type, attempt: pending.attempt }), cancelled);
    assert.equal(reducer(cancelled, { type, attempt: cancelled.attempt }), cancelled);
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocalClipUrl,
  countManifestClips,
  createEmptyManifest,
  extractLocalClipId,
  isLocalClipUrl,
  mergeManifests,
  normalizeManifest,
  sanitizeClipLabel,
  sanitizeTrimRange,
} from './audioManifestUtils.ts';

test('createEmptyManifest initializes all 6 slots with empty arrays', () => {
  const m = createEmptyManifest();
  assert.deepEqual(Object.keys(m).sort(), [
    'chirp_ekekek',
    'demand_meow',
    'greeting_trill',
    'grumpy_mumble',
    'purr_loop',
    'zoomies_yowl',
  ]);
  assert.equal(countManifestClips(m), 0);
});

test('local-clip URL helpers round-trip clip IDs cleanly', () => {
  const url = buildLocalClipUrl('local_demand_meow_123');
  assert.equal(url, 'local-clip://local_demand_meow_123');
  assert.equal(isLocalClipUrl(url), true);
  assert.equal(isLocalClipUrl('/audio/brownie/test.mp3'), false);
  assert.equal(extractLocalClipId(url), 'local_demand_meow_123');
  assert.equal(extractLocalClipId('local-clip://'), null);
  assert.equal(extractLocalClipId('/audio/brownie/test.mp3'), null);
});

test('sanitizeClipLabel and sanitizeTrimRange handle malformed inputs', () => {
  assert.equal(sanitizeClipLabel('   ', 'demand_meow'), 'demand meow clip');
  assert.equal(sanitizeClipLabel('  Dinner Scream  ', 'demand_meow'), 'Dinner Scream');
  assert.equal(sanitizeClipLabel('x'.repeat(90), 'purr_loop').length, 60);

  assert.deepEqual(sanitizeTrimRange(-2, 1.5), { trimStart: 0, trimEnd: 1.5 });
  assert.deepEqual(sanitizeTrimRange(2, 1.5), { trimStart: 2, trimEnd: null });
  assert.deepEqual(sanitizeTrimRange(Number.NaN, Number.POSITIVE_INFINITY), {
    trimStart: 0,
    trimEnd: null,
  });
});

test('normalizeManifest deduplicates clips and drops invalid entries', () => {
  const normalized = normalizeManifest({
    demand_meow: [
      {
        id: 'clip-1',
        slot: 'demand_meow',
        label: '  Loud Meow ',
        url: '/audio/brownie/clip-1.mp3',
        fileName: 'clip-1.mp3',
        trimStart: 0.2,
        trimEnd: 1.4,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'clip-1',
        slot: 'demand_meow',
        label: 'Duplicate',
        url: '/audio/brownie/dup.mp3',
        fileName: 'dup.mp3',
        trimStart: 0,
        trimEnd: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      { bad: true },
    ],
    unknown_slot: [{ id: 'nope' }],
  });

  assert.equal(normalized.demand_meow.length, 1);
  assert.equal(normalized.demand_meow[0].label, 'Loud Meow');
  assert.equal(countManifestClips(normalized), 1);
});

test('mergeManifests combines static and browser-local clips without duplicate IDs', () => {
  const base = normalizeManifest({
    demand_meow: [
      {
        id: 'srv-1',
        slot: 'demand_meow',
        label: 'Server Clip',
        url: '/audio/brownie/srv-1.mp3',
        fileName: 'srv-1.mp3',
        trimStart: 0,
        trimEnd: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
  });

  const local = normalizeManifest({
    demand_meow: [
      {
        id: 'srv-1',
        slot: 'demand_meow',
        label: 'Duplicate ID',
        url: 'local-clip://srv-1',
        fileName: 'srv-1.webm',
        trimStart: 0,
        trimEnd: null,
        createdAt: '2026-01-02T00:00:00.000Z',
      },
      {
        id: 'local_2',
        slot: 'demand_meow',
        label: 'Browser Mic',
        url: 'local-clip://local_2',
        fileName: 'local_2.webm',
        trimStart: 0.1,
        trimEnd: 2.0,
        createdAt: '2026-01-03T00:00:00.000Z',
      },
    ],
    zoomies_yowl: [
      {
        id: 'local_3',
        slot: 'zoomies_yowl',
        label: '3AM Screm',
        url: 'local-clip://local_3',
        fileName: 'local_3.mp3',
        trimStart: 0,
        trimEnd: null,
        createdAt: '2026-01-04T00:00:00.000Z',
      },
    ],
  });

  const merged = mergeManifests(base, local);
  assert.equal(merged.demand_meow.length, 2);
  assert.equal(merged.demand_meow[0].label, 'Server Clip');
  assert.equal(merged.demand_meow[1].label, 'Browser Mic');
  assert.equal(merged.zoomies_yowl.length, 1);
  assert.equal(countManifestClips(merged), 3);
});

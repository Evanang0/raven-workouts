import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAM } from '../js/program.js';
import { suggest, phaseFor, setsFor } from '../js/progression.js';
import { sessionLog, allSinceLog } from '../js/export.js';
import { ladderOf } from '../js/model.js';

const X = PROGRAM.exercises;
const settings = { kettlebells: [8, 12] };
const L = (id) => ladderOf(id, settings);
const entry = (rung, vals, effs, extra = {}) => ({ rung, sets: vals.map((v, i) => ({ v, effort: effs[i] })), symptoms: [], ...extra });
const ctx2 = (o = {}) => ({ phase: 2, setsCount: 3, gapDays: 3, ...o });

test('phases and set counts', () => {
  assert.deepEqual([1, 4, 5, 16, 17].map(phaseFor), [1, 1, 2, 2, 3]);
  assert.equal(setsFor(X.db_rdl, 1), 2);
  assert.equal(setsFor(X.db_rdl, 2), 3);
  assert.equal(setsFor(X.dead_bug, 2), 2);
});

test('no history: start rung, targets at bottom of range', () => {
  const s = suggest(X.db_rdl, L('db_rdl'), [], { phase: 1, setsCount: 2, gapDays: 0 });
  assert.equal(L('db_rdl')[s.rung], '2×4kg');
  assert.deepEqual(s.targets, [8, 8]);
  assert.equal(L('incline_pushup')[suggest(X.incline_pushup, L('incline_pushup'), [], ctx2()).rung], 'kitchen counter');
});

test('(a) all sets at max + Good -> rung up, reps reset', () => {
  const s = suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12, 12], [2, 2, 2])], ctx2());
  assert.equal(L('db_rdl')[s.rung], '2×6kg');
  assert.deepEqual(s.targets, [8, 8, 8]);
  assert.equal(s.reason, 'up');
});

test('Hard on the last set only still moves up; Hard on 2 sets does not', () => {
  assert.equal(suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12, 12], [2, 2, 3])], ctx2()).reason, 'up');
  assert.equal(suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12, 12], [2, 3, 3])], ctx2()).reason, 'reps');
});

test("(b) Couldn't finish twice in a row -> rung down; once -> same", () => {
  const bad = entry('2×4kg', [10, 9, 6], [2, 3, 4]);
  const once = suggest(X.db_rdl, L('db_rdl'), [bad], ctx2());
  assert.deepEqual([L('db_rdl')[once.rung], once.reason], ['2×4kg', 'repeat-fail']);
  const twice = suggest(X.db_rdl, L('db_rdl'), [bad, bad], ctx2());
  assert.deepEqual([L('db_rdl')[twice.rung], twice.reason], ['2×2kg', 'down-fail']);
});

test('(c) symptom flag -> no change', () => {
  const s = suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12, 12], [2, 2, 2], { symptoms: ['leaking'] })], ctx2());
  assert.deepEqual([L('db_rdl')[s.rung], s.reason, s.targets], ['2×4kg', 'symptom', [12, 12, 12]]);
});

test('(d) phase 1 never increases the rung; Hard steps down', () => {
  const s = suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12], [1, 1])], { phase: 1, setsCount: 2, gapDays: 2 });
  assert.equal(L('db_rdl')[s.rung], '2×4kg');
  const h = suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [10, 9], [2, 3])], { phase: 1, setsCount: 2, gapDays: 2 });
  assert.deepEqual([L('db_rdl')[h.rung], h.reason], ['2×2kg', 'down-p1']);
});

test('rule 3: +1 rep only on sets below max', () => {
  const s = suggest(X.glute_bridge, L('glute_bridge'), [entry('BW', [15, 13, 12], [2, 2, 2])], ctx2());
  assert.deepEqual(s.targets, [15, 14, 13]);
});

test('rule 5: going from 2 to 3 sets does not also raise the load', () => {
  const s = suggest(X.db_rdl, L('db_rdl'), [entry('2×4kg', [12, 12], [2, 2])], ctx2());
  assert.deepEqual([L('db_rdl')[s.rung], s.reason, s.targets], ['2×4kg', 'sets-up', [12, 12, 12]]);
});

test('top rung: reps -> tempo, then ready; timed -> +5 s to cap, then ready', () => {
  const t = suggest(X.prone_yt, L('prone_yt'), [entry('2kg each hand', [12, 12, 12], [2, 2, 2])], ctx2());
  assert.deepEqual([t.tempo, t.reason], [true, 'tempo']);
  const r = suggest(X.prone_yt, L('prone_yt'), [entry('2kg each hand', [12, 12, 12], [2, 2, 2], { tempo: true })], ctx2());
  assert.deepEqual([r.ready, r.reason], [true, 'ready']);
  const c = suggest(X.farmer_carry, L('farmer_carry'), [entry('2×6kg', [45, 45], [2, 2])], ctx2({ setsCount: 2 }));
  assert.deepEqual([c.reason, c.targets], ['time-up', [50, 50]]);
  const d = suggest(X.farmer_carry, L('farmer_carry'), [entry('2×6kg', [60, 60], [2, 2])], ctx2({ setsCount: 2 }));
  assert.equal(d.reason, 'ready');
});

test('gap rule', () => {
  const h = [entry('2×6kg', [12, 12, 12], [2, 2, 2])];
  const g14 = suggest(X.db_rdl, L('db_rdl'), h, ctx2({ gapDays: 20 }));
  assert.deepEqual([L('db_rdl')[g14.rung], g14.targets], ['2×6kg', [8, 8, 8]]);
  const g28 = suggest(X.db_rdl, L('db_rdl'), h, ctx2({ gapDays: 30 }));
  assert.equal(L('db_rdl')[g28.rung], '2×4kg');
});

test('kettlebell settings shape the ladders', () => {
  assert.deepEqual(ladderOf('kb_deadlift', { kettlebells: [] }), ['2×6kg DB']);
  assert.deepEqual(ladderOf('kb_deadlift', { kettlebells: [12, 8] }), ['KB 8kg', 'KB 12kg']);
  assert.deepEqual(ladderOf('kb_deadlift', { kettlebells: [16] }), ['2×6kg DB', 'KB 16kg']);
  assert.ok(L('db_rdl').includes('KB 8kg (both hands)'));
});

test('library has no squats, lunges or split squats', () => {
  const txt = JSON.stringify(PROGRAM.exercises).toLowerCase();
  for (const id of Object.keys(PROGRAM.exercises)) assert.doesNotMatch(id, /squat|lunge/);
  assert.doesNotMatch(txt.replace(/not a squat|into a squat|squat variation/g, ''), /\bsquats?\b|\blunges?\b/);
});

test('copy log format', () => {
  const prev = {
    id: 'p', type: 'A', number: 6, phase: 2, date: '2026-12-18', startedAt: 1, status: 'done',
    exercises: [{ id: 'db_rdl', rung: '2×4kg', sets: [{ v: 11, effort: 2 }, { v: 10, effort: 2 }, { v: 10, effort: 2 }], symptoms: [] }],
  };
  const s = {
    id: 's', type: 'A', number: 7, phase: 2, date: '2026-12-22', startedAt: 0, finishedAt: 38 * 60000, status: 'done',
    energy: 3, sleep: 'ok', warmup: [true, true, true], cooldown: [true, true, true], note: '',
    exercises: [
      { id: 'glute_bridge', rung: 'BW', sets: [{ v: 15, effort: 2 }, { v: 15, effort: 2 }, { v: 14, effort: 3 }], symptoms: [] },
      { id: 'db_rdl', rung: '2×4kg', sets: [{ v: 12, effort: 2 }, { v: 12, effort: 2 }, { v: 12, effort: 2 }], symptoms: [] },
      { id: 'db_row', rung: '4kg', sets: [{ v: 12, effort: 2 }, { v: 12, effort: 2 }, { v: 11, effort: 3 }], symptoms: [] },
      { id: 'dead_bug', rung: 'level 3', sets: [{ v: 8, effort: 2 }, { v: 8, effort: 2 }], symptoms: ['doming'] },
      { id: 'farmer_carry', rung: '2×4kg', sets: [{ v: 45, effort: 2 }, { v: 45, effort: 2 }], symptoms: [] },
      { id: 'incline_pushup', rung: 'table', skipped: true, skipReason: 'wrist', sets: [], symptoms: [] },
    ],
    bike: { id: 'bike_steady', minutes: 12, rpe: 4 },
  };
  s.startedAt = Date.parse('2026-12-22T07:00:00');
  s.finishedAt = s.startedAt + 38 * 60000;
  const txt = sessionLog(s, [prev, s], settings);
  const lines = txt.split('\n');
  assert.equal(lines[0], 'RAVEN — Session A #7 — Tue 2026-12-22 — Phase 2 — 38 min');
  assert.equal(lines[1], 'Warm-up ✓ · Cool-down ✓');
  assert.equal(lines[2], 'Glute Bridge — BW — 15/15/14 — Good/Good/Hard');
  assert.equal(lines[3], 'DB Romanian Deadlift — 2×4kg — 12/12/12 — Good/Good/Good → next: 2×6kg');
  assert.equal(lines[4], 'One-arm DB Row — 4kg — 12/12/11 per side — Good/Good/Hard');
  assert.equal(lines[5], 'Dead Bug — level 3 — 8/8 per side — Good/Good');
  assert.equal(lines[6], 'Farmer Carry — 2×4kg — 45s/45s — Good/Good → next: 2×6kg');
  assert.equal(lines[7], 'Incline Push-up — skipped (wrist)');
  assert.equal(lines[8], 'Bike — 12 min — RPE 4');
  assert.equal(lines[9], 'Flags: Dead Bug (Belly doming / bulging)');
  assert.equal(lines[10], 'Note: —');
  assert.match(allSinceLog([prev, s], settings, '2026-12-01'), /^Context: Raven, 33/);
});

test('warm-up and cool-down items all have how-to texts and pictures', async () => {
  const { figureSVG } = await import('../js/figures.js');
  for (const it of [...PROGRAM.warmup, ...PROGRAM.cooldown]) {
    assert.ok(it.steps.length >= 3 && it.stopIf && it.video, it.name);
    assert.match(figureSVG(it.fig), /<svg/, it.name);
  }
  assert.ok(!PROGRAM.warmup.some((x) => /bike/i.test(x.name)));
});

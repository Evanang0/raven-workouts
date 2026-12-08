// Progression rules from the spec. Pure functions, unit-tested in tests/.
import { PROGRAM } from './program.js';

export function phaseFor(sessionNumber) {
  return PROGRAM.phases.find((p) => sessionNumber >= p.from && sessionNumber <= p.to)?.n ?? 3;
}
export const setsFor = (ex, phase) => (ex.sets === 'phase' ? PROGRAM.phases[phase - 1].sets : ex.sets);
export const doneSets = (e) => (e?.sets || []).filter((s) => s.effort);

/** Rule 2: any set "Couldn't finish" or below the bottom of the range. */
export function isFail(ex, e) {
  const d = doneSets(e);
  return d.some((s) => s.effort === 4 || s.v < ex.range[0]);
}

/**
 * Suggestion for the next session of one exercise.
 * ladder: rung labels, easiest first.
 * hist: earlier entries of this exercise, most recent first: { rung, sets:[{v, effort}], symptoms:[], tempo }.
 * ctx: { phase, setsCount, gapDays } for the session being planned.
 * Returns { rung (index), targets (per set), tempo, ready, reason }.
 */
export function suggest(ex, ladder, hist, ctx) {
  const [min, max] = ex.range;
  const timed = ex.type === 'time';
  const step = timed ? 5 : 1;
  const n = ladder.length;
  const startIdx = Math.max(0, ladder.indexOf(ex.start));
  const fill = (v) => Array(ctx.setsCount).fill(v);
  const L = hist[0];
  if (!L) return { rung: startIdx, targets: fill(min), tempo: false, ready: false, reason: 'start' };

  let r = ladder.indexOf(L.rung);
  if (r < 0) r = Math.min(startIdx, n - 1);
  const top = r === n - 1;
  const cap = timed && top ? ex.cap ?? max : max; // timed exercises may go past the range on the top rung
  const d = doneSets(L);
  const vals = d.map((s) => s.v);
  const effs = d.map((s) => s.effort);
  // Targets from last time; bump = +1 rep (+5 s) on sets that weren't at the max yet (rule 3).
  const from = (bump) =>
    Array.from({ length: ctx.setsCount }, (_, i) => {
      let v = vals[i] ?? vals[vals.length - 1] ?? min;
      if (bump && v < cap) v += step;
      return Math.min(Math.max(v, min), cap);
    });
  const res = (o) => ({ rung: r, targets: from(false), tempo: !!L.tempo, ready: false, ...o });

  // Rule 7: gap since the last session (any exercise)
  if (ctx.gapDays > 28) return res({ rung: Math.max(0, r - 1), targets: fill(min), tempo: false, reason: 'gap28' });
  if (ctx.gapDays > 14) return res({ targets: fill(min), reason: 'gap14' });
  // Rule 6: symptom flag -> no progression
  if (L.symptoms?.length) return res({ reason: 'symptom' });

  // Phase 1: no load/variant increases; "Hard" or "Couldn't finish" -> one rung down right away
  if (ctx.phase === 1) {
    if (effs.some((e) => e >= 3)) {
      return r > 0
        ? res({ rung: r - 1, targets: fill(min), tempo: false, reason: 'down-p1' })
        : res({ targets: fill(min), reason: 'hard-p1' });
    }
    return res({ targets: from(true), reason: 'reps' });
  }

  // Rule 2: a tough session; twice in a row on the same rung -> one rung down
  if (isFail(ex, L)) {
    const L2 = hist[1];
    if (L2 && L2.rung === L.rung && isFail(ex, L2) && r > 0) {
      return res({ rung: r - 1, targets: fill(min), tempo: false, reason: 'down-fail' });
    }
    return res({ reason: 'repeat-fail' });
  }

  // Rule 1 (+ rule 4: "Hard" only on the last set still counts as Good)
  const allTop = vals.length > 0 && vals.every((v) => v >= max);
  const okEffort = effs.every((e, i) => e <= 2 || (e === 3 && i === effs.length - 1));
  // Rule 5: sets just went up (2 -> 3 at phase 2) -> no load increase in the same session
  const enoughSets = d.length >= ctx.setsCount;
  if (allTop && okEffort && enoughSets) {
    if (!top) return res({ rung: r + 1, targets: fill(min), tempo: false, reason: 'up' });
    if (timed) {
      if (vals.every((v) => v >= cap)) return res({ targets: fill(cap), ready: true, reason: 'ready' });
      return res({ targets: from(true), reason: 'time-up' });
    }
    if (!L.tempo) return res({ targets: fill(min), tempo: true, reason: 'tempo' });
    return res({ ready: true, reason: 'ready' });
  }
  // Rule 3
  return res({ targets: from(true), reason: allTop && !enoughSets ? 'sets-up' : 'reps' });
}

/** Friendly one-liners for the exercise screen. */
export const REASON_TEXT = {
  start: 'First time: start here and focus on the movement.',
  up: 'Moved up a step 🎉 Back to the bottom of the rep range.',
  tempo: 'Top of the ladder: lower slowly over 3 seconds on every rep.',
  ready: 'Ready for a harder exercise: ask Evan.',
  'time-up': 'A few seconds longer this time.',
  reps: 'Same as last time. Aim for one more rep where you can.',
  'sets-up': 'Now 3 sets. Same weight as before.',
  'repeat-fail': 'Last time was tough: same again, no rush.',
  'down-fail': 'Two tough sessions in a row: one step easier this time.',
  'down-p1': 'That felt hard last time: one step easier for now.',
  'hard-p1': 'That felt hard last time: same again, take your time.',
  symptom: 'Last time you flagged something on this one: same weight again; stop if it happens again.',
  gap14: "It's been a while: same weight, reps at the bottom of the range.",
  gap28: 'Welcome back! One step easier to ease back in.',
};

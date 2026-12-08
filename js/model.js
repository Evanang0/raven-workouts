// Glue between stored sessions and the progression rules (shared by screens and exports).
import { PROGRAM } from './program.js';
import { suggest, phaseFor, setsFor, doneSets } from './progression.js';
import { sortKey } from './util.js';

export const EX = PROGRAM.exercises;
export const ladderOf = (id, settings) => EX[id].ladder([...(settings.kettlebells || [])].sort((a, b) => a - b));

/** Exercise ids for a session type, with swaps from Settings applied. */
export const slotIds = (type, settings) =>
  PROGRAM.sessions[type].exercises.map((id, i) => settings.swaps?.[type]?.[i] || id);

/** Finished A/B sessions, oldest first. */
export const doneAB = (sessions) =>
  sessions.filter((s) => s.status === 'done' && s.type !== 'bonus').sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

const entryOf = (s, id) => {
  const e = s.exercises?.find((x) => x.id === id);
  return e && !e.skipped && doneSets(e).length ? e : null;
};

/** Logged entries of one exercise before a session, most recent first. */
export const histFor = (sessions, id, beforeKey) =>
  doneAB(sessions).filter((s) => sortKey(s) < beforeKey).reverse().map((s) => entryOf(s, id)).filter(Boolean);

/** Suggestion for a session that is about to start. */
export function planExercise(id, sessions, settings, { key, phase, gapDays }) {
  const ex = EX[id];
  const ladder = ladderOf(id, settings);
  const sg = suggest(ex, ladder, histFor(sessions, id, key), { phase, setsCount: setsFor(ex, phase), gapDays });
  return { ...sg, ladder, label: ladder[sg.rung] };
}

/** What the rules suggest for the session after s, for entry e of s. */
export function nextFor(s, e, sessions, settings) {
  const ex = EX[e.id];
  const ladder = ladderOf(e.id, settings);
  const phase = phaseFor((s.number || 0) + 1);
  const hist = [e, ...histFor(sessions, e.id, sortKey(s))];
  return { ...suggest(ex, ladder, hist, { phase, setsCount: setsFor(ex, phase), gapDays: 0 }), ladder };
}

/** A change worth announcing, or null. short = for the log line, text = for the summary screen. */
export function changeOf(e, nx) {
  const cur = nx.ladder.indexOf(e.rung);
  const label = nx.ladder[nx.rung];
  if (nx.ready) return { kind: 'ready', short: 'ready for a harder exercise', text: 'ready for a harder exercise: ask Evan' };
  if (cur >= 0 && nx.rung > cur) return { kind: 'up', short: label, text: `${label} next time 🎉` };
  if (cur >= 0 && nx.rung < cur) return { kind: 'down', short: `${label} (easier)`, text: `${label} next time (one step easier)` };
  if (nx.tempo && !e.tempo) return { kind: 'tempo', short: 'tempo 3s', text: 'slow 3-second lowering next time' };
  if (nx.reason === 'time-up') return { kind: 'time', short: `${nx.targets[0]}s`, text: `${nx.targets[0]} s next time` };
  return null;
}

export function bikeTarget(id, phase) {
  const b = PROGRAM.bike[id];
  return b.byPhase[phase] || b.byPhase[0];
}
export const bikeDone = (b) => !!(b && b.minutes > 0 && b.rpe);

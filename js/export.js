// Plain-text logs: "Copy log", "Send to Evan", "Copy week", "Copy all since…".
import { PROGRAM, SYMPTOMS } from './program.js';
import { doneSets } from './progression.js';
import { EX, nextFor, changeOf, bikeDone } from './model.js';
import { addDays, dow, sortKey } from './util.js';

const EFF = PROGRAM.effort;
const SYM = Object.fromEntries(SYMPTOMS);

export function exerciseLine(s, e, sessions, settings) {
  const ex = EX[e.id];
  if (!ex) return null;
  const d = doneSets(e);
  if (e.skipped || !d.length) return `${ex.short} — skipped${e.skipReason ? ` (${e.skipReason})` : ''}`;
  const unit = ex.type === 'time' ? 's' : '';
  let line =
    `${ex.short} — ${e.rung}${e.tempo ? ' (tempo 3s)' : ''} — ` +
    `${d.map((x) => x.v + unit).join('/')}${ex.perSide ? ' per side' : ''} — ${d.map((x) => EFF[x.effort].short).join('/')}`;
  const ch = changeOf(e, nextFor(s, e, sessions, settings));
  if (ch) line += ` → next: ${ch.short}`;
  if (e.note?.trim()) line += ` — note: ${e.note.trim()}`;
  return line;
}

export function bikeLine(s) {
  const b = s.bike;
  if (!b) return null;
  const name = s.type === 'bonus' ? 'Bike' : b.id === 'bike_intervals' && s.phase === 3 ? 'Bike intervals' : 'Bike';
  if (!bikeDone(b)) return `${name} — skipped`;
  let t = `${name} — ${b.minutes} min — RPE ${b.rpe}`;
  if (b.avgHr) t += ` — avg HR ${b.avgHr}`;
  if (b.resistance) t += ` — resistance ${b.resistance}`;
  return t;
}

const tick = (arr, n) => (!arr?.filter(Boolean).length ? '–' : arr.filter(Boolean).length >= n ? '✓' : `${arr.filter(Boolean).length}/${n}`);

export function flagsOf(s) {
  return (s.exercises || [])
    .filter((e) => e.symptoms?.length)
    .map((e) => {
      const what = e.symptoms.map((k) => SYM[k] || k).join(', ');
      return `${EX[e.id]?.short || e.id} (${what}${e.symptomNote ? `: ${e.symptomNote}` : ''})`;
    });
}

export function sessionLog(s, sessions, settings) {
  const mins = s.finishedAt ? Math.round((s.finishedAt - s.startedAt) / 60000) : null;
  const dur = mins && mins < 300 ? ` — ${mins} min` : '';
  if (s.type === 'bonus') {
    return [`RAVEN — Bonus Bike — ${dow(s.date)} ${s.date}`, bikeLine(s), `Note: ${s.note?.trim() || '—'}`].join('\n');
  }
  const L = [`RAVEN — Session ${s.type} #${s.number} — ${dow(s.date)} ${s.date} — Phase ${s.phase}${dur}`];
  L.push(
    `Energy ${s.energy ? `${s.energy}/5` : '–'} · Sleep ${s.sleep || '–'} · ` +
      `Warm-up ${tick(s.warmup, PROGRAM.warmup.length)} · Cool-down ${tick(s.cooldown, PROGRAM.cooldown.length)}`
  );
  for (const e of s.exercises) {
    const line = exerciseLine(s, e, sessions, settings);
    if (line) L.push(line);
  }
  L.push(bikeLine(s));
  const flags = flagsOf(s);
  L.push(`Flags: ${flags.length ? flags.join('; ') : 'none'}`);
  L.push(`Note: ${s.note?.trim() || '—'}`);
  return L.join('\n');
}

const doneAsc = (sessions) => sessions.filter((x) => x.status === 'done').sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

export function weekLog(sessions, settings, start) {
  const end = addDays(start, 6);
  const wk = doneAsc(sessions).filter((x) => x.date >= start && x.date <= end);
  const ab = wk.filter((x) => x.type !== 'bonus').length;
  const bonus = wk.length - ab;
  const head = `RAVEN — Week ${start} to ${end}: ${ab} session${ab === 1 ? '' : 's'}${bonus ? ` + ${bonus} bonus bike` : ''}`;
  return [head, ...wk.map((x) => sessionLog(x, sessions, settings))].join('\n\n');
}

export function allSinceLog(sessions, settings, since) {
  const list = doneAsc(sessions).filter((x) => x.date >= since);
  return [PROGRAM.context, `RAVEN — all sessions since ${since} (${list.length})`, ...list.map((x) => sessionLog(x, sessions, settings))].join('\n\n');
}

import * as db from './db.js';
import { PROGRAM, SYMPTOMS } from './program.js';
import { phaseFor, doneSets, REASON_TEXT } from './progression.js';
import { EX, ladderOf, slotIds, doneAB, histFor, planExercise, nextFor, changeOf, bikeTarget, bikeDone } from './model.js';
import { sessionLog, weekLog, allSinceLog, flagsOf } from './export.js';
import { figureSVG } from './figures.js';
import { esc, today, addDays, weekStartOf, daysBetween, dow, md, sortKey, mmss } from './util.js';
import { rest, sound, unlockAudio, bikePhases, PhaseTimer } from './timer.js';

const APP_VERSION = '1.0.0';
const EFF = PROGRAM.effort;
const DEFAULT_SETTINGS = {
  kettlebells: [], sound: true, autoRest: true, extraRest: 0, swaps: {},
  lastBackup: null, safetySeen: false, reviewHidden: false,
};
const S = { settings: null, sessions: [], cur: null };
const $ = (sel, el = document) => el.querySelector(sel);
const view = $('#view');
const nav = $('#nav');
const restbar = $('#restbar');
const sheet = $('#sheet');
const itEl = $('#itimer');
const ACT = {};

const go = (h) => (location.hash === h ? route() : (location.hash = h));
const saveSettings = () => db.kvSet('settings', S.settings);
const nextType = () => {
  const ab = doneAB(S.sessions);
  return ab.length && ab[ab.length - 1].type === 'A' ? 'B' : 'A';
};
const sesTitle = (s) => (s.type === 'bonus' ? 'Bonus Bike' : `Session ${s.type} #${s.number}`);

// ---------- saving the session in progress ----------
let saveT = null;
function saveCur() {
  clearTimeout(saveT);
  const s = S.cur;
  saveT = setTimeout(() => {
    saveT = null;
    db.putSession(s);
  }, 250);
}
function flush() {
  if (saveT && S.cur) {
    clearTimeout(saveT);
    saveT = null;
    return db.putSession(S.cur);
  }
}

// ---------- boot / routing ----------
async function boot() {
  S.settings = { ...DEFAULT_SETTINGS, ...((await db.kvGet('settings')) || {}) };
  sound.on = S.settings.sound;
  S.sessions = await db.allSessions();
  navigator.storage?.persist?.().catch(() => {});
  window.addEventListener('hashchange', route);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('focusin', (e) => {
    if (e.target.matches?.('input.num')) setTimeout(() => e.target.setSelectionRange?.(0, 99), 0);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
    else if (routeName() === 'go') requestWake();
  });
  window.addEventListener('pagehide', flush);
  rest.render = renderRest;
  registerSW();
  route();
}

const routeName = () => (location.hash || '#/').split('/')[1] || '';
function route() {
  const [, name = '', arg] = (location.hash || '#/').split('/');
  const inFlow = name === 'go';
  nav.hidden = inFlow || name === 'safety';
  if (!inFlow) {
    flush();
    S.cur = null;
    rest.stop();
    releaseWake();
  }
  nav.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.r === (name || 'home')));
  const screens = { '': home, safety, go: flow, sum: summary, history, settings: settingsView };
  (screens[name] || home)(arg && decodeURIComponent(arg));
  window.scrollTo(0, 0);
}

// ---------- safety ----------
function safety() {
  view.innerHTML = `<header class="top"><h1>Before you start</h1></header>
    <section class="card safety">
      <p>You're 11 months postpartum, so the program goes easy on the core and pelvic floor on purpose.</p>
      <p>Stop the exercise and pick an easier option if you notice <b>leaking, heaviness or dragging down below,
      a bulge or "doming" along the middle of your belly, or pain</b>.</p>
      <p>If any of these happen regularly, a <b>pelvic floor physiotherapist</b> (Beckenboden-Physiotherapie) is the right person to see.
      That's normal and common, not a reason to stop training.</p>
      <p class="warn">Stop immediately and get medical advice for chest pain, dizziness or fainting, or unusual shortness of breath.</p>
    </section>
    <button class="primary big" data-act="safetyok">Got it</button>`;
}
ACT.safetyok = async () => {
  S.settings.safetySeen = true;
  await saveSettings();
  go('#/');
};

// ---------- home ----------
function home() {
  if (!S.settings.safetySeen) return go('#/safety');
  const active = S.sessions.filter((s) => s.status === 'active').sort((a, b) => b.startedAt - a.startedAt)[0];
  const ab = doneAB(S.sessions);
  const type = nextType();
  const number = ab.length + 1;
  const phase = phaseFor(number);
  const ph = PROGRAM.phases[phase - 1];
  const last = ab[ab.length - 1];
  const gap = last ? daysBetween(last.date, today()) : null;
  const tip =
    gap === 0 ? 'You already trained today. A rest day before the next session helps your body adapt.'
      : gap === 1 ? 'Your last session was yesterday. A rest day in between helps your body adapt.' : '';
  const ids = slotIds(type, S.settings);
  view.innerHTML = `
    <header class="top"><h1>Raven's Workouts</h1></header>
    ${backupBanner()}
    ${ab.length >= PROGRAM.reviewAfter && !S.settings.reviewHidden ? `<div class="banner">
      <b>8 weeks done: time to review the program with Evan.</b>
      <div class="row2"><button class="primary" data-act="copyall" data-since="${ab[0].date}">Copy all</button><button data-act="hidereview">Hide</button></div></div>` : ''}
    ${active ? `<section class="card hi"><div class="card-h"><div class="sp"><div class="muted small">In progress</div>
      <h2>${esc(sesTitle(active))}</h2></div><button class="xbtn" data-act="discard" data-id="${active.id}" aria-label="Discard">✕</button></div>
      <button class="primary big" data-act="open" data-id="${active.id}">Resume</button></section>` : ''}
    <section class="card">
      <div class="muted small">Next</div>
      <h2 class="next">${PROGRAM.sessions[type].name}</h2>
      <div class="muted small">Phase ${phase}: ${ph.name} · session ${number} · about 35–40 min</div>
      ${tip ? `<p class="tip">${tip}</p>` : ''}
      <ul class="preview">${ids.map((id) => `<li>${esc(EX[id].name)}</li>`).join('')}<li>${esc(PROGRAM.bike[PROGRAM.sessions[type].bike].name)}</li></ul>
      <button class="primary big" data-act="start" data-t="${type}">Start</button>
    </section>
    <section class="stats">
      <div><b>${last ? `${dow(last.date)} ${md(last.date)}` : '–'}</b><span>last session</span></div>
      <div><b>${ab.length}</b><span>sessions done</span></div>
      <div><b>${phase}</b><span>phase: ${ph.name}</span></div>
    </section>
    <button class="wide" data-act="start" data-t="bonus">🚲 Bonus Bike</button>
    <p class="small muted pad">Session A and B alternate, with at least one rest day in between.
    A Bonus Bike ride on another day is optional and never counts as missed.</p>`;
}

function backupBanner() {
  const done = S.sessions.filter((s) => s.status === 'done');
  if (!done.length) return '';
  // counted from the last backup, or from the first session if there has never been one
  const last = S.settings.lastBackup;
  const since = last || Math.min(...done.map((s) => s.finishedAt || s.startedAt));
  const days = Math.floor((Date.now() - since) / 864e5);
  if (days < 30) return '';
  return `<div class="banner">${last ? `Last backup ${days} days ago.` : 'No backup yet.'}
    A backup keeps your progress safe if the phone loses the app's data.
    <button class="primary" data-act="backup">Back up now</button></div>`;
}
ACT.hidereview = async () => {
  S.settings.reviewHidden = true;
  await saveSettings();
  home();
};
ACT.open = (el) => go(`#/go/${el.dataset.id}`);
ACT.discard = async (el) => {
  const s = S.sessions.find((x) => x.id === el.dataset.id);
  if (!s || !confirm(`Discard the ${sesTitle(s)} in progress? What's logged in it is lost.`)) return;
  await db.deleteSession(s.id);
  S.sessions = S.sessions.filter((x) => x !== s);
  go('#/');
};

ACT.start = async (el) => {
  const type = el.dataset.t;
  const active = S.sessions.find((s) => s.status === 'active');
  if (active) {
    alert('Finish or discard the session in progress first.');
    return go(`#/go/${active.id}`);
  }
  const ab = doneAB(S.sessions);
  const ses = {
    id: `r${Date.now().toString(36)}`, type, date: today(), startedAt: Date.now(), finishedAt: null, status: 'active',
    number: null, phase: null, energy: null, sleep: null, warmup: [], cooldown: [], exercises: [], bike: null, note: '', step: 0,
  };
  if (type !== 'bonus') {
    ses.number = ab.length + 1;
    ses.phase = phaseFor(ses.number);
    const last = ab[ab.length - 1];
    const ctx = { key: sortKey(ses), phase: ses.phase, gapDays: last ? daysBetween(last.date, ses.date) : 0 };
    ses.exercises = slotIds(type, S.settings).map((id) => {
      const p = planExercise(id, S.sessions, S.settings, ctx);
      return {
        id, rung: p.label, tempo: p.tempo, ready: p.ready, reason: p.reason, target: p.targets,
        sets: p.targets.map((v) => ({ v, effort: null })), symptoms: [], symptomNote: '', skipped: false, skipReason: '', note: '',
      };
    });
  }
  const bikeId = type === 'bonus' ? 'bike_bonus' : PROGRAM.sessions[type].bike;
  ses.bike = { id: bikeId, minutes: bikeTarget(bikeId, ses.phase ?? 0).min, rpe: null, avgHr: null, resistance: null };
  S.sessions.push(ses);
  await db.putSession(ses);
  go(`#/go/${ses.id}`);
};

// ---------- session flow ----------
const stepsOf = (s) =>
  s.type === 'bonus' ? ['bike'] : ['warmup', ...s.exercises.map((_, i) => `ex${i}`), 'bike', 'cooldown'];

function flow(id, keepScroll) {
  const ses = S.sessions.find((s) => s.id === id);
  if (!ses) return go('#/');
  S.cur = ses;
  requestWake();
  const steps = stepsOf(ses);
  ses.step = Math.min(Math.max(ses.step || 0, 0), steps.length - 1);
  const st = steps[ses.step];
  const last = ses.step === steps.length - 1;
  const body = st === 'warmup' ? warmupStep(ses) : st === 'cooldown' ? cooldownStep(ses) : st === 'bike' ? bikeStep(ses) : exerciseStep(ses, +st.slice(2));
  const y = window.scrollY;
  view.innerHTML = `
    <header class="flowbar">
      <button class="xbtn" data-act="exitflow" aria-label="Leave session (it is saved)">✕</button>
      <div class="prog"><div style="width:${((ses.step + 1) / steps.length) * 100}%"></div></div>
      <span class="small muted">${ses.step + 1}/${steps.length}</span>
    </header>
    ${body}
    <nav class="flownav">
      <button data-act="prev" ${ses.step === 0 ? 'disabled' : ''}>‹ Back</button>
      <button class="primary" data-act="${last ? 'finish' : 'next'}">${last ? (ses.status === 'done' ? 'Save ✓' : 'Finish ✓') : 'Next ›'}</button>
    </nav>`;
  if (keepScroll) window.scrollTo(0, y);
  else window.scrollTo(0, 0);
}
const rerender = () => flow(S.cur.id, true);
const moveStep = (d) => {
  S.cur.step += d;
  saveCur();
  rest.stop();
  flow(S.cur.id);
};
ACT.next = () => moveStep(1);
ACT.prev = () => moveStep(-1);
ACT.exitflow = () => go('#/');

function checklist(items, ticks, act) {
  return `<div class="checklist">${items
    .map((it, k) => `<button class="check-row ${ticks[k] ? 'on' : ''}" data-act="${act}" data-k="${k}">
      <span class="box">${ticks[k] ? '✓' : ''}</span><span><b>${esc(it.name)}</b><small>${esc(it.detail)}</small></span></button>`)
    .join('')}</div>`;
}

function warmupStep(s) {
  return `<h1>Warm-up</h1><p class="muted">About 6 minutes. Tick each one when done.</p>
    <section class="card">
      <div class="q">Energy today <span class="muted small">(optional)</span></div>
      <div class="pick5">${[1, 2, 3, 4, 5].map((n) => `<button class="${s.energy === n ? 'on' : ''}" data-act="energy" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="q">Sleep last night <span class="muted small">(optional)</span></div>
      <div class="pick3">${['good', 'ok', 'bad'].map((v) => `<button class="${s.sleep === v ? 'on' : ''}" data-act="sleep" data-v="${v}">${v}</button>`).join('')}</div>
    </section>
    ${checklist(PROGRAM.warmup, s.warmup, 'tickwu')}`;
}
function cooldownStep(s) {
  return `<h1>Cool-down</h1><p class="muted">Gentle stretches. Tick each one when done.</p>
    ${checklist(PROGRAM.cooldown, s.cooldown, 'tickcd')}
    <label class="lbl">Note on today (optional)</label>
    <textarea data-f="sesnote" placeholder="Anything worth telling Evan?">${esc(s.note)}</textarea>`;
}
ACT.energy = (el) => {
  S.cur.energy = S.cur.energy === +el.dataset.n ? null : +el.dataset.n;
  saveCur();
  rerender();
};
ACT.sleep = (el) => {
  S.cur.sleep = S.cur.sleep === el.dataset.v ? null : el.dataset.v;
  saveCur();
  rerender();
};
ACT.tickwu = (el) => {
  S.cur.warmup[+el.dataset.k] = !S.cur.warmup[+el.dataset.k];
  saveCur();
  rerender();
};
ACT.tickcd = (el) => {
  S.cur.cooldown[+el.dataset.k] = !S.cur.cooldown[+el.dataset.k];
  saveCur();
  rerender();
};

function picHTML(id) {
  // A photo at img/<id>.jpg replaces the drawing once it exists.
  return `<div class="pic"><img src="img/${id}.jpg" alt="" onload="this.parentNode.classList.add('has-photo')" onerror="this.remove()">${figureSVG(id)}</div>`;
}
const demoLink = (q) =>
  `<a class="btn ghost" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener">▶ Watch a demo</a>`;

function exerciseStep(s, i) {
  const e = s.exercises[i];
  const ex = EX[e.id];
  const ladder = ladderOf(e.id, S.settings);
  if (!ladder.includes(e.rung)) ladder.push(e.rung);
  const timed = ex.type === 'time';
  const seenBefore = histFor(S.sessions, e.id, sortKey(s)).length;
  const range = `${ex.range[0]}–${ex.range[1]}${timed ? ' s' : ''}`;
  const howTo = `<details class="howto" ${seenBefore < 3 ? 'open' : ''}><summary>How to</summary>
    <h3>Setup</h3><p>${esc(ex.setup)}</p>
    <h3>Steps</h3><ol>${ex.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${ex.levels ? `<h3>Levels</h3><ul>${ex.levels.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <h3>Breathing</h3><p>${esc(ex.breathing)}</p>
    <h3>Common mistakes</h3><ul>${ex.mistakes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3>Easier</h3><p>${esc(ex.easier)}</p><h3>Harder</h3><p>${esc(ex.harder)}</p>
    <h3 class="stop">Stop if</h3><p>${esc(ex.stopIf)}</p></details>`;
  return `
    <div class="crumb">Session ${s.type} · exercise ${i + 1} of ${s.exercises.length}</div>
    <h1>${esc(ex.name)}</h1>
    <p class="trains">${esc(ex.trains)}</p>
    ${picHTML(e.id)}
    <section class="card today">
      <div class="today-row"><span class="muted small">Today</span>
        <select data-f="rung" aria-label="Weight or variant">${ladder.map((l) => `<option ${l === e.rung ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="big">${e.sets.length} × ${range}${ex.perSide ? ' per side' : ''}</div>
      <div class="small muted">Rest ${ex.restText || `${ex.rest} s`}${e.tempo ? ' · <span class="badge">Tempo: 3 s down</span>' : ''}</div>
      ${e.reason && e.reason !== 'reps' ? `<p class="sugnote ${e.reason}">${esc(REASON_TEXT[e.reason] || '')}</p>` : ''}
      ${e.id === 'kb_deadlift' && !S.settings.kettlebells.length ? '<p class="small muted">No kettlebells set yet: Evan can add them in Settings.</p>' : ''}
    </section>
    <ul class="cues">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    <div class="row2">${demoLink(ex.video)}</div>
    ${howTo}
    ${e.skipped ? `<div class="card skipped">Skipped${e.skipReason ? `: ${esc(e.skipReason)}` : ''}
        <button class="ghost" data-act="unskip">Undo</button></div>` : setsHTML(e, ex)}
    <div class="row2">
      <button class="ghost" data-act="feltoff">Something felt off${e.symptoms.length ? ` (${e.symptoms.length})` : ''}</button>
      ${e.skipped ? '' : '<button class="ghost" data-act="skip">Skip exercise</button>'}
    </div>
    <textarea data-f="exnote" placeholder="Note (optional)">${esc(e.note)}</textarea>`;
}

function setsHTML(e, ex) {
  const timed = ex.type === 'time';
  const unit = timed ? ' s' : '';
  const per = ex.perSide ? ' per side' : '';
  const active = e.sets.findIndex((x) => !x.effort);
  const rows = e.sets.map((st, k) => {
    const lbl = `Set ${k + 1}${e.id === 'prone_yt' ? (k % 2 ? ' · T' : ' · Y') : ''}`;
    if (st.effort) {
      return `<button class="set-done" data-act="reopen" data-k="${k}"><span>${lbl}</span><b>${st.v}${unit}${per}</b>
        <span>${EFF[st.effort].emoji} ${EFF[st.effort].short}</span><span class="edit" aria-label="Edit">✎</span></button>`;
    }
    if (k === active) {
      return `<div class="set-active" data-k="${k}">
        <div class="set-lbl">${lbl} of ${e.sets.length}</div>
        <div class="bigstep">
          <button data-act="vstep" data-d="-1" aria-label="Less">−</button>
          <div class="val"><input class="num" data-f="v" inputmode="numeric" value="${st.v}"><span>${timed ? 'seconds' : 'reps'}${per}</span></div>
          <button data-act="vstep" data-d="1" aria-label="More">+</button>
        </div>
        ${timed ? `<button class="ghost wide" data-act="holdtimer" data-sec="${st.v}">▶ ${st.v} s timer</button>` : ''}
        <div class="q">How did that feel?</div>
        <div class="efforts">${[1, 2, 3, 4].map((n) => `<button class="eff e${n}" data-act="effort" data-n="${n}"><span class="em">${EFF[n].emoji}</span><span>${esc(EFF[n].label)}</span></button>`).join('')}</div>
      </div>`;
    }
    return `<div class="set-future"><span>${lbl}</span><span class="muted">target ${st.v}${unit}</span></div>`;
  });
  if (active === -1) rows.push('<div class="alldone">All sets done ✓ Tap Next when you\'re ready.</div>');
  return `<section class="sets">${rows.join('')}</section>`;
}

function exCtx() {
  const st = stepsOf(S.cur)[S.cur.step];
  const i = +st.slice(2);
  const e = S.cur.exercises[i];
  return { i, e, ex: EX[e.id] };
}
ACT.vstep = (el) => {
  const { e, ex } = exCtx();
  const k = e.sets.findIndex((x) => !x.effort);
  const step = ex.type === 'time' ? 5 : 1;
  e.sets[k].v = Math.max(0, (e.sets[k].v || 0) + +el.dataset.d * step);
  $('.set-active [data-f=v]').value = e.sets[k].v;
  saveCur();
};
ACT.effort = (el) => {
  const { e, ex } = exCtx();
  const k = e.sets.findIndex((x) => !x.effort);
  if (k < 0) return;
  e.sets[k].effort = +el.dataset.n;
  saveCur();
  if (S.settings.autoRest) rest.start(ex.rest + (S.settings.extraRest || 0));
  rerender();
};
ACT.reopen = (el) => {
  const { e } = exCtx();
  e.sets[+el.dataset.k].effort = null;
  saveCur();
  rerender();
};
ACT.skip = () => {
  const { e } = exCtx();
  const r = prompt('Skip this exercise? Reason (optional):', '');
  if (r === null) return;
  e.skipped = true;
  e.skipReason = r.trim();
  saveCur();
  moveStep(1);
};
ACT.unskip = () => {
  exCtx().e.skipped = false;
  saveCur();
  rerender();
};

// "Something felt off"
ACT.feltoff = () => {
  const { e } = exCtx();
  sheet.innerHTML = `<div class="sheet-body">
    <h2>Something felt off?</h2>
    <p class="small muted">Tick what you noticed. This exercise won't get harder next time.</p>
    ${SYMPTOMS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="${k}" ${e.symptoms.includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}
    <label class="lbl">Where / what? (optional)</label><input name="text" value="${esc(e.symptomNote)}" placeholder="e.g. left hip">
    <p class="small">For leaking, heaviness, doming or pain: stop this exercise and use the easier option.</p>
    <button class="primary big" data-act="savesym">Save</button>
    <button class="ghost wide" data-act="closesheet">Cancel</button></div>`;
  sheet.hidden = false;
};
ACT.savesym = () => {
  const { e } = exCtx();
  e.symptoms = SYMPTOMS.map(([k]) => k).filter((k) => sheet.querySelector(`[name=${k}]`).checked);
  e.symptomNote = sheet.querySelector('[name=text]').value.trim();
  sheet.hidden = true;
  saveCur();
  rerender();
};
ACT.closesheet = () => (sheet.hidden = true);

// bike step
function bikeStep(s) {
  const b = s.bike;
  const bk = PROGRAM.bike[b.id];
  const t = bikeTarget(b.id, s.phase ?? 0);
  const name = t.easyOnly ? 'Bike: Easy' : bk.name;
  const mins = t.min === t.max ? `${t.min}` : `${t.min}–${t.max}`;
  const plan = t.intervals
    ? `${t.intervals.warm} min easy + ${t.intervals.reps} × (${t.intervals.brisk} s brisk / ${t.intervals.easy} s easy) + ${t.intervals.cool} min easy`
    : `${mins} min ${t.easyOnly || s.type === 'bonus' ? 'easy' : 'steady'}`;
  return `
    <div class="crumb">${s.type === 'bonus' ? 'Optional extra' : `Session ${s.type} · last block`}</div>
    <h1>${esc(name)}</h1>
    ${picHTML('bike')}
    <section class="card today">
      <div class="muted small">Today</div>
      <div class="big">${esc(plan)}</div>
      <p class="small">${esc(t.easyOnly ? 'Easy: you can chat comfortably.' : bk.how)}</p>
      <button class="primary wide" data-act="biketimer">▶ Start ${t.intervals ? 'interval ' : ''}timer</button>
    </section>
    <section class="card">
      <div class="q">Minutes ridden</div>
      <div class="bigstep">
        <button data-act="bmin" data-d="-1" aria-label="Less">−</button>
        <div class="val"><input class="num" data-f="bmin" inputmode="numeric" value="${b.minutes ?? ''}"><span>min</span></div>
        <button data-act="bmin" data-d="1" aria-label="More">+</button>
      </div>
      <div class="q">How hard was it overall? (1 = very easy, 10 = all-out)</div>
      <div class="pick10">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button class="${b.rpe === n ? 'on' : ''}" data-act="rpe" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="fields2">
        <label>Avg heart rate <small>(optional)</small><input class="num" data-f="bhr" inputmode="numeric" value="${b.avgHr ?? ''}"></label>
        <label>Resistance level <small>(optional)</small><input class="num" data-f="bres" inputmode="numeric" value="${b.resistance ?? ''}"></label>
      </div>
      ${bikeDone(b) ? '<div class="alldone">Bike logged ✓</div>' : ''}
    </section>
    ${s.type === 'bonus' ? `<textarea data-f="sesnote" placeholder="Note (optional)">${esc(s.note)}</textarea>` : ''}
    <div class="row2">${demoLink(bk.video)}</div>`;
}
ACT.bmin = (el) => {
  const b = S.cur.bike;
  b.minutes = Math.max(0, (b.minutes || 0) + +el.dataset.d);
  $('[data-f=bmin]').value = b.minutes;
  saveCur();
};
ACT.rpe = (el) => {
  S.cur.bike.rpe = +el.dataset.n;
  saveCur();
  rerender();
};

ACT.finish = async () => {
  const s = S.cur;
  if (s.status !== 'done') {
    s.status = 'done';
    s.finishedAt = Date.now();
  }
  clearTimeout(saveT);
  saveT = null;
  await db.putSession(s);
  rest.stop();
  go(`#/sum/${s.id}`);
};

function onInput(ev) {
  const t = ev.target;
  const f = t.dataset.f;
  if (!f || !S.cur || routeName() !== 'go') return;
  const n = t.value.trim() === '' ? null : Number(t.value.replace(',', '.'));
  const num = Number.isFinite(n) ? n : null;
  switch (f) {
    case 'v': {
      const { e } = exCtx();
      const k = e.sets.findIndex((x) => !x.effort);
      if (k >= 0 && num != null) e.sets[k].v = Math.round(num);
      break;
    }
    case 'exnote':
      exCtx().e.note = t.value;
      break;
    case 'sesnote':
      S.cur.note = t.value;
      break;
    case 'bmin':
      S.cur.bike.minutes = num;
      break;
    case 'bhr':
      S.cur.bike.avgHr = num;
      break;
    case 'bres':
      S.cur.bike.resistance = num;
      break;
  }
  saveCur();
}

function onChange(ev) {
  const t = ev.target;
  if (t.dataset.f === 'rung' && S.cur) {
    exCtx().e.rung = t.value;
    saveCur();
    return rerender();
  }
  if (t.id === 'importfile') return importBackup(t);
  if (t.id === 'snd') {
    S.settings.sound = sound.on = t.checked;
    return saveSettings();
  }
  if (t.id === 'ar') {
    S.settings.autoRest = t.checked;
    return saveSettings();
  }
  if (t.dataset.swap) return swapChange(t);
}

function onClick(ev) {
  unlockAudio();
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) {
    ev.preventDefault();
    fn(el, ev);
  }
}

// ---------- rest bar ----------
function renderRest(left) {
  if (left == null) {
    restbar.hidden = true;
    return;
  }
  restbar.hidden = false;
  $('#rest-t').textContent = left > 0 ? `Rest ${mmss(left)}` : 'Go when ready';
  restbar.classList.toggle('over', left <= 0);
  $('#rest-p').style.transform = `scaleX(${Math.max(0, left / rest.total)})`;
}
ACT.reststop = () => rest.stop();

// ---------- timers (bike blocks, timed holds) ----------
let IT = null;
function openTimer(phases, title) {
  rest.stop();
  IT = new PhaseTimer(phases, { phase: renderITPhase, tick: renderITTick, done: () => {} });
  IT.title = title;
  itEl.hidden = false;
  IT.start();
}
ACT.biketimer = () => {
  const b = S.cur.bike;
  const t = bikeTarget(b.id, S.cur.phase ?? 0);
  openTimer(bikePhases(t.intervals ? 0 : b.minutes || t.min, t.intervals), 'Bike');
};
ACT.holdtimer = (el) => openTimer([{ name: 'Hold', sec: +el.dataset.sec, kind: 'work' }], 'Hold');
function renderITPhase(st) {
  itEl.className = `overlay ${st.phase.kind}`;
  itEl.innerHTML = `
    <div class="ph-title">${esc(IT.title)}</div>
    <div class="ph-name">${esc(st.phase.name)}</div>
    <div class="ph-time" id="it-t"></div>
    <div class="ph-next" id="it-n"></div>
    <div class="ph-btns">
      ${st.finished ? '' : '<button data-act="itpause" id="it-pause">Pause</button><button data-act="itskip">Skip ›</button>'}
      <button data-act="itclose" class="${st.finished ? 'primary' : ''}">${st.finished ? 'Done' : 'Close'}</button>
    </div>`;
  renderITTick(st);
}
function renderITTick(st) {
  $('#it-t').textContent = st.finished ? '✓' : mmss(st.left);
  $('#it-n').textContent = st.finished ? 'Finished' : `${st.next ? `Next: ${st.next.name} ${mmss(st.next.sec)}` : 'Last part'} · ${mmss(st.totalLeft)} left`;
  const pb = $('#it-pause');
  if (pb) pb.textContent = st.paused ? 'Resume' : 'Pause';
}
ACT.itpause = () => IT.togglePause();
ACT.itskip = () => IT.skip();
ACT.itclose = () => {
  if (!IT.finished && !confirm('Stop the timer?')) return;
  IT.stop();
  itEl.hidden = true;
  IT = null;
};

let wake = null;
async function requestWake() {
  try {
    if ('wakeLock' in navigator && !wake) {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => (wake = null));
    }
  } catch {}
}
function releaseWake() {
  wake?.release().catch(() => {});
  wake = null;
}

// ---------- summary ----------
function summary(id) {
  const s = S.sessions.find((x) => x.id === id);
  if (!s) return go('#/history');
  const txt = sessionLog(s, S.sessions, S.settings);
  const changes = s.exercises
    .filter((e) => !e.skipped && doneSets(e).length)
    .map((e) => ({ e, ch: changeOf(e, nextFor(s, e, S.sessions, S.settings)) }))
    .filter((x) => x.ch);
  const ab = doneAB(S.sessions).filter((x) => sortKey(x) <= sortKey(s));
  const recentFlags = ab.slice(-3).reduce((a, x) => a + flagsOf(x).length, 0);
  const review = s.number === PROGRAM.reviewAfter;
  const fresh = s.finishedAt && Date.now() - s.finishedAt < 3 * 3600e3;
  view.innerHTML = `
    <header class="bar"><button class="back" data-act="go" data-h="${fresh ? '#/' : '#/history'}" aria-label="Back">‹</button>
      <h1>${fresh ? 'Nice work 💪' : esc(sesTitle(s))}</h1></header>
    ${review ? `<div class="banner"><b>8 weeks done: time to review the program with Evan.</b>
      <button class="primary" data-act="copyall" data-since="${ab[0]?.date || s.date}">Copy all for the review</button></div>` : ''}
    ${recentFlags >= 2 ? `<div class="banner soft">You've flagged a few symptoms lately. It's worth mentioning to a pelvic floor physio.</div>` : ''}
    ${changes.length ? `<section class="card"><h2>Next time</h2><ul class="changes">${changes
      .map(({ e, ch }) => `<li class="${ch.kind}">${esc(EX[e.id].name)} → ${esc(ch.text)}</li>`).join('')}</ul></section>` : ''}
    <pre class="log">${esc(txt)}</pre>
    <button class="primary big" data-act="sendlog" data-id="${s.id}">Send to Evan</button>
    <div class="row2">
      <button data-act="copylog" data-id="${s.id}">Copy log</button>
      <button data-act="open" data-id="${s.id}">Edit</button>
    </div>
    <button class="danger wide" data-act="delsession" data-id="${s.id}">Delete session</button>`;
}
const logOf = (el) => sessionLog(S.sessions.find((x) => x.id === el.dataset.id), S.sessions, S.settings);
ACT.copylog = (el) => copyText(logOf(el));
ACT.sendlog = (el) => shareText(logOf(el), 'Workout log');
ACT.delsession = async (el) => {
  if (!confirm('Delete this session? This cannot be undone.')) return;
  await db.deleteSession(el.dataset.id);
  S.sessions = S.sessions.filter((x) => x.id !== el.dataset.id);
  go('#/history');
};
ACT.go = (el) => go(el.dataset.h);

async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = t;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, t.length);
    document.execCommand('copy');
    ta.remove();
  }
  toast('Copied');
}
async function shareText(text, title) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  copyText(text);
}

// ---------- history ----------
function history() {
  const list = S.sessions.filter((s) => s.status === 'done').sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const first = list[list.length - 1]?.date || today();
  const thisWeek = weekStartOf(today());
  view.innerHTML = `<header class="top"><h1>History</h1></header>
    <section class="card">
      <div class="row2"><button data-act="copyweek" data-w="${thisWeek}">Copy this week</button>
        <button data-act="copyweek" data-w="${addDays(thisWeek, -7)}">Copy last week</button></div>
      <div class="since"><label class="small muted" for="since">Copy all since</label>
        <input type="date" id="since" value="${first}"><button data-act="copyall">Copy</button></div>
    </section>
    ${list.length ? '' : '<p class="muted pad">No finished sessions yet.</p>'}
    ${list
      .map((s) => `<button class="row" data-act="go" data-h="#/sum/${s.id}">
        <span><b>${esc(sesTitle(s))}</b><br><span class="small muted">${dow(s.date)} ${s.date}${s.phase ? ` · Phase ${s.phase}` : ''}</span></span>
        <span class="small muted">${flagsOf(s).length ? '⚑ ' : ''}›</span></button>`)
      .join('')}
    ${progressHTML()}`;
}
ACT.copyweek = (el) => copyText(weekLog(S.sessions, S.settings, el.dataset.w));
ACT.copyall = (el) => {
  const since = el.dataset.since || $('#since')?.value || '2000-01-01';
  copyText(allSinceLog(S.sessions, S.settings, since));
};

/** Mini chart per exercise: bars = total reps (or seconds), line = rung on the ladder. */
function progressHTML() {
  const ab = doneAB(S.sessions);
  const blocks = Object.keys(EX)
    .map((id) => {
      const pts = ab
        .map((s) => s.exercises.find((e) => e.id === id && !e.skipped && doneSets(e).length))
        .filter(Boolean)
        .map((e) => ({ vol: doneSets(e).reduce((a, x) => a + x.v, 0), rung: e.rung }));
      if (!pts.length) return '';
      const ladder = ladderOf(id, S.settings);
      const W = 300;
      const H = 64;
      const n = pts.length;
      const bw = Math.min(18, (W - 10) / n - 4);
      const maxV = Math.max(...pts.map((p) => p.vol));
      const x = (i) => 5 + (i + 0.5) * ((W - 10) / n);
      const ry = (p) => {
        const r = Math.max(0, ladder.indexOf(p.rung));
        return 56 - (ladder.length > 1 ? (r / (ladder.length - 1)) * 48 : 0);
      };
      const bars = pts.map((p, i) => `<rect x="${x(i) - bw / 2}" y="${60 - (p.vol / maxV) * 44}" width="${bw}" height="${(p.vol / maxV) * 44}" rx="2"/>`).join('');
      const line = `<polyline points="${pts.map((p, i) => `${x(i)},${ry(p)}`).join(' ')}"/>`;
      const dots = pts.map((p, i) => `<circle cx="${x(i)}" cy="${ry(p)}" r="3"/>`).join('');
      const lastP = pts[n - 1];
      const unit = EX[id].type === 'time' ? 's' : 'reps';
      return `<div class="chart"><div class="chart-h"><b>${esc(EX[id].name)}</b><span class="small muted">now: ${esc(lastP.rung)} · ${lastP.vol} ${unit} total</span></div>
        <svg viewBox="0 0 ${W} ${H}" class="mini"><g class="bars">${bars}</g><g class="rung">${line}${dots}</g></svg></div>`;
    })
    .join('');
  return blocks ? `<h2 class="pad">Progress</h2><p class="small muted pad">Bars: total reps (or seconds) per session. Line: weight or variant step.</p>
    <section class="card">${blocks}</section>` : '';
}

// ---------- settings ----------
function settingsView() {
  const st = S.settings;
  const lib = Object.entries(EX).map(([id, ex]) => [id, ex.name]);
  const swapRows = (type) =>
    PROGRAM.sessions[type].exercises
      .map((orig, i) => {
        const cur = st.swaps?.[type]?.[i] || orig;
        return `<label class="lbl">${type}${i + 1} (${esc(EX[orig].name)})</label>
          <select data-swap="${type}" data-i="${i}">${lib.map(([id, name]) => `<option value="${id}" ${id === cur ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`;
      })
      .join('');
  view.innerHTML = `<header class="top"><h1>Settings</h1></header>
    <section class="card form">
      <h2>Kettlebells</h2>
      <p class="small muted">The weights you have, in kg, separated by commas (e.g. 8, 12). They become the next steps after the 6 kg dumbbells.</p>
      <div class="since"><input id="kbs" inputmode="decimal" value="${esc(st.kettlebells.join(', '))}" placeholder="e.g. 8, 12"><button data-act="savekb">Save</button></div>
    </section>
    <section class="card form">
      <h2>Timer</h2>
      <label class="chk"><input type="checkbox" id="snd" ${st.sound ? 'checked' : ''}> Sound</label>
      <label class="chk"><input type="checkbox" id="ar" ${st.autoRest ? 'checked' : ''}> Start the rest timer after each set</label>
      <label class="lbl">Extra rest on top of the program's rest</label>
      <div class="pick3">${[0, 15, 30].map((v) => `<button class="${st.extraRest === v ? 'on' : ''}" data-act="extrarest" data-v="${v}">${v ? `+${v} s` : 'none'}</button>`).join('')}</div>
    </section>
    <section class="card">
      <h2>Backup</h2>
      <p class="small muted">Everything is stored only on this phone. Save a backup to Files / iCloud Drive every few weeks.</p>
      <p>Last backup: <b>${st.lastBackup ? new Date(st.lastBackup).toLocaleDateString() : 'never'}</b></p>
      <button class="primary big" data-act="backup">Export backup</button>
      <button class="wide" data-act="importpick">Restore from backup…</button>
      <input type="file" id="importfile" accept="application/json,.json" hidden>
    </section>
    <section class="card form">
      <h2>Swap exercises</h2>
      <p class="small muted">Replace an exercise with another one from the library. History stays with each exercise.</p>
      <h3>Session A</h3>${swapRows('A')}
      <h3>Session B</h3>${swapRows('B')}
    </section>
    <section class="card">
      <button class="wide" data-act="go" data-h="#/safety">Safety information</button>
      <button class="danger wide" data-act="resetprog">Reset program (undo all swaps)</button>
    </section>
    <p class="small muted pad">Version ${APP_VERSION}</p>`;
}
ACT.savekb = async () => {
  const v = $('#kbs').value.split(/[,;\s]+/).map((x) => Number(x.replace(',', '.'))).filter((x) => x > 0).sort((a, b) => a - b);
  S.settings.kettlebells = v;
  await saveSettings();
  toast(v.length ? `Saved: ${v.join(', ')} kg` : 'No kettlebells');
  settingsView();
};
ACT.extrarest = async (el) => {
  S.settings.extraRest = +el.dataset.v;
  await saveSettings();
  settingsView();
};
async function swapChange(t) {
  const { swap: type, i } = t.dataset;
  S.settings.swaps ||= {};
  S.settings.swaps[type] ||= {};
  if (t.value === PROGRAM.sessions[type].exercises[+i]) delete S.settings.swaps[type][i];
  else S.settings.swaps[type][i] = t.value;
  await saveSettings();
  toast('Saved. Applies from the next session.');
}
ACT.resetprog = async () => {
  if (!confirm('Undo all exercise swaps? Logged sessions are kept.')) return;
  S.settings.swaps = {};
  await saveSettings();
  settingsView();
  toast('Program reset');
};

ACT.backup = async () => {
  await flush();
  const data = { app: 'raven-workouts', format: 1, exportedAt: new Date().toISOString(), settings: S.settings, sessions: S.sessions };
  const name = `raven-workouts-backup-${today()}.json`;
  const file = new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: name });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch (err) {
    return toast(err?.name === 'AbortError' ? 'Backup cancelled' : `Backup failed: ${err?.message || err}`);
  }
  S.settings.lastBackup = Date.now();
  await saveSettings();
  toast('Backup saved');
  route();
};
ACT.importpick = () => $('#importfile').click();
async function importBackup(input) {
  const f = input.files?.[0];
  input.value = '';
  if (!f) return;
  let data;
  try {
    data = JSON.parse(await f.text());
  } catch {
    return alert('That file is not valid JSON.');
  }
  if (data?.app !== 'raven-workouts' || !Array.isArray(data.sessions)) return alert("That file is not a backup of Raven's Workouts.");
  const when = data.exportedAt ? new Date(data.exportedAt).toLocaleString() : 'unknown date';
  if (!confirm(`Replace ALL data on this phone with the backup from ${when} (${data.sessions.length} sessions)?`)) return;
  const settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}), lastBackup: Date.now() };
  await db.replaceAll({ settings }, data.sessions);
  S.settings = settings;
  sound.on = settings.sound;
  S.sessions = data.sessions;
  toast('Backup restored');
  go('#/');
}

// ---------- toast + service worker ----------
let toastT;
function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), ms);
}
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    const t = $('#toast');
    t.innerHTML = 'App updated. <button data-act="reload">Reload</button>';
    t.hidden = false;
  });
}
ACT.reload = async () => {
  await flush();
  location.reload();
};

boot();

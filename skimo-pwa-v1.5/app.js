// Skimo Training PWA: UI layer over the rules-based engine (engine/) and app logic (lib/).
import { rule, allRules, FOCUS } from './engine/index.js';
import { DAY_NAMES } from './engine/util.js';
import {
  emptyState, planFor, startCycle, rebuildCycle, weekView, toggleShift, currentPos, sessionLog, dayInfo,
  finishCycle, restartFromWeek, reapplyShifts, isLogged, TAGS, STATE_VERSION,
  toggleTour, retestDue, tourGrade, tourCountsAsMe, migrate, gradeAlert,
} from './lib/model.js';
import { parseDecimal, fmtDecimal, verticalFrom, parseSteps } from './lib/num.js';
import { todayISO, addDays, shortDate, nextMonday, mondayOf, weekdayOf, cyclePos } from './lib/dates.js';
import { TAPS, proposeStarts, applyStarts, maxForStart } from './lib/e1rm.js';
import { isV2Backup, importV2 } from './lib/import-v2.js';
import * as store from './lib/store.js';
import { CATALOG, PATTERNS, ORIGINAL, exerciseInfo, activeSwap, swappedLift } from './lib/swaps.js';

export const APP_VERSION = '1.5.0';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dec = x => fmtDecimal(x, { sep: S.settings?.decimalSep || ',' });

let S = emptyState();
const ui = { tab: 'week', week: 1, day: 0, openMissed: {} };
const today = () => todayISO();

// ---------- boot ----------
async function boot() {
  const saved = await store.load();
  if (saved && saved.v === STATE_VERSION) S = migrate({ ...emptyState(), ...saved });
  const pos = currentPos(S);
  if (pos) { ui.week = pos.week; ui.day = pos.day; }
  if (S.cycle) reapplyShifts(S); // new day: newly past days freeze
  render();
  store.persist();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW registration failed', e));
  }
}
const commit = (rerender = true) => { store.save(S); if (rerender) render(); };

// ---------- rendering ----------
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const app = $('#app');
  const y = window.scrollY;
  app.innerHTML = ui.tab === 'week' ? renderWeek() : ui.tab === 'history' ? renderHistory() : ui.tab === 'setup' ? renderSetup() : renderRules();
  window.scrollTo(0, y);
}

const chips = ids => (ids && ids.length ? `<div class="chips">${[...new Set(ids)].map(id => `<button class="rc" data-rule="${esc(id)}">${esc(id)}</button>`).join('')}</div>` : '');
const noteLine = n => `<div class="note">${esc(n.message || n)}${chips(n.rules)}</div>`;

function renderWeek() {
  if (!S.cycle) return renderWelcome();
  const plan = planFor(S);
  const v = weekView(S, ui.week);
  const pos = currentPos(S);
  const maxMin = Math.max(...plan.weeks.map(w => w.endurance.totalMin));
  const bars = plan.weeks.map((w, i) => {
    const hasMe = w.days.some(d => d.sessions.some(s => s.kind === 'me'));
    const cls = ['pk', w.type === 'recovery' || w.type === 'taper' ? 'rec' : '', w.type === 'race' ? 'race' : '', w.phase === 'precomp' ? 'pre' : '', i + 1 === ui.week ? 'on' : '', pos && i + 1 < pos.week ? 'past' : '', hasMe ? 'me' : ''].join(' ');
    return `<button class="${cls}" style="height:${Math.max(8, Math.round(w.endurance.totalMin / maxMin * 100))}%" data-week="${i + 1}" aria-label="Week ${i + 1}"><b>${i + 1}</b></button>`;
  }).join('');
  const dayTabs = v.days.map(d => {
    const info = S.days[d.date];
    const logged = Object.values(S.logs[d.date]?.sessions || {}).some(isLogged);
    const cls = ['day', d.day === ui.day ? 'sel' : '', d.training ? '' : 'rest', d.date === today() ? 'today' : ''].join(' ');
    return `<button class="${cls}" data-day="${d.day}">${S.shifts[d.date] ? '<span class="shiftmark">24h</span>' : S.tours?.[d.date] ? '<span class="shiftmark tour">ski</span>' : ''}${info?.tags?.length || info?.note ? '<span class="tagdot"></span>' : ''}<div class="d">${d.name}</div><div class="t">${shortDate(d.date)}</div><div class="dot ${logged ? '' : 'no'}"></div></button>`;
  }).join('');
  const end = v.endurance;
  const typeTxt = v.type === 'race' ? 'race week' : v.phase === 'precomp' ? `${v.type} · precomp` : v.type;
  const hdr = `<header class="hdr"><div class="htop"><div class="wk">Week ${ui.week}<span>${typeTxt}</span></div>
    <div class="blk">${navigator.onLine ? '' : '<span class="offpill">Offline</span> '}Cycle ${S.cycle.n} · ${shortDate(v.start)}–${shortDate(addDays(v.start, 6))}<br>${v.loggedMin ? `${v.loggedMin} of ` : ''}${end.totalMin} min endurance</div></div>
    <div class="elev">${bars}</div><div class="days">${dayTabs}</div></header>`;

  const parts = [hdr];
  if (pos?.before) parts.push(`<div class="banner info">This cycle starts on ${shortDate(S.cycle.start)}.</div>`);
  if (pos?.after) parts.push(`<div class="banner info">This cycle has ended. Finish it under Setup to plan the next one.</div>`);
  const due = retestDue(S, today());
  if (due && pos && ui.week === pos.week) {
    parts.push(`<div class="card hl"><div class="note"><b>${due.last ? `Your last AeT/LT test was ${shortDate(due.last)}, ${due.age} days ago.` : 'No AeT/LT test logged yet.'}</b> Recheck when it suits you: AeT with the 1-hour drift test, LT with the 30-min uphill test. Enter the results in Setup.${chips(['J18', 'T4', 'T1', 'T7'])}</div>
      <div class="row"><button class="btn small" data-tab="setup">Enter results</button><button class="btn small" data-act="retest-snooze">Remind me in 2 weeks</button></div></div>`);
  }
  // Recalibration prompt: week 5 (engine HA-T2 note) and the last week.
  if (v.strength.recalibrate || ui.week === 8) {
    const msg = ui.week === 8 ? 'Cycle end: set the next block\'s start loads from your RPE 7 sets.' : 'New block: set its start loads from your RPE 7 sets.';
    parts.push(`<div class="card hl"><div class="note"><b>${msg}</b>${chips(['J13', 'R6', 'HA-T2'])}</div><button class="btn pri small" data-act="recal">Review start loads</button></div>`);
  }
  parts.push(`<div class="card"><details ${v.notes.length && ui.week === pos?.week ? '' : ''}><summary>Week ${ui.week} notes · long ${end.longMin} min · ${end.changePct >= 0 ? '+' : ''}${end.changePct}% volume</summary>
    ${noteLine({ message: `Endurance ${end.totalMin} min this week, long session ${end.longMin} min, Z3 share ${end.z3Pct}%.`, rules: end.rules })}
    ${v.notes.map(noteLine).join('')}${plan.notes.map(noteLine).join('')}</details></div>`);

  const d = v.days[ui.day];
  const st = v.statuses[ui.day];
  const ga = pos && ui.week === pos.week ? gradeAlert(S, today()) : null;
  if (ga) parts.push(`<div class="banner">${esc(ga.message)} UA: stop and assess. You may not be absorbing the training, because the load is too high or recovery too short. Grades never change the plan.${chips(['Q2', 'J22'])}</div>`);
  const shiftTxt = { shift: '24h shift starts today: morning lift only, stop at the prescribed RPE.', after: 'Day after a 24h shift: nothing prescribed but an optional recovery walk.', before: 'Shift tomorrow: no ME, intervals or long session today.', tour: 'Ski tour day: the tour is the training. Log it below.', afterTour: 'Day after a ski tour: no hard session and no heavy leg lifting today.' }[st];
  if (shiftTxt) parts.push(`<div class="banner ${st === 'tour' ? 'info' : ''}">${shiftTxt}${chips([{ shift: 'J8', after: 'J9', before: 'J10', tour: 'J15', afterTour: 'J15' }[st]])}</div>`);
  if (!d.sessions.length) parts.push(`<div class="card"><div class="muted">${d.training ? 'Nothing planned today.' : 'Rest day.'}</div></div>`);
  for (const s of d.sessions) parts.push(renderSession(s, d, v));
  parts.push(`<div class="pad row"><button class="btn ${S.tours?.[d.date] ? 'warnb' : 'pri'} wide" data-act="tour" data-date="${d.date}">${S.tours?.[d.date] ? 'Remove ski tour' : 'Add ski tour this day'}</button></div>`);
  parts.push(`<div class="pad row"><button class="btn ${S.shifts[d.date] ? 'warnb' : ''} wide" data-act="shift" data-date="${d.date}">${S.shifts[d.date] ? 'Unmark 24h shift' : 'Mark 24h shift starting this day'}</button></div>`);
  parts.push(renderDayNotes(d.date));
  return parts.join('');
}

function renderWelcome() {
  return `<header class="hdr"><div class="htop"><div class="wk">Skimo</div><div class="blk">v${APP_VERSION}</div></div></header>
  <div class="card"><h2>Welcome</h2><p class="note">Your training engine, on your phone. Every number cites the rule behind it (tap the blue ids).</p>
  <p class="note"><b>1.</b> Import your old app's backup, or fill in Setup.<br><b>2.</b> Check focuses, days and maxes in Setup.<br><b>3.</b> Start the cycle.</p>
  <div class="row"><button class="btn pri" data-act="import-file">Import backup file</button><button class="btn" data-act="paste">Paste backup</button><button class="btn" data-tab="setup">Setup</button></div>
  <div class="row"><label class="small muted" style="flex:1">First Monday<input type="date" id="startDate" value="${nextMonday(today())}"></label><button class="btn ok" data-act="start">Start cycle</button></div></div>`;
}

const zoneText = (zone, z) => {
  if (!z) return zone;
  const r = { 'Z1': z.z1, 'Z2': z.z2, 'Z3': z.z3, 'Z4': z.z4 };
  if (zone === 'Recovery-Z1') return `${zone} · under ${z.z1.hi} bpm`;
  if (zone === 'Z1-Z2' || zone === 'Z2') return `${zone} · up to ${z.z2.hi} bpm (AeT)`;
  if (zone === 'Z1') return `${zone} · ${z.z1.lo}–${z.z1.hi} bpm`;
  if (r[zone]) return `${zone} · ${r[zone].lo}–${r[zone].hi ?? ''} bpm`;
  if (zone === 'Recovery') return `Recovery · under ${z.recovery.hi} bpm`;
  return zone;
};

function renderSession(s, d, v) {
  const log = S.logs[d.date]?.sessions?.[s.id] || {};
  const done = isLogged(log) && (log.done || s.kind === 'strength');
  const cls = ['card', s.optional ? 'opt' : '', done ? 'done' : ''].join(' ');
  const head = `<div class="slot">${esc(s.slot || '')}${s.optional ? ' · optional' : ''}</div>${s.cover ? `<div class="banner info" style="margin:4px 0 8px">${esc(s.cover)}${chips(['J15'])}</div>` : ''}`;
  if (s.kind === 'strength') return `<div class="${cls}">${head}${renderStrength(s, d, log, v)}</div>`;
  if (s.kind === 'me') return `<div class="${cls}">${head}${renderMe(s, d, log)}</div>`;
  if (s.kind === 'tour') return `<div class="${['card', isLogged(log) ? 'done' : ''].join(' ')}">${renderTour(s, d, log)}</div>`;
  if (s.kind === 'race') return `<div class="card hl"><div class="sh"><h2>Race day</h2></div><div class="note">Good luck. Log it as a ski tour if you want its numbers kept.</div>${chips(s.rules)}</div>`;
  return `<div class="${cls}">${head}${renderEndurance(s, d, log)}</div>`;
}

// The engine lift with any swap applied (J14).
function effLift(s, l, log) {
  const ex = activeSwap(S, l.lift, log);
  if (!ex || ex === ORIGINAL[l.lift]) return l;
  const sessionPct = s.lifts.find(x => x.pctE1RM)?.pctE1RM;
  return swappedLift(S, l, ex, sessionPct);
}
const isAssisted = l => (l.swapped ? l.assistKg !== undefined : l.assistKg != null);

function renderStrength(s, d, log, v) {
  const deload = v.type === 'recovery';
  const lifts = s.lifts.map(l0 => {
    const l = effLift(s, l0, log);
    const ll = log.lifts?.[l.lift] || {};
    const sets = ll.sets || [];
    const assisted = isAssisted(l);
    const shown = assisted ? (ll.assistKg ?? l.assistKg) : (ll.loadKg ?? l.loadKg);
    const k = `${d.date}|${s.id}|${l.lift}`;
    const pips = Array.from({ length: l.sets }, (_, i) => `<button class="pip ${sets[i] ? 'on' : ''}" data-set="${i}" data-k="${k}">${l.reps}</button>`).join('');
    const anySet = sets.some(Boolean);
    let taps = '';
    if (anySet && !deload) {
      taps = `<div class="taps">${Object.entries(TAPS).map(([t, x]) => `<button class="tapb ${ll.tap === t ? 'on' : ''} ${t === 'missed' && ll.tap === t ? 'bad' : ''}" data-tap="${t}" data-k="${k}"><b>${x.label}</b>${x.sub}</button>`).join('')}</div>`;
      if (ll.tap === 'missed' || ui.openMissed[k]) taps += `<div class="small muted">Reps on the last set:</div><div class="repsrow">${Array.from({ length: l.reps }, (_, r) => `<button class="${ll.repsGot === r ? 'on' : ''}" data-reps="${r}" data-k="${k}">${r}</button>`).join('')}</div>`;
    } else if (anySet && deload) taps = '<div class="small muted">Recovery week: no rating, maxes never move on a deload.</div>';
    const swapBtn = `<button class="btn small" style="margin-top:6px" data-swapopen="${k}">${l.swapped ? 'Swapped · change' : 'Swap'}</button>`;
    const findTxt = l.findLoad ? '<div class="small warn">New exercise: work up to a weight that feels like the prescribed RPE, type it, and tick your sets. That load seeds this exercise.</div>' : '';
    return `<div class="lift"><div class="lh"><div class="ln">${esc(l.name)}${l.swapped ? ` <span class="small muted">(for ${esc(l0.name)})</span>` : ''}<small>${l.sets} × ${l.reps}${l.rpe ? ` · RPE ${dec(l.rpe)}` : ''}${l.pctE1RM ? ` · ${dec(l.pctE1RM)}% e1RM` : ''}</small></div>
      <div class="ld"><input type="text" inputmode="decimal" autocomplete="off" data-load="${k}" data-assist="${assisted ? 1 : ''}" value="${shown != null ? dec(shown) : ''}" placeholder="${(l.loadKg == null && !assisted) || (assisted && l.assistKg == null) ? 'find load' : ''}" aria-label="${assisted ? 'Assistance kg' : 'Load kg'}"><u>${assisted ? 'kg assistance' : 'kg'}${(assisted ? ll.assistKg : ll.loadKg) != null ? ' · adjusted' : ''}</u></div></div>
      ${swapBtn}${findTxt}<div class="pips">${pips}</div>${taps}${chips(l.rules)}</div>`;
  }).join('');
  const acc = (s.accessories || []).map((a, ai) => {
    const k = `${d.date}|${s.id}|acc${ai}`;
    const sets = log.lifts?.[`acc${ai}`]?.sets || [];
    return `<div class="acc"><div>${esc(a.name)} <span class="muted small">${a.sets}×${a.reps} RIR ${dec(a.rir)}</span>${chips(a.rules)}</div><div class="pips">${Array.from({ length: a.sets }, (_, i) => `<button class="pip ${sets[i] ? 'on' : ''}" data-set="${i}" data-k="${k}">${i + 1}</button>`).join('')}</div></div>`;
  }).join('');
  const tc = s.timeCheck?.notes?.length ? s.timeCheck.notes.map(n => `<div class="note">${esc(n)}</div>`).join('') + chips(s.timeCheck.rules) : '';
  return `<div class="sh"><h2>${esc(s.title)}</h2><span class="mins">about ${s.minutes} min</span></div>
    <div class="sub">Warm up to a single at working weight or 90% (R22). Loads come from your estimated maxes.</div>${chips(s.rules)}
    ${lifts}${acc}${tc}`;
}

function renderMe(s, d, log) {
  const k = `${d.date}|${s.id}`;
  const sets = log.sets || [];
  const mode = log.meMode || s.mode || 'gym';
  const sw = s.outdoor ? `<div class="row"><button class="btn small ${mode === 'outdoor' ? 'pri' : ''}" data-act="memode" data-mode="outdoor" data-k="${k}">Outdoor</button><button class="btn small ${mode === 'gym' ? 'pri' : ''}" data-act="memode" data-mode="gym" data-k="${k}">Gym</button></div>` : '';
  if (mode === 'outdoor' && s.outdoor) {
    const o = s.outdoor;
    return `<div class="sh"><h2>${esc(s.title)} · outdoor</h2><span class="mins">about ${o.minutes} min</span></div>${sw}
    <div class="note">${esc(o.text)}</div>
    <div class="flds three">
      <div class="fld"><label>Minutes</label><input type="text" inputmode="numeric" data-f="min" data-k="${k}" value="${log.min ?? ''}" placeholder="${o.minutes}"></div>
      <div class="fld"><label>Vertical m</label><input type="text" inputmode="decimal" autocomplete="off" data-f="vert" data-k="${k}" value="${log.vert ?? ''}" placeholder="—"></div>
      <div class="fld"><label>Avg HR</label><input type="text" inputmode="numeric" data-f="hr" data-k="${k}" value="${log.hr ?? ''}"></div>
      <div class="fld"><label>Pack kg</label><input type="text" inputmode="decimal" autocomplete="off" data-f="packKg" data-k="${k}" value="${dec(log.packKg ?? null)}" placeholder="—"></div>
    </div>
    <div class="row"><button class="btn ${log.done ? 'ok' : ''}" data-act="done" data-k="${k}">${log.done ? 'Done ✓' : 'Mark done'}</button></div>${gradeRow(k, log)}${chips(s.rules)}`;
  }
  return `<div class="sh"><h2>${esc(s.gym?.title || s.title)}</h2><span class="mins">${s.gym?.minutes ?? s.minutes} min</span></div>${sw}
    <div class="sub">${s.sets} rounds · rest ${s.restSec} s · ${s.addedLoadKg ? `+${dec(s.addedLoadKg)} kg` : 'bodyweight'}</div>
    <ul class="note">${s.exercises.map(e => `<li>${esc(e)}</li>`).join('')}</ul>
    <div class="pips">${Array.from({ length: s.sets }, (_, i) => `<button class="pip ${sets[i] ? 'on' : ''}" data-set="${i}" data-k="${k}">${i + 1}</button>`).join('')}</div>
    <div class="flds"><div class="fld"><label>Added load kg</label><input type="text" inputmode="decimal" autocomplete="off" data-f="addedKg" data-k="${k}" value="${dec(log.addedKg ?? null)}" placeholder="${dec(s.addedLoadKg)}"></div>
    <div class="fld"><label>Avg HR</label><input type="text" inputmode="numeric" data-f="hr" data-k="${k}" value="${log.hr ?? ''}"></div></div>
    <div class="row"><button class="btn ${log.done ? 'ok' : ''}" data-act="done" data-k="${k}">${log.done ? 'Done ✓' : 'Mark done'}</button></div>${gradeRow(k, log)}${chips(s.rules)}`;
}

function renderEndurance(s, d, log) {
  const k = `${d.date}|${s.id}`;
  const z = planFor(S).zones;
  const auto = verticalFrom(log.dist, log.inc);
  const bike = log.mode === 'bike';
  return `<div class="sh"><h2>${esc(s.title)}</h2><span class="mins">${s.minutes} min</span></div>
    <div class="sub">${esc(zoneText(s.zone, z))}${s.addOn ? ` · + ${esc(s.addOn.title)}` : ''}</div>
    ${s.terrain ? `<div class="small muted">${esc(s.terrain.text)}${chips(s.terrain.rules)}</div>` : ''}
    ${s.fallback ? `<details><summary>Legs too tired for running?</summary><div class="note">${esc(s.fallback.message)}</div>${chips(s.fallback.rules)}</details>` : ''}
    <div class="flds three">
      <div class="fld"><label>Minutes</label><input type="text" inputmode="numeric" data-f="min" data-k="${k}" value="${log.min ?? ''}" placeholder="${s.minutes}"></div>
      <div class="fld"><label>Distance km</label><input type="text" inputmode="decimal" autocomplete="off" data-f="dist" data-k="${k}" value="${dec(log.dist ?? null)}" placeholder="—"></div>
      <div class="fld"><label>Incline %</label><input type="text" inputmode="decimal" autocomplete="off" data-f="inc" data-k="${k}" value="${dec(log.inc ?? null)}" placeholder="—"></div>
      <div class="fld"><label>Vertical m</label><input type="text" inputmode="decimal" autocomplete="off" data-f="vert" data-k="${k}" value="${log.vert ?? ''}" placeholder="${auto ?? '—'}"></div>
      <div class="fld"><label>Avg HR</label><input type="text" inputmode="numeric" data-f="hr" data-k="${k}" value="${log.hr ?? ''}"></div>
      <div class="fld"><label>Mode</label><button class="btn small wide" data-act="mode" data-k="${k}">${bike ? 'Bike' : 'On foot'}</button></div>
    </div>
    <div class="row"><button class="btn ${log.done ? 'ok' : ''}" data-act="done" data-k="${k}">${log.done ? 'Done ✓' : 'Mark done'}</button></div>${gradeRow(k, log)}${chips(s.rules)}`;
}

const GRADES = { A: 'Felt great, plenty in reserve', B: 'Good, no problem', C: 'Flat or off', D: 'Couldn\'t finish or cut it short', F: 'Couldn\'t train' };
function gradeRow(k, log) {
  return `<div class="grades"><span class="small muted">Grade</span>${Object.entries(GRADES).map(([g, t]) => `<button class="tg ${log.grade === g ? 'sel' : ''}" data-act="grade" data-g="${g}" data-k="${k}" title="${esc(t)}">${g}</button>`).join('')}${chips(['Q1', 'J22'])}</div>
    ${log.grade ? `<div class="small muted">${log.grade}: ${esc(GRADES[log.grade])}</div>` : ''}`;
}

function renderTour(s, d, log) {
  const k = `${d.date}|${s.id}`;
  const g = tourGrade(log);
  const me = tourCountsAsMe(log);
  return `<div class="sh"><h2>Ski tour</h2><span class="mins">${log.min != null ? `${log.min} min` : ''}</span></div>
    <div class="sub">Counts toward this week's minutes. It replaces the long session if the average HR was in its zone and it lasted as long.</div>
    <div class="flds three">
      <div class="fld"><label>Minutes</label><input type="text" inputmode="numeric" data-f="min" data-k="${k}" value="${log.min ?? ''}"></div>
      <div class="fld"><label>Uphill km</label><input type="text" inputmode="decimal" autocomplete="off" data-f="upKm" data-k="${k}" value="${dec(log.upKm ?? null)}" placeholder="—"></div>
      <div class="fld"><label>Vertical m</label><input type="text" inputmode="decimal" autocomplete="off" data-f="vert" data-k="${k}" value="${log.vert ?? ''}" placeholder="—"></div>
      <div class="fld"><label>Avg HR</label><input type="text" inputmode="numeric" data-f="hr" data-k="${k}" value="${log.hr ?? ''}"></div>
    </div>
    <div class="row"><button class="btn ${me ? 'ok' : ''}" data-act="tourme" data-k="${k}" data-on="${me ? 1 : 0}">${me ? 'Counts as ME ✓' : 'Count as ME'}</button>
      <span class="small muted">${g != null ? `Average uphill grade ${Math.round(g * 100)}%${log.me == null ? (me ? ', 20% or more, so pre-ticked' : ', under 20%') : ''}.` : 'Enter uphill km and vertical for the grade.'}</span></div>${chips(['J15', 'M3'])}${gradeRow(k, log)}`;
}

function renderDayNotes(date) {
  const info = S.days[date] || { tags: [] };
  return `<div class="card"><h3 style="margin-top:0">How was the day?</h3>
    <div>${TAGS.map(t => `<button class="tg ${info.tags?.includes(t) ? 'on' : ''}" data-tag="${esc(t)}" data-date="${date}">${esc(t)}</button>`).join('')}</div>
    <div class="flds"><div class="fld"><label>Morning resting HR</label><input type="text" inputmode="numeric" data-day="${date}" data-df="morningHr" value="${info.morningHr ?? ''}"></div><div></div></div>
    <div class="fld" style="margin-top:8px"><label>Note</label><textarea rows="2" data-day="${date}" data-df="note">${esc(info.note || '')}</textarea></div>
    <div class="small muted" style="margin-top:6px">Markings are for your review only; they never change the plan.${chips(['J12'])}</div></div>`;
}

// ---------- History ----------
function renderHistory() {
  const rows = [];
  const dates = Object.keys(S.logs).filter(dt => Object.values(S.logs[dt].sessions || {}).some(isLogged)).sort().reverse();
  for (const dt of dates) {
    for (const [id, l] of Object.entries(S.logs[dt].sessions)) {
      if (!isLogged(l)) continue;
      let what = id;
      if (l.lifts) what = Object.entries(l.lifts).filter(([k]) => !k.startsWith('acc')).map(([k, x]) => `${k} ${x.assistKg != null ? `-${dec(x.assistKg)}` : dec(x.loadKg ?? x.presc?.loadKg)} kg${x.tap ? ` (${TAPS[x.tap].label.toLowerCase()})` : ''}`).join(', ');
      else what = [l.min != null ? `${l.min} min` : (l.done ? 'done' : ''), l.dist != null ? `${dec(l.dist)} km` : '', l.inc != null ? `${dec(l.inc)}%` : '', (l.vert ?? verticalFrom(l.dist, l.inc)) != null ? `${l.vert ?? verticalFrom(l.dist, l.inc)} m↑` : '', l.hr ? `${l.hr} bpm` : '', l.mode === 'bike' ? 'bike' : ''].filter(Boolean).join(' · ');
      if (id === 'TOUR') what = [l.min != null ? `${l.min} min` : '', l.upKm != null ? `${dec(l.upKm)} km up` : '', l.vert != null ? `${l.vert} m↑` : '', l.hr ? `${l.hr} bpm` : '', tourCountsAsMe(l) ? 'ME' : ''].filter(Boolean).join(' · ');
      if (l.grade) what += ` · grade ${l.grade}`;
      rows.push(`<tr><td>${shortDate(dt)}</td><td>${esc(l.title || id)}</td><td>${esc(what)}</td></tr>`);
    }
  }
  const imp = S.imported;
  const impRows = imp ? imp.sessions.slice().reverse().map(x => `<tr><td>${x.date ? shortDate(x.date) : ''}</td><td>${x.kind}</td><td>${[x.min != null ? `${x.min} min` : '', x.dist != null ? `${dec(x.dist)} km` : '', x.inc != null ? `${dec(x.inc)}%` : '', x.vert != null ? `${x.vert} m↑` : '', x.hr ? `${x.hr} bpm` : ''].filter(Boolean).join(' · ')}</td></tr>`).join('') : '';
  const maxes = S.e1rmLog.slice().reverse().slice(0, 60).map(x => `<tr><td>${shortDate(x.date)}</td><td>${esc(x.lift)}</td><td>${x.from != null ? dec(x.from) : '–'} → ${dec(x.to)} ${esc(x.unit || 'kg')}</td><td class="muted">${esc(x.why || '')}</td></tr>`).join('');
  const marked = Object.entries(S.days).filter(([, v]) => v.tags?.length || v.note || v.morningHr).sort((a, b) => b[0].localeCompare(a[0]))
    .map(([dt, v]) => `<tr><td>${shortDate(dt)}</td><td>${[S.shifts[dt] ? '24h shift' : '', ...(v.tags || [])].filter(Boolean).map(esc).join(', ')}${v.morningHr ? ` · HR ${v.morningHr}` : ''}</td><td>${esc(v.note || '')}</td></tr>`).join('');
  const shifts = Object.keys(S.shifts).sort().reverse().map(shortDate).join(', ');
  return `<header class="hdr"><div class="htop"><div class="wk">History</div></div></header>
    <h3 class="pad">Logged sessions</h3><div class="pad">${rows.length ? `<table>${rows.join('')}</table>` : '<p class="muted">Nothing logged yet.</p>'}</div>
    <h3 class="pad">Day markings</h3><div class="pad">${marked ? `<table>${marked}</table>` : '<p class="muted">None.</p>'}</div>
    <h3 class="pad">24h shifts</h3><p class="pad note">${shifts || 'None.'}</p>
    <h3 class="pad">Estimated max changes</h3><div class="pad">${maxes ? `<table>${maxes}</table>` : '<p class="muted">None yet.</p>'}</div>
    ${imp ? `<h3 class="pad">Imported from ${esc(imp.from)} (cycle ${imp.cycle})</h3><div class="pad"><table>${impRows}</table></div>` : ''}`;
}

// ---------- Setup ----------
const numIn = (path, val, label, mode = 'decimal') => `<div class="fld"><label>${label}</label><input type="text" inputmode="${mode}" autocomplete="off" data-p="${path}" value="${val != null ? dec(val) : ''}"></div>`;

function renderSetup() {
  const p = S.profile, a = p.athlete, av = p.availability;
  const focusOpts = sel => `<option value="">—</option>` + Object.entries(FOCUS).map(([id, f]) => `<option value="${id}" ${sel === id ? 'selected' : ''}>${esc(f.name)}</option>`).join('');
  const pin = ui.pinDraft || av.strengthDays || [];
  const dayOpts = sel => `<option value="">auto</option>` + DAY_NAMES.map((n, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${n}</option>`).join('');
  let check = '';
  try {
    const { buildPlan } = window.__engine;
    const pl = buildPlan(JSON.parse(JSON.stringify(p)));
    check = pl.focuses.map(f => `${f.rank}. ${esc(f.name)} (${f.weight})`).join(' · ') + (pl.notes.length ? pl.notes.filter(n => !/Heavy lifting days/.test(n.message)).map(noteLine).join('') : '');
  } catch (e) { check = `<span class="warn">${esc(e.message)}</span>`; }
  const pu = a.assisted?.pullup || {};
  const pos = currentPos(S);
  const loggedInCycle = S.cycle && Object.keys(S.logs).some(dt => cyclePos(S.cycle.start, dt) && Object.values(S.logs[dt].sessions).some(isLogged));
  return `<header class="hdr"><div class="htop"><div class="wk">Setup</div><div class="blk">${S.cycle ? `Cycle ${S.cycle.n} from ${shortDate(S.cycle.start)}` : 'No cycle yet'}</div></div></header>
  <div class="card"><h3 style="margin-top:0">Focuses (ranked)</h3>
    ${[0, 1, 2].map(i => `<div class="fld" style="margin-bottom:6px"><label>${i + 1}.</label><select data-focus="${i}">${focusOpts(p.focuses[i])}</select></div>`).join('')}
    <div class="note">${check}</div>${chips(['G1-2', 'G1-4', 'G4'])}</div>
  <div class="card"><h3 style="margin-top:0">Training days</h3>
    <div>${DAY_NAMES.map((n, i) => `<button class="tg ${av.trainingDays.includes(i) ? 'sel' : ''}" data-tday="${i}">${n}</button>`).join('')}</div>
    <div class="flds">${numIn('availability.morningMin', av.morningMin, 'Morning minutes', 'numeric')}${numIn('availability.afternoonMin', av.afternoonMin, 'Afternoon minutes', 'numeric')}
      <div class="fld"><label>Lifting day 1</label><select data-pin="0">${dayOpts(pin[0])}</select></div><div class="fld"><label>Lifting day 2</label><select data-pin="1">${dayOpts(pin[1])}</select></div>
      <div class="fld"><label>Alternating sets</label><select data-p="availability.pairSets" data-raw="1">${['auto', 'always', 'never'].map(x => `<option ${av.pairSets === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>${chips(['J4', 'J7'])}</div>
  <div class="card"><h3 style="margin-top:0">Season and race</h3><div class="flds">
    <div class="fld"><label>Race</label><select data-p="race.mode" data-raw="1">${[['none', 'No race (build basics)'], ['full', 'Full UA (precomp, taper, race)'], ['taper', 'Taper and race week only']].map(([v2, t]) => `<option value="${v2}" ${(p.race?.mode || 'none') === v2 ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="fld"><label>Race date</label><input type="date" data-p="race.date" data-raw="1" value="${p.race?.date || ''}"></div>
    <div class="fld"><label>In season (touring)</label><select data-p="availability.inSeason" data-raw="bool">${[['', 'No'], ['1', 'Yes: legs once a week']].map(([v2, t]) => `<option value="${v2}" ${!!av.inSeason === !!v2 ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    ${numIn('athlete.baseWeeksBefore', a.baseWeeksBefore, 'Easy base weeks done before this cycle', 'numeric')}</div>
    <div class="fld" style="margin-top:8px"><label>Outdoor ME steps (workout 1, 2, 3 …): reps x minutes</label><input type="text" id="meSteps" autocomplete="off" value="${esc(stepsText(a.outdoorMeSteps))}"></div>
    <p class="small muted">Not recovering? Repeat a step, e.g. 2x8, 2x8, 2x10 … Clear the field for the default.${chips(['J19', 'M3'])}</p>
    <p class="small muted">Rebuild the cycle (below) for changes to take effect.</p>${chips(['J16', 'J17', 'K1', 'K9', 'K10', 'M10'])}</div>
  <div class="card"><h3 style="margin-top:0">You</h3><div class="flds">
    ${numIn('athlete.bodyweightKg', a.bodyweightKg, 'Bodyweight kg')}${numIn('athlete.age', a.age, 'Age', 'numeric')}
    ${numIn('athlete.aetBpm', a.aetBpm, 'AeT bpm (tested)', 'numeric')}${numIn('athlete.ltBpm', a.ltBpm, 'LT bpm (30-min test)', 'numeric')}
    ${numIn('athlete.currentWeeklyMinutes', a.currentWeeklyMinutes, 'Current weekly endurance min', 'numeric')}${numIn('athlete.maxWeeklyEnduranceMin', a.maxWeeklyEnduranceMin, 'Weekly cap min', 'numeric')}
    ${numIn('athlete.liftingYears', a.liftingYears, 'Years lifting')}${numIn('athlete.meWorkoutsDone', a.meWorkoutsDone, 'ME workouts done', 'numeric')}</div>
    <h3>Estimated maxes (kg)</h3><div class="flds">
    ${['squat', 'bench', 'rdl', 'row'].map(l => numIn(`athlete.e1RM.${l}`, a.e1RM?.[l], { squat: 'Back squat', bench: 'Bench press', rdl: 'Romanian deadlift', row: 'Row' }[l])).join('')}</div>
    <h3>Assisted pull-up</h3><div class="flds three">${numIn('athlete.assisted.pullup.assistKg', pu.assistKg, 'Assist kg')}${numIn('athlete.assisted.pullup.reps', pu.reps, 'Reps', 'numeric')}${numIn('athlete.assisted.pullup.sets', pu.sets, 'Sets', 'numeric')}</div>
    ${chips(['T1', 'T4', 'J3', 'J5', 'S6'])}</div>
  <div class="card"><h3 style="margin-top:0">Cycle</h3>
    ${S.cycle ? `<p class="note">Changes above apply when you rebuild.${loggedInCycle ? ' <span class="warn">You have logged sessions in this cycle: rebuilding changes the plan of the weeks you already trained (your logs stay).</span>' : ''}</p>
      <div class="row"><button class="btn pri" data-act="rebuild">Rebuild this cycle</button><button class="btn" data-act="recal">Recalibrate now</button></div>
      <h3>Restart from a week</h3><div class="flds"><div class="fld"><label>Week</label><select id="rsWeek">${[1, 2, 3, 4, 5, 6, 7, 8].map(w => `<option ${w === pos?.week ? 'selected' : ''}>${w}</option>`).join('')}</select></div>
      <div class="fld"><label>Starting Monday</label><input type="date" id="rsDate" value="${nextMonday(today())}"></div></div>
      <div class="row"><button class="btn" data-act="restart">Restart from this week</button></div>
      <h3>Finish cycle → plan the next</h3><div class="flds three">${`<div class="fld"><label>New AeT</label><input type="text" inputmode="numeric" id="fcAet" placeholder="${a.aetBpm ?? ''}"></div><div class="fld"><label>New LT</label><input type="text" inputmode="numeric" id="fcLt" placeholder="${a.ltBpm ?? ''}"></div><div class="fld"><label>Weeks off</label><input type="text" inputmode="numeric" id="fcOff" value="0"></div>`}</div>
      <div class="row"><button class="btn" data-act="finish">Finish cycle</button></div>${chips(['J6', 'P1', 'P11', 'M2', 'T7'])}`
      : `<div class="row"><label class="small muted" style="flex:1">First Monday<input type="date" id="startDate" value="${nextMonday(today())}"></label><button class="btn ok" data-act="start">Start cycle</button></div>`}
  </div>
  <div class="card"><h3 style="margin-top:0">Your data</h3><p class="note">Everything lives on this phone only. Back up every couple of weeks.</p>
    <div class="row"><button class="btn pri" data-act="backup">Back up my data</button><button class="btn" data-act="import-file">Restore / import file</button><button class="btn" data-act="paste">Paste backup</button></div>
    <div class="row"><label class="small muted">Decimal sign <select data-sep="1"><option value="," ${S.settings.decimalSep !== '.' ? 'selected' : ''}>comma 6,5</option><option value="." ${S.settings.decimalSep === '.' ? 'selected' : ''}>point 6.5</option></select></label></div>
    <p class="small muted">Both 6,5 and 6.5 are always accepted when typing. App v${APP_VERSION}, engine ${planFor(S)?.version || window.__engine?.version || ''}. <span id="swState"></span></p></div>`;
}

const DEFAULT_STEPS = [[2, 8], [2, 10], [2, 12], [2, 14], [2, 16], [2, 18], [2, 20], [1, 40]];
const stepsText = st => (st && st.length ? st : DEFAULT_STEPS).map(([r, m]) => `${r}x${m}`).join(', ');
// ---------- Rules ----------
function renderRules() {
  const q = (ui.ruleQuery || '').toLowerCase();
  const used = new Set(planFor(S)?.rulesUsed || []);
  const rs = allRules().filter(r => !q || `${r.id} ${r.rule} ${r.source} ${r.quote}`.toLowerCase().includes(q));
  return `<header class="hdr"><div class="htop"><div class="wk">Rules</div><div class="blk">${allRules().length} rules · ${used.size} in this cycle</div></div>
    <div class="pad" style="padding-bottom:10px"><input type="search" id="ruleQ" placeholder="Search rules" value="${esc(ui.ruleQuery || '')}"></div></header>
    ${rs.map(r => `<div class="card ${used.has(r.id) ? '' : 'opt'}"><b class="rc">${esc(r.id)}</b> <span class="small muted">${esc(r.source)} · ${esc(r.where)}</span><div class="note"><b>${esc(r.rule)}</b></div><div class="quote">“${esc(r.quote)}”</div></div>`).join('')}`;
}

function showRule(id) {
  const r = rule(id);
  if (!r) return;
  openSheet(`<b class="rc">${esc(r.id)}</b> <span class="small muted">${esc(r.area)}</span><h2 style="margin:8px 0">${esc(r.rule)}</h2><div class="quote">“${esc(r.quote)}”</div><p class="small muted">${esc(r.source)} · ${esc(r.where)}</p><button class="btn wide" data-act="close">Close</button>`);
}
function openSheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="in">${html}</div>`; s.hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }

// ---------- recalibration ----------
function openRecal() {
  const props = proposeStarts(S, planFor(S), today());
  const names = { squat: 'Back squat', bench: 'Bench press', rdl: 'Romanian deadlift', row: 'Row', pullup: 'Assisted pull-up' };
  const feelTxt = { ok: '', light: '<div class="small warn">Rated "Had more": lighter than RPE 7. Consider adding weight.</div>', heavy: '<div class="small warn">Rated harder than RPE 7. Consider lowering it.</div>' };
  const feelAssist = { ok: '', light: '<div class="small warn">Rated "Had more": easier than RPE 7. Consider less assistance.</div>', heavy: '<div class="small warn">Rated harder than RPE 7. Consider more assistance.</div>' };
  const rows = Object.entries(props).map(([lift, x]) => x.kind === 'assisted'
    ? `<tr><td>${esc(x.name || names[x.lift] || lift)}<div class="small muted">${shortDate(x.date)}, ${TAPS[x.tap].label.toLowerCase()}</div>${feelAssist[x.feel]}</td><td>${x.currentAssist != null ? dec(x.currentAssist) + ' kg assist' : '–'}</td><td><input type="text" inputmode="decimal" data-recal="${lift}" data-kind="assist" value="${dec(x.startAssistKg)}"><span class="small muted">kg assist</span></td></tr>`
    : `<tr><td>${esc(x.name || names[x.lift] || lift)}<div class="small muted">${shortDate(x.date)}, ${TAPS[x.tap].label.toLowerCase()}</div>${feelTxt[x.feel]}</td><td>${x.currentStart != null ? dec(x.currentStart) : '–'} kg</td><td><input type="text" inputmode="decimal" data-recal="${lift}" value="${dec(x.startLoad)}"><span class="small muted">kg</span></td></tr>`).join('');
  openSheet(`<h2>Restart at your RPE 7 loads</h2><p class="note">Strength Made Simple p.29: start each block "with weights that land you in your target rep range at an RPE 7 for the first week". Proposed: the load of your latest set prescribed at RPE 7 for each lift. No max formula. Edit anything, then apply. The cycle is rebuilt so week-1 loads equal these, and logged sessions keep what you lifted.</p>
    ${rows ? `<table><tr><th>Lift</th><th>Week-1 load now</th><th>New start</th></tr>${rows}</table>` : '<p class="muted">No lifts rated at RPE 7 since the last recalibration. Rate your week-1 (RPE 7) sets with Had more / On target / Grindy / Missed.</p>'}
    ${chips(['J13', 'R6', 'R7', 'R1', 'HA-T2'])}<div class="row">${rows ? '<button class="btn pri" data-act="recal-apply">Apply</button>' : ''}<button class="btn" data-act="close">Cancel</button></div>`);
  ui.recalProps = props;
}

// ---------- exercise switching (J14, HA-T8) ----------
function openSwap(k) {
  ui.swapKey = k;
  ui.swapScope = ui.swapScope || 'always';
  const [date, id, slot] = k.split('|');
  const log = S.logs[date]?.sessions?.[id];
  const cur = activeSwap(S, slot, log) || ORIGINAL[slot];
  const custom = Object.entries(S.profile.customEx || {}).filter(([, c]) => c.slot === slot).map(([cid, c]) => [cid, c.name, c.inc]);
  const list = [...CATALOG[slot], ...custom].map(([eid, name]) => `<button class="tg ${eid === cur ? 'sel' : ''}" data-swapto="${eid}">${esc(name)}${eid === ORIGINAL[slot] ? ' (plan)' : ''}</button>`).join('');
  openSheet(`<h2>Swap: ${esc(PATTERNS[slot])}</h2>
    <p class="note">Sets, reps, RPE and the week's percentage stay the plan's. A new exercise gets its own load: the first time, you find it and it seeds that exercise.</p>
    <div class="row"><button class="tg ${ui.swapScope === 'today' ? 'sel' : ''}" data-swapscope="today">Just today</button><button class="tg ${ui.swapScope === 'always' ? 'sel' : ''}" data-swapscope="always">From now on</button></div>
    <div style="margin-top:10px">${list}</div>
    <h3>Your own exercise</h3><div class="flds"><div class="fld"><label>Name</label><input id="cxName" type="text" placeholder="e.g. Belt squat"></div><div class="fld"><label>Load step kg</label><input id="cxInc" type="text" inputmode="decimal" value="2,5"></div></div>
    <div class="row"><button class="btn" data-act="swap-custom">Add and swap</button></div>
    ${chips(['J14', 'HA-T8'])}<button class="btn wide" style="margin-top:12px" data-act="close">Close</button>`);
}

function doSwap(k, exId) {
  const [date, id, slot] = k.split('|');
  const log = sessionLog(S, date, id);
  const ll = log.lifts?.[slot];
  if (ll?.sets?.some(Boolean)) { toast('Untick this lift\'s sets first, then swap.'); return; }
  if (log.lifts) delete log.lifts[slot]; // fresh prescription for the new exercise
  if (ui.swapScope === 'today') {
    log.swapToday = { ...log.swapToday, [slot]: exId };
  } else {
    S.profile.swaps = { ...S.profile.swaps };
    if (exId === ORIGINAL[slot]) delete S.profile.swaps[slot]; else S.profile.swaps[slot] = exId;
    if (log.swapToday) delete log.swapToday[slot];
  }
  closeSheet(); commit();
  toast(`${exerciseInfo(slot, exId, S.profile.customEx)?.name || exId} ${ui.swapScope === 'today' ? 'today' : 'from now on'}.`);
}

// ---------- events ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-act]');
  if (!b) { if (e.target.id === 'sheet') closeSheet(); return; }
  const ds = b.dataset;
  if (ds.tab) { ui.tab = ds.tab; closeSheet(); window.scrollTo(0, 0); render(); return; }
  if (ds.rule) { showRule(ds.rule); return; }
  if (ds.week) { ui.week = +ds.week; render(); return; }
  if (ds.day != null && b.classList.contains('day')) { ui.day = +ds.day; render(); return; }
  if (ds.tag) {
    const info = dayInfo(S, ds.date);
    info.tags = info.tags.includes(ds.tag) ? info.tags.filter(t => t !== ds.tag) : [...info.tags, ds.tag];
    commit(); return;
  }
  if (ds.tday != null) {
    const d = +ds.tday, td = S.profile.availability.trainingDays;
    S.profile.availability.trainingDays = td.includes(d) ? td.filter(x => x !== d) : [...td, d].sort();
    commit(); return;
  }
  if (ds.swapopen) return openSwap(ds.swapopen);
  if (ds.swapscope) { ui.swapScope = ds.swapscope; return openSwap(ui.swapKey); }
  if (ds.swapto) return doSwap(ui.swapKey, ds.swapto);
  if (ds.set != null) return onSet(ds.k, +ds.set);
  if (ds.tap) return onTap(ds.k, ds.tap);
  if (ds.reps != null) return onReps(ds.k, +ds.reps);
  if (ds.act) return onAct(ds.act, ds, b);
});

function findSession(date, id) {
  const pos = cyclePos(S.cycle.start, date);
  const v = weekView(S, pos.week);
  return { v, s: v.days[pos.day].sessions.find(x => x.id === id) };
}

function liftLog(k) {
  const [date, id, lift] = k.split('|');
  const log = sessionLog(S, date, id);
  const { v, s } = findSession(date, id);
  log.title = s?.title;
  if (lift == null) return { log, s, v };
  log.lifts = log.lifts || {};
  const ll = log.lifts[lift] = log.lifts[lift] || {};
  const l0 = s?.lifts?.find(x => x.lift === lift);
  const l = l0 ? effLift(s, l0, log) : null;
  if (l && !ll.presc) ll.presc = { loadKg: l.loadKg, assistKg: l.assistKg ?? null, reps: l.reps, sets: l.sets, rpe: l.rpe, deload: v.type === 'recovery', week: v.week, exId: l.exId || null };
  return { log, ll, s, v, l };
}

function onSet(k, i) {
  const parts = k.split('|');
  if (parts.length === 2) { // ME rounds
    const { log } = liftLog(k);
    log.sets = log.sets || [];
    log.sets[i] = !log.sets[i];
    commit(); return;
  }
  const { ll, l } = liftLog(k);
  ll.sets = ll.sets || [];
  ll.sets[i] = !ll.sets[i];
  // The load is locked as soon as the first set is ticked: later max changes never rewrite it.
  if (l && ll.sets.some(Boolean)) {
    if (isAssisted(l)) ll.assistKg = ll.assistKg ?? l.assistKg; else ll.loadKg = ll.loadKg ?? l.loadKg;
    // A swapped exercise with no load yet is seeded from what you lifted (J14).
    if (l.swapped && l.exId) {
      const p = S.profile;
      if (isAssisted(l) && p.exAssist?.[l.exId] == null && ll.assistKg != null) p.exAssist = { ...p.exAssist, [l.exId]: ll.assistKg };
      if (!isAssisted(l) && p.exMax?.[l.exId] == null && ll.loadKg > 0 && l.pctE1RM) {
        p.exMax = { ...p.exMax, [l.exId]: Math.round(ll.loadKg / (l.pctE1RM / 100) * 10) / 10 };
        S.e1rmLog.push({ date: today(), lift: `${l.lift} (${l.name})`, from: null, to: p.exMax[l.exId], why: `seeded from ${ll.loadKg} kg at ${l.pctE1RM}%` });
      }
    }
  }
  commit();
}
function onTap(k, tap) {
  const { ll } = liftLog(k);
  if (tap === 'missed') { ui.openMissed[k] = true; ll.tap = 'missed'; ll.repsGot = ll.repsGot ?? null; }
  else { ll.tap = ll.tap === tap ? null : tap; delete ll.repsGot; delete ui.openMissed[k]; }
  commit();
}
function onReps(k, r) { const { ll } = liftLog(k); ll.tap = 'missed'; ll.repsGot = r; commit(); }

async function onAct(act, ds) {
  if (act === 'close') return closeSheet();
  if (act === 'shift') { toggleShift(S, ds.date); commit(); toast(S.shifts[ds.date] ? 'Shift marked. The week is rearranged.' : 'Shift removed.'); return; }
  if (act === 'tour') {
    const had = !!S.tours?.[ds.date];
    if (!toggleTour(S, ds.date)) { toast('Clear the tour\'s numbers first, then remove it.'); return; }
    commit(); toast(had ? 'Ski tour removed.' : 'Ski tour added. The week is rearranged.'); return;
  }
  if (act === 'tourme') { const { log } = liftLog(ds.k); log.me = ds.on !== '1'; commit(); return; }
  if (act === 'grade') { const { log } = liftLog(ds.k); log.grade = log.grade === ds.g ? null : ds.g; commit(); return; }
  if (act === 'memode') { const { log } = liftLog(ds.k); log.meMode = ds.mode; commit(); return; }
  if (act === 'retest-snooze') { S.settings.retestSnoozeUntil = addDays(today(), 14); commit(); return; }
  if (act === 'done') { const { log } = liftLog(ds.k); log.done = !log.done; commit(); return; }
  if (act === 'mode') { const { log } = liftLog(ds.k); log.mode = log.mode === 'bike' ? 'foot' : 'bike'; commit(); return; }
  if (act === 'start') {
    const d = $('#startDate')?.value || nextMonday(today());
    const start = mondayOf(d);
    try { startCycle(S, { start }); reapplyShifts(S); } catch (e) { ui.tab = 'setup'; render(); toast(`Can't start yet: ${e.message}`); return; }
    const p = currentPos(S); ui.week = p.week; ui.day = p.day; ui.tab = 'week';
    if (weekdayOf(d) !== 0) toast(`Cycles start on a Monday: ${shortDate(start)}.`);
    commit(); return;
  }
  if (act === 'rebuild') {
    try { rebuildCycle(S); } catch (e) { toast(e.message); return; }
    commit(); toast('Cycle rebuilt.'); return;
  }
  if (act === 'restart') {
    const w = +$('#rsWeek').value, m = mondayOf($('#rsDate').value || nextMonday(today()));
    restartFromWeek(S, w, m);
    const p = currentPos(S); ui.week = p.week; ui.day = p.day; ui.tab = 'week';
    commit(); toast(`Week ${w} now starts ${shortDate(m)}.`); return;
  }
  if (act === 'finish') {
    const aet = parseDecimal($('#fcAet').value), lt = parseDecimal($('#fcLt').value), off = parseDecimal($('#fcOff').value) || 0;
    if (!confirmInline('finish')) return;
    if (aet) S.thresholds.push({ date: today(), aet, lt: lt || null });
    finishCycle(S, { e1RM: S.profile.athlete.e1RM, aetBpm: aet || undefined, ltBpm: lt || undefined, weeksOff: off });
    const p = currentPos(S); ui.week = p.week; ui.day = p.day; ui.tab = 'week';
    commit(); toast(`Cycle ${S.cycle.n} planned from ${shortDate(S.cycle.start)}.`); return;
  }
  if (act === 'recal') return openRecal();
  if (act === 'recal-apply') {
    const vals = {};
    document.querySelectorAll('[data-recal]').forEach(i => {
      const v = parseDecimal(i.value);
      if (v == null || Number.isNaN(v) || v < 0) return;
      const lift = i.dataset.recal, x = ui.recalProps[lift];
      vals[lift] = x.kind === 'assisted' ? { assistKg: v } : { startLoad: v, pct: x.pct };
    });
    applyStarts(S, vals, today());
    try { rebuildCycle(S); } catch (e) { toast(e.message); }
    closeSheet(); commit(); toast('Start loads applied, cycle rebuilt.'); return;
  }
  if (act === 'swap-custom') {
    const name = $('#cxName').value.trim(); const inc = parseDecimal($('#cxInc').value) || 2.5;
    if (!name) { toast('Type a name first.'); return; }
    const slot = ui.swapKey.split('|')[2];
    const cid = 'custom_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30);
    S.profile.customEx = { ...S.profile.customEx, [cid]: { name, inc, slot } };
    return doSwap(ui.swapKey, cid);
  }
  if (act === 'backup') return backup();
  if (act === 'import-file') return pickFile();
  if (act === 'paste') {
    openSheet(`<h2>Paste backup</h2><textarea id="pasteBox" rows="8" placeholder="Paste the JSON here"></textarea><div class="row"><button class="btn pri" data-act="paste-go">Import</button><button class="btn" data-act="close">Cancel</button></div>`);
    return;
  }
  if (act === 'paste-go') { const t = $('#pasteBox').value; closeSheet(); return restoreText(t); }
  if (act === 'confirm-yes') { ui.confirmed = ds.what; closeSheet(); onAct(ds.what, ds); return; }
}

// Two-step confirm without browser dialogs.
function confirmInline(what) {
  if (ui.confirmed === what) { ui.confirmed = null; return true; }
  const msgs = { finish: 'Finish this cycle and plan the next one? The finished cycle is archived with its logs.', restore: 'Replace everything on this phone with the backup?' };
  openSheet(`<h2>Are you sure?</h2><p class="note">${msgs[what]}</p><div class="row"><button class="btn pri" data-act="confirm-yes" data-what="${what}">Yes</button><button class="btn" data-act="close">Cancel</button></div>`);
  return false;
}

function backup() {
  const data = JSON.stringify({ app: 'skimo-pwa', v: STATE_VERSION, saved: new Date().toISOString(), state: S }, null, 1);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `skimo-pwa-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  S.lastBackup = today(); commit(false);
  toast('Backup saved. Keep it in Files or iCloud Drive.');
}

function pickFile() {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.json,application/json,text/plain';
  i.onchange = async () => { const f = i.files[0]; if (f) restoreText(await f.text()); };
  i.click();
}

let pendingRestore = null;
function restoreText(text) {
  let o;
  try { o = JSON.parse(text); } catch { toast('That is not a valid backup (JSON could not be read).'); return; }
  if (o && o.app === 'skimo-pwa' && o.state) {
    pendingRestore = o.state;
    openSheet(`<h2>Restore backup?</h2><p class="note">From ${esc(o.saved || 'unknown date')}. This replaces everything on this phone.</p><div class="row"><button class="btn pri" data-act="restore-go">Restore</button><button class="btn" data-act="close">Cancel</button></div>`);
    return;
  }
  if (isV2Backup(o)) {
    const { kept } = importV2(S, o);
    if (S.cycle) { try { rebuildCycle(S); } catch (e) { toast(e.message); } } else reapplyShifts(S);
    commit();
    openSheet(`<h2>Imported from your old app</h2><p class="note">Carried over: ${kept.map(esc).join(', ')}. Old sessions, notes and markings are under History. Check Setup, then start the cycle.</p><button class="btn wide" data-act="close">OK</button>`);
    return;
  }
  toast('Not a Skimo backup.');
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-act="restore-go"]') && pendingRestore) {
    S = { ...emptyState(), ...pendingRestore }; pendingRestore = null;
    if (S.cycle) reapplyShifts(S);
    const p = currentPos(S); if (p) { ui.week = p.week; ui.day = p.day; }
    closeSheet(); commit(); toast('Backup restored.');
  }
});

// Typing: save as you go without re-rendering (keeps focus), validate decimals.
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'ruleQ') { ui.ruleQuery = t.value; const pos = t.selectionStart; render(); const n = $('#ruleQ'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (t.dataset.f && t.dataset.k) {
    const { log } = liftLog(t.dataset.k);
    const v = parseDecimal(t.value);
    const bad = Number.isNaN(v);
    t.classList.toggle('bad', bad);
    if (bad) return;
    log[t.dataset.f] = v;
    if ((t.dataset.f === 'dist' || t.dataset.f === 'inc')) {
      const vert = t.closest('.card').querySelector('[data-f="vert"]');
      const auto = verticalFrom(log.dist, log.inc);
      if (vert) vert.placeholder = auto ?? '—';
    }
    store.save(S); return;
  }
  if (t.dataset.load) {
    const v = parseDecimal(t.value);
    const bad = Number.isNaN(v);
    t.classList.toggle('bad', bad);
    if (bad) return;
    const { ll } = liftLog(t.dataset.load);
    if (t.dataset.assist) ll.assistKg = v; else ll.loadKg = v;
    store.save(S); return;
  }
  if (t.dataset.day) {
    const info = dayInfo(S, t.dataset.day);
    if (t.dataset.df === 'morningHr') { const v = parseDecimal(t.value); t.classList.toggle('bad', Number.isNaN(v)); if (!Number.isNaN(v)) info.morningHr = v; }
    else info[t.dataset.df] = t.value;
    store.save(S); return;
  }
  if (t.dataset.p && !t.dataset.raw) {
    const v = parseDecimal(t.value);
    t.classList.toggle('bad', Number.isNaN(v));
    if (Number.isNaN(v)) return;
    setPath(S.profile, t.dataset.p, v);
    store.save(S);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.focus != null) {
    const f = [...S.profile.focuses]; f[+t.dataset.focus] = t.value || null;
    S.profile.focuses = f.filter(Boolean);
    commit(); return;
  }
  if (t.dataset.pin != null) {
    // The engine takes both lifting days or none (J4); keep a half-filled choice in the UI only.
    const pin = ui.pinDraft || [...(S.profile.availability.strengthDays || [null, null])];
    pin[+t.dataset.pin] = t.value === '' ? null : +t.value;
    ui.pinDraft = pin;
    S.profile.availability.strengthDays = pin.every(x => x != null) ? [...pin] : null;
    if (pin.every(x => x == null) || pin.every(x => x != null)) ui.pinDraft = null;
    commit(); return;
  }
  if (t.id === 'meSteps') {
    const st = parseSteps(t.value);
    t.classList.toggle('bad', st === undefined);
    if (st === undefined) { toast('Write steps like 2x8, 2x10, 1x40'); return; }
    S.profile.athlete.outdoorMeSteps = st; t.value = stepsText(st); store.save(S); return;
  }
  if (t.dataset.raw) { setPath(S.profile, t.dataset.p, t.dataset.raw === 'bool' ? !!t.value : (t.value || null)); commit(); return; }
  if (t.dataset.k && t.dataset.k.endsWith('|TOUR')) { store.save(S); render(); return; }   // tour numbers change what it covers (J15)
  if (t.dataset.p === 'athlete.aetBpm' || t.dataset.p === 'athlete.ltBpm') {
    // A new test result dates the recheck prompt (J18).
    const a = S.profile.athlete, d = today();
    S.thresholds = (S.thresholds || []).filter(x => x.date !== d);
    S.thresholds.push({ date: d, aet: a.aetBpm ?? null, lt: a.ltBpm ?? null });
  }
  if (t.dataset.sep) { S.settings.decimalSep = t.value; commit(); return; }
  // Reformat in place (6.5 -> 6,5) without re-rendering, so focus can move to the next field.
  if (t.dataset.p || t.dataset.f || t.dataset.load || t.dataset.recal) {
    const v = parseDecimal(t.value);
    if (v != null && !Number.isNaN(v) && t.getAttribute('inputmode') === 'decimal') t.value = dec(v);
    store.save(S);
  }
});

function setPath(obj, path, v) {
  const ks = path.split('.');
  let o = obj;
  for (const k of ks.slice(0, -1)) o = o[k] = o[k] ?? {};
  o[ks[ks.length - 1]] = v;
}


window.addEventListener('online', () => render());
window.addEventListener('offline', () => render());
window.addEventListener('pageshow', () => { if (S.cycle) { reapplyShifts(S); render(); } });
import('./engine/index.js').then(m => { window.__engine = m; boot(); });
// Flush pending writes when the app is backgrounded or closed.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.saveNow(S); });
window.addEventListener('pagehide', () => store.saveNow(S));

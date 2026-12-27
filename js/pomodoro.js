// Madriguera, by @dreamofdeathz
import { T } from './i18n.js';
import { h, btn, $, mmss } from './util.js';
import { load, save, nextState, dur } from './pomo-core.js';
const NAMES = { focus: 'Enfoque', short: 'Descanso', long: 'Descanso largo' };
let s, asked = 0;
const left = () => s.running ? Math.max(0, s.endsAt - Date.now()) : s.left;

export const getPomo = () => s;
export async function setConf(k, v) {
  s = await load(); s.conf[k] = v;
  if (!s.running && k === s.phase) s.left = dur(s);
  await save(s); draw();
}
async function toggle() {
  s = await load();
  if (s.running) { s.left = left(); s.running = false; s.endsAt = 0; } else { s.running = true; s.endsAt = Date.now() + s.left; }
  await save(s); draw();
}
const reset = async () => { s = await load(); Object.assign(s, { running: false, endsAt: 0, left: dur(s) }); await save(s); draw(); };
const skip = async () => { s = await load(); const run = s.running; s = nextState(s, false); if (run) { s.running = true; s.endsAt = Date.now() + s.left; } await save(s); draw(); };

export function drawPomo() { if (s) draw(); }
function draw() {
  $('#pomo').dataset.phase = s.phase;
  $('#pphase').textContent = T(NAMES[s.phase]);
  $('#pdone').textContent = s.done ? T('{0} hoy', s.done) : '';
  $('#pbtns').replaceChildren(btn('reset', T('Reiniciar'), reset), btn(s.running ? 'pause' : 'play', s.running ? T('Pausar') : T('Empezar'), toggle, 'main'), btn('skip', T('Saltar fase'), skip));
  tick();
}
function tick() {
  if (!s) return;
  const l = left(), txt = mmss(Math.ceil(l / 1000)), el = $('#ptime');
  if (el.textContent !== txt) el.textContent = txt;
  const n = Math.ceil(l / dur(s) * 20);
  [...$('#pbar').children].forEach((c, i) => c.classList.toggle('on', i < n));
  document.title = s.running ? `${txt} ${T(NAMES[s.phase])}` : T('Nueva pestaña');
  if (s.running && l <= 0 && Date.now() - asked > 3000) { asked = Date.now(); chrome.runtime.sendMessage({ to: 'sw', cmd: 'pomo-finish' }).catch(() => {}); }
}
export async function initPomo() {
  $('#pbar').append(...Array.from({ length: 20 }, () => h('i')));
  s = await load(); draw();
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.pomo) load().then(x => { s = x; draw(); }); });
  setInterval(tick, 250);
}

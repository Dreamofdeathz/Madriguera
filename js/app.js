// Madriguera, by @dreamofdeathz
import { T, lang, setLang } from './i18n.js';
import { h, icon, $, COLORS } from './util.js';
import { cfg, loadCfg, onConfig } from './config.js';
import { initSearch } from './search.js';
import { initFavs, loadFavs, drawFavs } from './favs.js';
import { drawWeather } from './weather.js';
import { initPomo, drawPomo } from './pomodoro.js';
import { initMusic, drawMusic, addMusic, nowPlaying } from './music.js';
import { initWalls, applyWall, nextWall, addWalls } from './walls.js';
import { openSettings } from './settings.js';

const root = document.documentElement;
const FIXED = { '#clock': ['aria-label', 'Reloj'], '#pomo': ['aria-label', 'Pomodoro'], '#fav': ['aria-label', 'Favoritos'], '#weather': ['aria-label', 'Clima'], '#music': ['aria-label', 'Música'], '#engine': ['title', 'Cambiar motor (Alt + flechas)'], '#q': ['aria-label', 'Buscar o escribir una dirección'], '#sug': ['aria-label', 'Favoritos que coinciden'], '#tray': ['aria-label', 'Página'], '#settings': ['aria-label', 'Ajustes'], '#bnext': ['title', 'Siguiente fondo'], '#bwall': ['title', 'Fondos'], '#brest': ['title', 'Salvapantallas'], '#bset': ['title', 'Ajustes'] };
function look() {
  setLang(cfg.lang); root.lang = lang();
  for (const [s, [a, k]] of Object.entries(FIXED)) { $(s).setAttribute(a, T(k)); if (s[1] === 'b') $(s).setAttribute('aria-label', T(k)); }
  root.style.setProperty('--accent', COLORS[cfg.accent] || COLORS.peach);
  root.style.setProperty('--alpha', cfg.opacity + '%');
  root.style.setProperty('--tblur', cfg.blur + 'px');
  root.classList.toggle('tintcover', cfg.tintCover);
  for (const k in cfg.show) $('#' + { clock: 'clock', pomo: 'pomo', search: 'search', fav: 'fav', weather: 'weather', music: 'music' }[k]).hidden = !cfg.show[k];
}
function clock() {
  const d = new Date(), H = cfg.h24 ? d.getHours() : d.getHours() % 12 || 12, hh = String(H).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
  const set = (s, v) => { const e = $(s); if (e.textContent !== v) e.textContent = v; };
  set('#hh', hh); set('#mm', mm); set('#rh', hh); set('#rm', mm);
  const date = d.toLocaleDateString(lang(), { weekday: 'long', day: 'numeric', month: 'long' }) + (cfg.h24 ? '' : lang() === 'en' ? (d.getHours() < 12 ? ', AM' : ', PM') : d.getHours() < 12 ? ', a. m.' : ', p. m.');
  set('#date', date); set('#rdate', date);
  if (resting) set('#rnow', nowPlaying()?.filter(Boolean).join(', ') || '');
}

/* Salvapantallas */
let resting = false, last = Date.now(), since = 0, from = null;
function rest(on, full) {
  if (on === resting) return;
  if (on && document.querySelector('dialog[open]')) return;
  resting = on; since = Date.now(); from = null; document.body.classList.toggle('rest', on); $('#desk').inert = on; $('#rest').setAttribute('aria-hidden', !on);
  if (on) { move(); if (full) root.requestFullscreen?.().catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen();
  clock();
}
const move = () => { const r = $('#rest'); r.style.setProperty('--x', Math.random() * 12 - 6 + 'vw'); r.style.setProperty('--y', Math.random() * 16 - 8 + 'vh'); };
for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, ev => { last = Date.now(); if (resting && Date.now() - since > 400) { ev.type === 'keydown' && ev.preventDefault(); rest(false); } }, { passive: false, capture: true });
addEventListener('pointermove', e => {
  last = Date.now(); if (!resting || Date.now() - since < 1200) return;
  from ??= [e.clientX, e.clientY]; if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) rest(false);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = Date.now(); clock(); drawWeather(); } });

/* Arrastrar archivos a la página */
addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', e => {
  const f = [...e.dataTransfer.files]; if (!f.length) return; e.preventDefault();
  const w = f.filter(x => /^(image|video)\//.test(x.type)), m = f.filter(x => !w.includes(x));
  if (w.length) addWalls(w); if (m.length) addMusic(m);
});

await loadCfg();
for (const [id, ic, f] of [['#bwall', 'image', () => openSettings('fondos')], ['#bnext', 'next', () => nextWall()], ['#brest', 'moon', () => rest(true, true)], ['#bset', 'gear', () => openSettings()]]) { $(id).append(icon(ic)); $(id).onclick = f; }
$('#settings').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
look(); clock();
const drawEngine = initSearch(); drawEngine();
onConfig(() => { look(); clock(); drawEngine(); drawFavs(); drawMusic(); drawWeather(); drawPomo(); applyWall(); });
document.body.classList.add('ready');
setInterval(() => { clock(); if (resting) { if (Date.now() - since > 60e3) { since = Date.now(); move(); } } else if (cfg.idle && !document.hidden && Date.now() - last > cfg.idle * 60e3) rest(true); }, 1000);
setInterval(() => { if (!document.hidden) drawWeather(); }, 5 * 60e3);
initFavs();
await Promise.allSettled([initWalls(), loadFavs().then(drawFavs), initPomo(), initMusic(), drawWeather()]).then(r => r.forEach(x => x.reason && console.error(x.reason)));

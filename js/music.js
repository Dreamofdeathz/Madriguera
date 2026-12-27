// Madriguera, by @dreamofdeathz
import { T } from './i18n.js';
import { h, icon, btn, $, mmss, pickFiles, thumb, toast } from './util.js';
import { cfg, saveCfg } from './config.js';
import * as db from './db.js';
import { readTags } from './tags.js';

const YTM = { origins: ['https://music.youtube.com/*'] };
const bc = new BroadcastChannel('music');
const AUDIO = /\.(mp3|flac|ogg|oga|opus|m4a|aac|wav|weba|webm)$/i;
let st = { id: null, t: 0, d: 0, vol: .8, shuffle: false, repeat: 'all', ...JSON.parse(localStorage.music || '{}'), playing: false };
let tracks = [], arts = new Map(), yt = { status: 'off' }, ytArt = { src: null, data: null };
export const trackCount = () => tracks.length;
export const nowPlaying = () => { if (cfg.source === 'ytm') return yt.playing ? [yt.title, yt.artist] : null; const t = tracks.find(x => x.id === st.id); return st.playing && t ? [t.title, t.artist] : null; };

/* ---------- música local ---------- */
async function send(cmd, arg) {
  try { await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Reproducir tu música local' }); } catch { /* ya existe */ }
  if (/^(toggle|open|next|prev)$/.test(cmd) && !st.playing && yt.playing) ytm('toggle');
  bc.postMessage({ cmd, arg });
}
bc.onmessage = ({ data }) => {
  if (data.library) return loadTracks();
  if (!data.state) return;
  const p = st; st = data.state;
  if (st.error && st.error !== p.error) toast(T(st.error));
  if (cfg.source !== 'local') return;
  if (p.id !== st.id || p.playing !== st.playing || p.shuffle !== st.shuffle || p.repeat !== st.repeat) drawMusic(); else progress(st.t, st.d);
};
async function loadTracks() {
  tracks = (await db.all('tracks')).sort((a, b) => a.title.localeCompare(b.title));
  for (const [id, u] of arts) if (!tracks.some(t => t.id === id)) { URL.revokeObjectURL(u); arts.delete(id); }
  drawMusic();
}
const art = t => { if (!t?.art) return null; if (!arts.has(t.id)) arts.set(t.id, URL.createObjectURL(t.art)); return arts.get(t.id); };
const changed = async () => { await loadTracks(); bc.postMessage({ library: 1 }); bc.postMessage({ cmd: 'reload' }); };

export async function addMusic(files) {
  files = files.filter(f => f.type.startsWith('audio/') || AUDIO.test(f.name));
  if (!files.length) return toast(T('No hay archivos de audio en esa selección.'));
  let n = 0; const have = new Set(tracks.map(t => t.id));
  for (const f of files) {
    const id = `t:${f.name}:${f.size}`; if (have.has(id)) continue;
    const g = await readTags(f); let a = null;
    if (g.pic?.length) try { a = await thumb(await createImageBitmap(new Blob([g.pic])), 256, 256); } catch { /* carátula rara */ }
    try { await db.add('tracks', { id, title: g.title, artist: g.artist, art: a }, f); have.add(id); n++; }
    catch { toast(T('No queda espacio en el disco para guardar más música.')); break; }
    if (files.length > 5) toast(T('Guardando {0} de {1}', n, files.length));
  }
  await changed(); toast(n === 1 ? T('1 canción añadida') : T('{0} canciones añadidas', n));
}
export async function clearMusic() { for (const t of tracks) await db.del('tracks', t.id); await changed(); }

/* ---------- mando de YouTube Music ---------- */
// Se ejecuta dentro de TU pestaña de YouTube Music. Solo lee la canción y maneja el reproductor.
// Usa el reproductor interno, que responde aunque la pestaña esté en segundo plano; si no reacciona, pulsa el botón.
async function inPage(cmd, arg) {
  const q = s => document.querySelector('ytmusic-player-bar')?.querySelector(s);
  const mp = document.getElementById('movie_player'), call = (f, ...a) => { try { return mp?.[f]?.(...a); } catch { /* sin reproductor */ } };
  const press = s => { const b = q(s); (b?.querySelector('button') || b)?.click(); };
  const sec = s => s.trim().split(':').reduce((a, b) => a * 60 + +b, 0) || 0, num = x => Number.isFinite(x) ? x : 0;
  const read = () => {
    const vs = [...document.querySelectorAll('video')], v = vs.find(x => !x.paused) || vs[0], ps = call('getPlayerState'), md = navigator.mediaSession?.metadata;
    const [a, b] = (q('.time-info')?.textContent || '').split('/'), api = ps > 0 && ps < 4;
    const title = md?.title || q('.title')?.textContent.trim() || '';
    return {
      status: title ? 'ok' : q('.next-button') ? 'idle' : 'loading', title,
      artist: (md?.artist || q('.byline')?.textContent || '').split('•')[0].trim(),
      playing: api ? ps !== 2 : !!v && !v.paused,
      t: api ? num(call('getCurrentTime')) : num(v?.currentTime) || sec(a || ''), d: (api ? num(call('getDuration')) : num(v?.duration)) || sec(b || ''),
      img: md?.artwork?.at(-1)?.src || q('img.image')?.src || null, id: call('getVideoData')?.video_id
    };
  };
  const was = read();
  if (cmd === 'state' || was.status !== 'ok') return was;
  const to = arg * was.d;
  const done = { toggle: s => s.playing !== was.playing, seek: s => Math.abs(s.t - to) < 4, next: s => s.id !== was.id || s.title !== was.title, prev: s => s.id !== was.id || s.title !== was.title || s.t < was.t }[cmd];
  const until = async ms => { const end = Date.now() + ms; do { await new Promise(r => setTimeout(r, 80)); if (done(read())) return true; } while (Date.now() < end); return false; };
  const ways = {
    toggle: [() => call(was.playing ? 'pauseVideo' : 'playVideo'), () => press('#play-pause-button, .play-pause-button')],
    seek: [() => call('seekTo', to, true), () => { const v = document.querySelector('video'); if (v) v.currentTime = to; }],
    next: [() => call('nextVideo'), () => press('.next-button')],
    prev: [() => call('previousVideo'), () => press('.previous-button')]
  }[cmd];
  let ok = false;
  for (const w of ways) { w(); if (ok = await until(cmd === 'next' || cmd === 'prev' ? 2500 : 1200)) break; }
  return { ...read(), failed: !ok };
}
async function inPageArt(src) {
  try { const b = await (await fetch(src, { cache: 'force-cache', credentials: 'omit', signal: AbortSignal.timeout(6000) })).blob(); if (b.size > 2e6 || !b.type.startsWith('image/')) return null; return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); }); } catch { return null; }
}
// Si hay varias pestañas: primero la que suena, luego la última que usaste.
async function ytTab() {
  const l = await chrome.tabs.query({ url: YTM.origins });
  return l.sort((a, b) => !!b.audible - !!a.audible || !!a.discarded - !!b.discarded || (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
}
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(T('La pestaña no responde'))), ms))]);
const exec = async (tab, func, args, ms = 4000) => (await limit(chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args, world: 'MAIN', injectImmediately: true }), ms))[0]?.result;
let ytBusy = false, ytDrawn = '';
function ytShow() {
  if (cfg.source !== 'ytm') { ytDrawn = ''; return; }
  const now = JSON.stringify([yt.status, yt.title, yt.artist, yt.playing, yt.error, ytArt.data?.length]);
  if (now !== ytDrawn || !$('#player').children.length) drawMusic(); else progress(yt.t, yt.d);
}
// La carátula va aparte: si tarda o Brave la bloquea, el resto funciona igual.
async function ytCover(tab) {
  const src = yt.img; if (src === ytArt.src) return;
  ytArt = { src, data: null }; if (!src) return;
  const data = await exec(tab, inPageArt, [src], 8000).catch(() => null);
  if (ytArt.src === src && /^data:image\//.test(data || '')) { ytArt.data = data; ytShow(); }
}
let ytTurn = 0;
async function ytm(cmd = 'state', arg = 0) {
  if (cmd === 'state' && ytBusy) return;
  const turn = ++ytTurn, was = yt;
  ytBusy = true;
  // Respuesta inmediata en pantalla mientras la pestaña obedece.
  if (cmd === 'toggle') { yt = { ...yt, playing: !yt.playing }; ytShow(); }
  if (cmd === 'seek') { yt = { ...yt, t: arg * yt.d }; ytShow(); }
  let n;
  try {
    if (!await chrome.permissions.contains(YTM)) n = { status: 'off' };
    else {
      const tab = await ytTab();
      if (!tab) n = { status: 'closed' };
      else if (tab.discarded) n = { status: 'asleep' };
      else {
        if (cmd === 'toggle' && !was.playing && st.playing) bc.postMessage({ cmd: 'pause' });
        n = await exec(tab, inPage, [cmd, arg], cmd === 'state' ? 4000 : 12000) || { status: 'loading' };
        if (turn === ytTurn && n.failed) toast(cmd === 'toggle' && !was.playing ? T('YouTube Music no ha empezado. Pulsa reproducir una vez en su pestaña y prueba de nuevo.') : T('YouTube Music no ha respondido. Recarga su pestaña y prueba de nuevo.'));
      }
      if (turn === ytTurn && n.status === 'ok') { yt = n; ytCover(tab); }
    }
  } catch (e) { n = { status: 'error', error: e.message }; }
  if (turn !== ytTurn) return; // ya hay una orden más reciente
  yt = n; ytBusy = false; ytShow();
}
async function openYtm() {
  const t = await chrome.permissions.contains(YTM) && await ytTab();
  if (t) { await chrome.tabs.update(t.id, { active: true }); chrome.windows.update(t.windowId, { focused: true }); }
  else chrome.tabs.create({ url: 'https://music.youtube.com/', pinned: true });
}
export const ytmAllowed = () => chrome.permissions.contains(YTM);
export const revokeYtm = async () => { await chrome.permissions.remove(YTM); await ytm(); };

/* ---------- interfaz ---------- */
function progress(t, d) {
  const r = $('#seek'); if (!r) return;
  if (!r.matches(':active')) { r.value = d ? t / d * 1000 : 0; r.style.setProperty('--v', (d ? t / d * 100 : 0) + '%'); }
  $('#tnow').textContent = mmss(t); $('#tdur').textContent = mmss(d);
}
function card({ cover, title, artist, playing, t, d, act, local }) {
  const seek = h('input', { type: 'range', id: 'seek', min: '0', max: '1000', step: '1', 'aria-label': T('Posición de la canción'), onchange: e => act('seek', e.target.value / 1000), oninput: e => e.target.style.setProperty('--v', e.target.value / 10 + '%') });
  const rep = { all: ['repeat', T('Repetir todo')], one: ['one', T('Repetir una')], off: ['repeat', T('Sin repetir')] }[st.repeat];
  const box = [h('div', { class: 'now' }, h('div', { class: 'cover' }, cover ? h('img', { src: cover, alt: '' }) : icon('note')), h('div', { class: 'meta' }, h('strong', { title }, title), h('span', {}, artist || ''))),
    h('div', { class: 'seek' }, h('span', { id: 'tnow' }), seek, h('span', { id: 'tdur' })),
    h('div', { class: 'ctl' }, local ? btn('shuffle', T('Aleatorio'), () => act('shuffle'), st.shuffle ? 'on' : '') : h('span', { class: 'ib' }), btn('prev', T('Anterior'), () => act('prev')), btn(playing ? 'pause' : 'play', playing ? T('Pausar') : T('Reproducir'), () => act('toggle'), 'main'), btn('next', T('Siguiente'), () => act('next')), local ? btn(rep[0], rep[1], () => act('repeat'), st.repeat !== 'off' ? 'on' : '') : btn('open', T('Ir a YouTube Music'), openYtm))];
  queueMicrotask(() => progress(t, d));
  return box;
}
const note = (text, ...b) => h('div', { class: 'mnote' }, icon('note'), h('p', {}, text), h('div', { class: 'row' }, b));
const B = (label, onclick, pri) => h('button', { type: 'button', class: 'b' + (pri ? ' pri' : ''), onclick }, label);

export function drawMusic() {
  const el = $('#player'); if (!cfg.show.music) return;
  for (const b of $('#msrc').children) b.setAttribute('aria-pressed', String(b.dataset.s === cfg.source));
  if (cfg.source === 'ytm') {
    ytDrawn = JSON.stringify([yt.status, yt.title, yt.artist, yt.playing, yt.error, ytArt.data?.length]);
    const m = {
      off: () => note(T('Controla desde aquí tu pestaña de YouTube Music. El navegador te pedirá permiso solo para ese sitio.'), B(T('Conectar'), async () => { if (await chrome.permissions.request(YTM)) ytm(); else toast(T('Sin ese permiso no se puede leer la canción ni usar los controles.')); }, true)),
      closed: () => note(T('No hay ninguna pestaña de YouTube Music abierta.'), B(T('Abrir YouTube Music'), openYtm, true)),
      loading: () => note(T('Esperando a la pestaña de YouTube Music.'), B(T('Ir a la pestaña'), openYtm)),
      asleep: () => note(T('El navegador ha dormido la pestaña de YouTube Music para ahorrar memoria.'), B(T('Despertarla'), openYtm, true)),
      error: () => note(T('No se puede leer la pestaña de YouTube Music. Recárgala y vuelve aquí. Detalle: {0}', yt.error), B(T('Ir a la pestaña'), openYtm, true)),
      idle: () => note(T('Elige algo para escuchar en YouTube Music.'), B(T('Ir a la pestaña'), openYtm, true))
    }[yt.status];
    return el.replaceChildren(...(m ? [m()] : [...card({ cover: ytArt.data, ...yt, act: ytm }), h('p', { class: 'hint' }, T('Suena en tu pestaña de YouTube Music.'))]));
  }
  if (!tracks.length) return el.replaceChildren(note(T('Añade tu música o arrástrala aquí. Se queda en este equipo.'), B(T('Archivos'), async () => addMusic(await pickFiles('audio/*,.flac,.opus,.m4a')), true), B(T('Carpeta'), async () => addMusic(await pickFiles('', { dir: true })))));
  const t = tracks.find(x => x.id === st.id) || tracks[0], top = $('#tracks')?.scrollTop || 0;
  const list = h('div', { id: 'tracks' }, tracks.map(x => h('button', { type: 'button', class: x.id === st.id ? 'cur' : '', 'aria-current': x.id === st.id ? 'true' : null, onclick: () => send(x.id === st.id ? 'toggle' : 'open', x.id) }, h('span', {}, x.title), h('small', {}, x.artist))));
  el.replaceChildren(...card({ cover: art(t), title: t.title, artist: t.artist, playing: st.playing, t: t.id === st.id ? st.t : 0, d: t.id === st.id ? st.d : 0, act: send, local: true }),
    h('label', { class: 'vol' }, icon('vol'), h('input', { type: 'range', min: '0', max: '100', value: String(st.vol * 100), style: { '--v': st.vol * 100 + '%' }, 'aria-label': T('Volumen'), oninput: e => { e.target.style.setProperty('--v', e.target.value + '%'); st.vol = e.target.value / 100; send('vol', st.vol); } })), list);
  list.scrollTop = top;
}
export async function initMusic() {
  $('#msrc').append(...[['local', 'Local'], ['ytm', 'YouTube Music']].map(([s, l]) => h('button', { type: 'button', 'data-s': s, onclick: () => { cfg.source = s; saveCfg(); if (s === 'ytm') ytm(); } }, l)));
  await loadTracks(); bc.postMessage({ cmd: 'ping' });
  if (cfg.source === 'ytm') ytm();
  setInterval(() => { if (cfg.source === 'ytm' && cfg.show.music && document.visibilityState === 'visible') ytm(); }, 1000);
}

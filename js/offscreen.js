// Madriguera, by @dreamofdeathz
// Documento oculto que reproduce la música: sigue sonando al cambiar o cerrar pestañas.
import * as db from './db.js';
const bc = new BroadcastChannel('music');
const a = new Audio();
let tracks = [], url = null, lastSave = 0, history = [];
let st = { id: null, t: 0, d: 0, vol: .8, shuffle: false, repeat: 'all', ...JSON.parse(localStorage.music || '{}'), playing: false, error: null };
a.volume = st.vol;

function emit() {
  st.playing = !a.paused && !a.ended;
  if (a.src) { st.t = a.currentTime; if (isFinite(a.duration)) st.d = a.duration; }
  localStorage.music = JSON.stringify(st);
  bc.postMessage({ state: st });
}
const reload = async () => { tracks = (await db.all('tracks')).sort((x, y) => x.title.localeCompare(y.title)); };
const ready = reload();

async function open(id, t = 0) {
  const tr = tracks.find(x => x.id === id);
  const blob = tr && await db.file(id);
  if (!blob) return false;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob);
  a.src = url;
  if (t) a.currentTime = t;
  Object.assign(st, { id, t, d: 0, error: null });
  const art = tr.art ? [{ src: await dataUrl(tr.art), sizes: '256x256' }] : [];
  navigator.mediaSession.metadata = new MediaMetadata({ title: tr.title, artist: tr.artist || '', artwork: art });
  return true;
}
const dataUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

async function play() {
  if (!a.src && !(await open(st.id, st.t)) && !(tracks[0] && await open(tracks[0].id))) return;
  try { await a.play(); } catch (e) { if (e.name !== 'AbortError') st.error = 'No se puede reproducir este archivo.'; }
  emit();
}
function pick(dir) {
  if (!tracks.length) return null;
  if (st.shuffle) {
    if (dir < 0 && history.length) return history.pop();
    if (tracks.length > 1) {
      let x; do x = tracks[Math.random() * tracks.length | 0].id; while (x === st.id);
      return x;
    }
  }
  const i = tracks.findIndex(x => x.id === st.id);
  return tracks[(i + dir + tracks.length) % tracks.length].id;
}
async function step(dir) {
  if (dir < 0 && a.currentTime > 4) { a.currentTime = 0; return emit(); }
  const id = pick(dir);
  if (id) { if (dir > 0 && st.id) history = [...history, st.id].slice(-50); await open(id); await play(); }
}
const cmds = {
  toggle: () => a.paused ? play() : a.pause(),
  play, pause: () => a.pause(),
  next: () => step(1), prev: () => step(-1),
  open: async id => { if (await open(id)) await play(); },
  seek: async f => { if (!a.src) await open(st.id, st.t); if (isFinite(a.duration)) a.currentTime = f * a.duration; else a.addEventListener('loadedmetadata', () => { a.currentTime = f * a.duration; }, { once: true }); },
  vol: v => { st.vol = a.volume = v; },
  shuffle: () => { st.shuffle = !st.shuffle; history = []; },
  repeat: () => { st.repeat = { all: 'one', one: 'off', off: 'all' }[st.repeat]; },
  reload: async () => {
    await reload();
    if (st.id && !tracks.some(t => t.id === st.id)) { a.pause(); a.removeAttribute('src'); a.load(); Object.assign(st, { id: null, t: 0, d: 0 }); }
  },
  ping: () => {}
};
bc.onmessage = async ({ data }) => { if (data.cmd && cmds[data.cmd]) { await ready; await cmds[data.cmd](data.arg); emit(); } };
a.onplay = a.onpause = a.onloadedmetadata = a.onseeked = emit;
a.ontimeupdate = () => { if (Date.now() - lastSave > 450) { lastSave = Date.now(); emit(); } };
a.onerror = () => { if (a.getAttribute('src')) { st.error = 'No se puede reproducir este archivo.'; emit(); } };
a.onended = () => {
  const last = tracks.findIndex(x => x.id === st.id) === tracks.length - 1;
  if (st.repeat === 'one') { a.currentTime = 0; play(); }
  else if (st.repeat === 'off' && last && !st.shuffle) { a.currentTime = 0; emit(); }
  else step(1);
};
const ms = navigator.mediaSession;
ms.setActionHandler('play', play); ms.setActionHandler('pause', () => a.pause());
ms.setActionHandler('nexttrack', () => step(1)); ms.setActionHandler('previoustrack', () => step(-1));

function chime() {
  const c = new AudioContext(), t0 = c.currentTime + .05;
  [523.25, 659.25, 783.99].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = t0 + i * .22;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.5);
  });
  setTimeout(() => c.close(), 3000);
}
chrome.runtime.onMessage.addListener(m => { if (m?.to === 'offscreen' && m.cmd === 'chime') chime(); });

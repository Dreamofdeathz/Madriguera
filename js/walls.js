// Madriguera, by @dreamofdeathz
import { T } from './i18n.js';
import { h, icon, btn, $, thumb, toast, pickFiles } from './util.js';
import { cfg, saveCfg } from './config.js';
import * as db from './db.js';
export const BUILTIN = [['fuji', 'Calle del Fuji'], ['ciudad', 'Ciudad de noche']].map(([id, name]) => ({ id: 'b:' + id, name, src: `walls/${id}.jpg` }));
let mine = [], shown = null, url = null, thumbs = new Map(), token = 0;
const list = () => [...BUILTIN, ...mine];
const rot = () => list().filter(w => !cfg.wall.off.includes(w.id));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

async function show(id) {
  if (id === shown) return;
  const w = list().find(x => x.id === id) || BUILTIN[0], my = ++token;
  let src = w.src, u = null;
  if (!src) { const b = await db.file(w.id); if (!b) return; src = u = URL.createObjectURL(b); }
  const el = w.video ? h('video', { muted: true, loop: true, playsInline: true, autoplay: !reduced.matches }) : h('img', { alt: '' });
  const drop = () => { if (u) URL.revokeObjectURL(u); };
  await new Promise(r => { el[w.video ? 'onloadeddata' : 'onload'] = r; el.onerror = r; el.src = src; });
  if (my !== token) return drop();
  shown = w.id; localStorage.wall = w.id;
  const box = $('#wall'), old = [...box.children], ou = url; url = u;
  box.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  setTimeout(() => { old.forEach(o => { if (o.pause) { o.pause(); o.removeAttribute('src'); } o.remove(); }); if (ou) URL.revokeObjectURL(ou); }, 700);
}
export function nextWall(dir = 1) {
  const l = rot(); if (!l.length) return;
  const i = l.findIndex(w => w.id === shown), n = l[(i + dir + l.length) % l.length];
  localStorage.wallAt = Date.now();
  if (cfg.wall.mode === 'fixed') { cfg.wall.current = n.id; saveCfg(); }
  show(n.id);
}
export function applyWall() {
  document.documentElement.style.setProperty('--dim', cfg.wall.dim / 100);
  document.documentElement.style.setProperty('--wblur', cfg.wall.blur + 'px');
  if (cfg.wall.mode === 'fixed') show(cfg.wall.current); else if (!shown || !list().some(w => w.id === shown)) show(localStorage.wall || cfg.wall.current);
}
export async function addWalls(files) {
  files = files.filter(f => /^(image|video)\//.test(f.type));
  if (!files.length) return toast(T('Elige fotos (JPG, PNG, WebP, GIF, AVIF) o vídeos (MP4, WebM).'));
  let n = 0, last; const bad = [];
  for (const f of files) {
    const video = f.type.startsWith('video/'); let t;
    try {
      if (!video) t = await thumb(await createImageBitmap(f), 320, 180);
      else {
        const v = h('video', { muted: true, preload: 'auto' }), u = URL.createObjectURL(f);
        try {
          await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); v.src = u; });
          if (!v.videoWidth) throw 0;
          await new Promise(r => { v.onseeked = r; setTimeout(r, 3000); v.currentTime = Math.min(1, (v.duration || 0) / 2); });
          t = await thumb(v, 320, 180);
        } finally { URL.revokeObjectURL(u); }
      }
    } catch { bad.push(f.name); continue; }
    const w = { id: `u:${Date.now()}-${n}`, name: f.name, video, thumb: t };
    try { await db.add('walls', w, f); } catch { toast(T('No queda espacio en el disco para ese archivo.')); break; }
    mine.push(w); last = w; n++;
  }
  if (last) { cfg.wall.current = last.id; await saveCfg(); show(last.id); }
  if (bad.length) toast(T('El navegador no puede leer: {0}', bad.join(', '))); else if (n) toast(n === 1 ? T('Fondo añadido') : T('{0} fondos añadidos', n));
}
export function wallPanel(redraw) {
  const active = cfg.wall.mode === 'fixed' ? cfg.wall.current : shown;
  return h('div', { class: 'walls' },
    h('button', { type: 'button', class: 'wadd', onclick: async () => { await addWalls(await pickFiles('image/*,video/*')); redraw(); } }, icon('plus'), h('span', {}, T('Añadir fotos o vídeos'))),
    list().map(w => {
      if (w.thumb && !thumbs.has(w.id)) thumbs.set(w.id, URL.createObjectURL(w.thumb));
      const inRot = !cfg.wall.off.includes(w.id);
      return h('div', { class: 'wt' + (w.id === active ? ' cur' : '') },
        h('button', { type: 'button', class: 'pick', title: T(w.name), 'aria-label': T('Usar {0}', T(w.name)), onclick: () => { cfg.wall.current = w.id; saveCfg(); show(w.id); shown = w.id; redraw(); } }, h('img', { src: w.src || thumbs.get(w.id), alt: '' })),
        w.video && h('span', { class: 'vid' }, icon('film')),
        cfg.wall.mode !== 'fixed' && btn('check', inRot ? T('Sacar de la rotación') : T('Incluir en la rotación'), () => { cfg.wall.off = inRot ? [...cfg.wall.off, w.id] : cfg.wall.off.filter(x => x !== w.id); saveCfg(); redraw(); }, 'inrot' + (inRot ? ' on' : '')),
        !w.src && btn('x', T('Eliminar {0}', w.name), async () => {
          await db.del('walls', w.id); mine = mine.filter(x => x !== w);
          if (cfg.wall.current === w.id) cfg.wall.current = BUILTIN[0].id;
          if (shown === w.id) shown = null; saveCfg(); redraw();
        }, 'rm'));
    }));
}
export async function initWalls() {
  mine = await db.all('walls');
  if (!list().some(w => w.id === cfg.wall.current)) { cfg.wall.current = BUILTIN[0].id; saveCfg(); } // fondo de una versión anterior
  applyWall();
  if (cfg.wall.mode === 'tab') { const l = rot().filter(w => w.id !== localStorage.wall); if (l.length) show(l[Math.random() * l.length | 0].id); }
  setInterval(() => { if (cfg.wall.mode === 'timer' && document.visibilityState === 'visible' && Date.now() - (+localStorage.wallAt || 0) > cfg.wall.every * 60e3) nextWall(); }, 5000);
  document.addEventListener('visibilitychange', () => { const v = $('#wall video:last-child'); if (v && !reduced.matches) document.hidden ? v.pause() : v.play().catch(() => {}); });
}

// Madriguera, by @dreamofdeathz
import { T } from './i18n.js';
import { h, icon, btn, $, COLORS, pickFiles, thumb, toast } from './util.js';
import { cfg, saveCfg } from './config.js';

let groups = [], flat = [], editing = false, blank = null;
export const bookmarkList = () => flat;
export const allGroups = () => groups;
const ok = u => /^https?:/i.test(u || '');
const favUrl = u => `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(u)}&size=64`;

// El navegador devuelve un globo genérico si no tiene el icono: lo detectamos para mostrar una letra.
const pixels = img => { const c = new OffscreenCanvas(16, 16), x = c.getContext('2d'); x.drawImage(img, 0, 0, 16, 16); return x.getImageData(0, 0, 16, 16).data.join(); };
const blankReady = new Promise(r => { const i = new Image(); i.onload = () => { try { blank = pixels(i); } catch {} r(); }; i.onerror = r; i.src = favUrl('https://sin-icono.invalid/'); });

const generic = new Set(); // webs sin icono guardado, para no parpadear al redibujar
const names = Object.keys(COLORS);
const autoColor = s => { let n = 0; for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0; return names[n % names.length]; };

export function favIcon(b) {
  const o = cfg.fav.over[b.id] || {}, host = (() => { try { return new URL(b.url).hostname.replace(/^www\./, ''); } catch { return b.title; } })();
  const el = h('span', { class: 'fi c-' + (o.color || autoColor(host)) });
  const letter = () => { el.classList.add('letter'); el.textContent = (o.letter || [...(b.title || host)][0] || '?').toUpperCase(); };
  if (o.img) { el.append(h('img', { src: o.img, alt: '' })); if (cfg.fav.icons === 'tint') el.classList.add('tint'); }
  else if (o.letter || cfg.fav.icons === 'letter') letter();
  else {
    const img = h('img', { alt: '', loading: 'lazy' });
    if (cfg.fav.icons === 'tint') el.classList.add('tint');
    if (generic.has(b.url)) { letter(); return el; }
    img.className = 'wait';
    img.onload = async () => { await blankReady; try { if (blank && pixels(img) === blank) { generic.add(b.url); return letter(); } } catch {} img.className = ''; };
    img.onerror = letter; img.src = favUrl(b.url); el.append(img);
  }
  return el;
}

export async function loadFavs() {
  const [root] = await chrome.bookmarks.getTree();
  const found = [];
  (function walk(n) {
    const items = (n.children || []).filter(c => ok(c.url)).map(c => ({ id: c.id, title: c.title || new URL(c.url).hostname, url: c.url }));
    if (items.length) found.push({ id: n.id, title: n.title || T('Favoritos'), items });
    (n.children || []).filter(c => c.children).forEach(walk);
  })(root);
  const real = found.flatMap(g => g.items);
  const pinned = [...cfg.fav.custom.map(c => ({ ...c, custom: true })), ...real.filter(b => cfg.fav.pinned.includes(b.id))];
  groups = pinned.length || !found.length ? [{ id: 'home', title: '', items: pinned }, ...found] : found;
  const seen = new Set();
  flat = [...cfg.fav.custom, ...real].filter(b => !seen.has(b.url) && seen.add(b.url)).map(b => ({ ...b, title: cfg.fav.over[b.id]?.title || b.title }));
}
export const hiddenItems = () => groups.flatMap(g => g.items).filter((b, i, a) => cfg.fav.hidden.includes(b.id) && a.findIndex(x => x.id === b.id) === i);

function ordered(g) {
  const o = cfg.fav.order[g.id] || [], pos = id => { const i = o.indexOf(id); return i < 0 ? 1e6 : i; };
  return g.items.filter(b => !cfg.fav.hidden.includes(b.id)).map((b, i) => [b, i]).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(x => x[0]);
}

export function drawFavs() {
  const vis = groups.filter(g => !cfg.fav.hiddenGroups.includes(g.id));
  const g = vis.find(x => x.id === cfg.fav.group) || vis[0];
  $('#groups').replaceChildren(...vis.map(x => h('button', { type: 'button', 'aria-pressed': String(x === g), onclick: () => { cfg.fav.group = x.id; saveCfg(); } }, x.id === 'home' ? T('Inicio') : x.title)));
  const eb = $('#favedit'); eb.replaceChildren(icon(editing ? 'check' : 'pencil')); eb.title = editing ? T('Terminar de editar') : T('Editar favoritos'); eb.setAttribute('aria-label', eb.title); eb.setAttribute('aria-pressed', editing);
  const grid = $('#favs'); grid.classList.toggle('nolabels', !cfg.fav.labels); grid.classList.toggle('editing', editing);
  const items = g ? ordered(g) : [];
  grid.replaceChildren(...items.map(b => {
    const title = cfg.fav.over[b.id]?.title || b.title;
    const a = h('a', { href: b.url, class: 'fav', title: `${title}\n${b.url}`, draggable: String(editing), 'data-id': b.id, onclick: e => { if (editing) { e.preventDefault(); editDialog(b); } } }, favIcon({ ...b, title }), h('span', { class: 'fl' }, title));
    const cell = h('div', { class: 'cell' }, a);
    if (editing) {
      cell.append(btn('x', T('Quitar {0}', title), () => {
        if (b.custom) { cfg.fav.custom = cfg.fav.custom.filter(c => c.id !== b.id); reload(); }
        else { cfg.fav.hidden.push(b.id); saveCfg(); toast(T('Oculto aquí. Tu marcador del navegador no se ha borrado.')); }
      }, 'rm'));
      a.ondragstart = e => { e.dataTransfer.setData('text/plain', b.id); e.dataTransfer.effectAllowed = 'move'; };
      cell.ondragover = e => { e.preventDefault(); cell.classList.add('over'); };
      cell.ondragleave = () => cell.classList.remove('over');
      cell.ondrop = e => {
        e.preventDefault(); const id = e.dataTransfer.getData('text/plain'), ids = items.map(x => x.id), from = ids.indexOf(id), to = ids.indexOf(b.id);
        if (from < 0) return cell.classList.remove('over');
        ids.splice(to, 0, ...ids.splice(from, 1)); cfg.fav.order[g.id] = ids; saveCfg();
      };
    }
    return cell;
  }));
  if (editing) grid.append(h('div', { class: 'cell' }, h('button', { type: 'button', class: 'fav', onclick: () => editDialog(null) }, h('span', { class: 'fi plus' }, icon('plus')), h('span', { class: 'fl' }, T('Añadir web')))));
  else if (!items.length) grid.append(h('p', { class: 'empty' }, T('Aquí aparecen los marcadores del navegador. '), h('button', { type: 'button', class: 'link', onclick: () => editDialog(null) }, T('Añadir una web'))));
}
const reload = async () => { await loadFavs(); saveCfg(); };

function editDialog(b) {
  const d = $('#dlg'), o = structuredClone(b ? cfg.fav.over[b.id] || {} : {}), id = b?.id || 'c' + Date.now();
  const f = { title: h('input', { type: 'text', value: o.title || b?.title || '', required: true }), url: h('input', { type: 'text', inputmode: 'url', value: b?.url || '', placeholder: 'https://', disabled: !!b && !b.custom }), letter: h('input', { type: 'text', maxlength: '2', value: o.letter || '', placeholder: T('Icono de la web') }) };
  const pin = h('input', { type: 'checkbox', checked: cfg.fav.pinned.includes(id) });
  const prev = h('div', { class: 'prev' });
  const paint = () => {
    const keep = cfg.fav.over[id]; cfg.fav.over[id] = { ...o, letter: f.letter.value.trim() };
    prev.replaceChildren(favIcon({ id, title: f.title.value || '?', url: b?.url || 'https://sin-icono.invalid/' }));
    keep ? cfg.fav.over[id] = keep : delete cfg.fav.over[id];
  };
  f.title.oninput = paint;
  f.letter.oninput = () => { if (f.letter.value.trim()) delete o.img; paint(); };
  const sw = h('div', { class: 'swatches' }, names.map(n => h('button', { type: 'button', class: 'sw c-' + n, title: n, 'aria-label': 'Color ' + n, onclick: () => { o.color = n; paint(); } })));
  const form = h('form', { method: 'dialog', onsubmit: e => {
    e.preventDefault();
    let url = f.url.value.trim(); if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    try { new URL(url); if (!/\.|localhost/.test(new URL(url).hostname)) throw 0; } catch { return toast(T('Esa dirección no es válida. Ejemplo: https://ejemplo.org')); }
    const title = f.title.value.trim();
    if (!b) cfg.fav.custom.push({ id, title, url });
    else if (b.custom) Object.assign(cfg.fav.custom.find(c => c.id === id), { title, url });
    o.letter = f.letter.value.trim(); o.title = b && !b.custom && title !== b.title ? title : undefined;
    cfg.fav.over[id] = JSON.parse(JSON.stringify(o));
    cfg.fav.pinned = cfg.fav.pinned.filter(x => x !== id); if (pin.checked) cfg.fav.pinned.push(id);
    if (!b) cfg.fav.group = 'home';
    d.close(); reload();
  } },
    h('h2', {}, b ? T('Editar web') : T('Añadir web')), prev,
    h('label', {}, T('Nombre'), f.title), h('label', {}, T('Dirección'), f.url),
    h('label', {}, T('Letra o emoji'), f.letter), h('div', { class: 'lab' }, T('Color de la letra'), sw),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'b', onclick: async () => {
      const [x] = await pickFiles('image/*', { multiple: false }); if (!x) return;
      try { const bl = await thumb(await createImageBitmap(x), 96, 96); const r = new FileReader(); r.onload = () => { o.img = r.result; paint(); }; r.readAsDataURL(bl); } catch { toast(T('Esa imagen no se puede leer. Prueba con PNG, JPG o WebP.')); }
    } }, T('Usar una imagen')), h('button', { type: 'button', class: 'b', onclick: () => { delete o.img; delete o.color; f.letter.value = ''; paint(); } }, T('Icono original'))),
    b && !b.custom && h('label', { class: 'chk' }, pin, T('Fijar también en Inicio')),
    h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b', onclick: () => d.close() }, T('Cancelar')), h('button', { class: 'b pri' }, b ? T('Guardar') : T('Añadir'))));
  d.replaceChildren(form); paint(); d.showModal();
}

export function initFavs() {
  $('#favedit').onclick = () => { editing = !editing; drawFavs(); };
  let t; const later = () => { clearTimeout(t); t = setTimeout(async () => { await loadFavs(); drawFavs(); }, 200); };
  for (const e of ['onCreated', 'onRemoved', 'onChanged', 'onMoved']) chrome.bookmarks[e].addListener(later);
}

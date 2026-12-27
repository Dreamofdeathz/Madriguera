// Madriguera, by @dreamofdeathz
import { T } from './i18n.js';
import { h, icon, $ } from './util.js';
import { cfg, saveCfg } from './config.js';
import { bookmarkList, favIcon } from './favs.js';

export const ENGINES = [
  { id: 'ddg', key: 'd', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s', color: 'peach' },
  { id: 'brave', key: 'b', name: 'Brave Search', url: 'https://search.brave.com/search?q=%s', color: 'maroon' },
  { id: 'startpage', key: 's', name: 'Startpage', url: 'https://www.startpage.com/sp/search?query=%s', color: 'blue' },
  { id: 'mojeek', key: 'm', name: 'Mojeek', url: 'https://www.mojeek.com/search?q=%s', color: 'green' },
  { id: 'qwant', key: 'q', name: 'Qwant', url: 'https://www.qwant.com/?q=%s', color: 'mauve' },
  { id: 'searx', key: 'x', name: 'SearXNG', url: '', color: 'teal' }
];
export function engines(all) {
  const list = ENGINES.map(e => e.id === 'searx' ? { ...e, url: cfg.search.searx ? cfg.search.searx.replace(/\/+$/, '') + '/search?q=%s' : '' } : e)
    .concat(cfg.search.custom.map(c => ({ ...c, color: 'lavender' })));
  return all ? list : list.filter(e => e.url && !cfg.search.off.includes(e.id));
}
const current = () => { const l = engines(); return l.find(e => e.id === cfg.search.engine) || l[0] || ENGINES[0]; };

function asUrl(t) {
  if (/^https?:\/\/\S+$/i.test(t)) return t;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/\S*)?$/i.test(t)) return 'http://' + t;
  if (/^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(t)) return 'https://' + t;
  return null;
}
const go = (url, tab) => tab ? chrome.tabs.create({ url }) : location.assign(url);

export function initSearch() {
  const input = $('#q'), chip = $('#engine'), menu = $('#engines'), sug = $('#sug');
  let sel = -1, hits = [];
  const menuOpen = o => { menu.hidden = !o; chip.setAttribute('aria-expanded', o); };

  function draw() {
    const e = current();
    chip.replaceChildren(h('i', { class: 'dot c-' + e.color }), h('span', {}, e.name), icon('down'));
    input.placeholder = T('Buscar con {0}', e.name);
    menu.replaceChildren(...engines().map(x => h('button', {
      type: 'button', role: 'menuitemradio', 'aria-checked': String(x.id === e.id),
      onclick: () => { cfg.search.engine = x.id; saveCfg(); menuOpen(false); input.focus(); }
    }, h('i', { class: 'dot c-' + x.color }), h('span', {}, x.name), h('kbd', {}, '!' + x.key))));
  }
  function submit(tab) {
    if (sel >= 0) return go(hits[sel].url, tab);
    let t = input.value.trim(), e = current();
    if (!t) return;
    const m = t.match(/^!(\S+)\s+(.+)$/) , b = m && engines().find(x => x.key === m[1]);
    if (b) { e = b; t = m[2]; }
    go((!b && asUrl(t)) || e.url.replace('%s', () => encodeURIComponent(t)), tab);
  }
  function suggest() {
    const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const t = norm(input.value.trim()); sel = -1;
    hits = t.length < 2 || t[0] === '!' ? [] : bookmarkList().filter(b => norm(b.title + ' ' + b.url).includes(t)).slice(0, 5);
    sug.hidden = !hits.length;
    sug.replaceChildren(...hits.map((b, i) => h('a', { href: b.url, id: 's' + i, role: 'option', 'aria-selected': 'false', tabindex: '-1' }, favIcon(b), h('span', {}, b.title), h('small', {}, new URL(b.url).hostname))));
  }
  const mark = () => { [...sug.children].forEach((c, i) => c.setAttribute('aria-selected', String(i === sel))); sel >= 0 ? input.setAttribute('aria-activedescendant', 's' + sel) : input.removeAttribute('aria-activedescendant'); };

  input.addEventListener('input', suggest);
  input.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); submit(ev.ctrlKey || ev.metaKey || cfg.search.newTab); }
    else if (ev.altKey && /^Arrow(Up|Down)$/.test(ev.key)) {
      const l = engines(), i = l.findIndex(x => x.id === current().id);
      cfg.search.engine = l[(i + (ev.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].id; saveCfg(); ev.preventDefault();
    }
    else if (hits.length && /^Arrow(Up|Down)$/.test(ev.key)) { sel = ev.key === 'ArrowDown' ? Math.min(sel + 1, hits.length - 1) : Math.max(sel - 1, -1); mark(); ev.preventDefault(); }
    else if (ev.key === 'Escape') { input.value = ''; suggest(); menuOpen(false); }
  });
  chip.onclick = () => menuOpen(menu.hidden);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#search')) { menuOpen(false); sug.hidden = true; } });
  // Escribir en cualquier parte de la página lleva a la búsqueda.
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || document.body.classList.contains('rest')) return;
    if (e.target.closest('input,select,textarea,button,a')) return;
    if (e.key.length === 1 && e.key !== ' ' && cfg.show.search) input.focus();
  });
  return draw;
}

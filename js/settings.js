// Madriguera, by @dreamofdeathz
import { T, lang, place, enPlace } from './i18n.js';
import { h, icon, btn, $, COLORS, pickFiles, toast } from './util.js';
import { cfg, saveCfg, replaceCfg } from './config.js';
import { wallPanel } from './walls.js';
import { engines } from './search.js';
import { allGroups, hiddenItems, loadFavs } from './favs.js';
import { CITIES } from './cities.js';
import { getPomo, setConf } from './pomodoro.js';
import { addMusic, clearMusic, trackCount, ytmAllowed, revokeYtm } from './music.js';

let tab = 'fondos';
const TABS = { fondos: 'Fondos', favoritos: 'Favoritos', busqueda: 'Búsqueda', clima: 'Clima', musica: 'Música', pomodoro: 'Pomodoro', aspecto: 'Aspecto', privacidad: 'Privacidad' };
const save = () => { saveCfg(); draw(); };
const row = (label, ctl, hint) => h('label', { class: 'set' }, h('span', {}, label, hint && h('small', {}, hint)), ctl);
const sw = (on, f) => h('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: on, onchange: e => f(e.target.checked) });
const sel = (val, opts, f) => { const s = h('select', { onchange: e => f(e.target.value) }, Object.entries(opts).map(([v, l]) => h('option', { value: v }, l))); s.value = val; return s; };
const range = (o, k, min, max, unit) => { if (lang() === 'en') unit = unit.replace(' %', '%'); const out = h('output', {}, o[k] + unit); return h('span', { class: 'rng' }, h('input', { type: 'range', min: String(min), max: String(max), value: String(o[k]), style: { '--v': (o[k] - min) / (max - min) * 100 + '%' }, oninput: e => { o[k] = +e.target.value; out.textContent = o[k] + unit; e.target.style.setProperty('--v', (o[k] - min) / (max - min) * 100 + '%'); saveCfg(); } }), out); };
const num = (v, min, max, f) => h('input', { type: 'number', min: String(min), max: String(max), value: String(v), onchange: e => { const n = Math.min(max, Math.max(min, Math.round(+e.target.value) || min)); e.target.value = n; f(n); } });
const B = (l, f, c = '') => h('button', { type: 'button', class: 'b ' + c, onclick: f }, l);
const toggleIn = (arr, id, on) => { const i = arr.indexOf(id); if (on && i < 0) arr.push(id); if (!on && i >= 0) arr.splice(i, 1); };

const PANES = {
  fondos: () => [
    row(T('Cambio de fondo'), sel(cfg.wall.mode, { fixed: T('Fijo'), tab: T('Uno distinto en cada pestaña'), timer: T('Rotar cada cierto tiempo') }, v => { cfg.wall.mode = v; save(); })),
    cfg.wall.mode === 'timer' && row(T('Minutos entre fondos'), num(cfg.wall.every, 1, 1440, v => { cfg.wall.every = v; saveCfg(); })),
    wallPanel(draw),
    row(T('Oscurecer'), range(cfg.wall, 'dim', 0, 80, ' %')), row(T('Desenfocar'), range(cfg.wall, 'blur', 0, 30, ' px'))
  ],
  favoritos: () => [
    row(T('Iconos'), sel(cfg.fav.icons, { site: T('Originales'), tint: T('Teñidos con el color de acento'), letter: T('Letras de colores') }, v => { cfg.fav.icons = v; save(); })),
    row(T('Mostrar nombres'), sw(cfg.fav.labels, v => { cfg.fav.labels = v; saveCfg(); })),
    h('h3', {}, T('Carpetas visibles')),
    ...allGroups().map(g => row(g.id === 'home' ? T('Inicio') : g.title, sw(!cfg.fav.hiddenGroups.includes(g.id), v => { toggleIn(cfg.fav.hiddenGroups, g.id, !v); saveCfg(); }), g.items.length === 1 ? T('1 web') : T('{0} webs', g.items.length))),
    h('h3', {}, T('Webs ocultas')),
    ...(hiddenItems().length ? hiddenItems().map(b => h('div', { class: 'set' }, h('span', {}, b.title), B(T('Mostrar'), () => { toggleIn(cfg.fav.hidden, b.id, false); save(); }))) : [h('p', { class: 'hint' }, T('Ninguna. Para ocultar, renombrar u ordenar webs, usa el lápiz del panel de favoritos.'))])
  ],
  busqueda: () => {
    const n = h('input', { type: 'text', placeholder: T('Nombre') }), u = h('input', { type: 'text', placeholder: T('https://ejemplo.org/?q=%s') });
    return [
      row(T('Abrir resultados en otra pestaña'), sw(cfg.search.newTab, v => { cfg.search.newTab = v; saveCfg(); })),
      h('h3', {}, T('Motores')),
      ...engines(true).map(e => h('div', { class: 'set' }, h('span', {}, h('i', { class: 'dot c-' + e.color }), e.name, h('small', {}, T('!{0} para usarlo una vez', e.key))),
        e.id.startsWith('x:') ? B(T('Eliminar'), () => { cfg.search.custom = cfg.search.custom.filter(c => c.id !== e.id); save(); }) : e.id === 'searx' ? null : sw(!cfg.search.off.includes(e.id), v => { toggleIn(cfg.search.off, e.id, !v); if (!engines().length) { toggleIn(cfg.search.off, e.id, false); toast(T('Deja al menos un motor activo.')); } save(); }))),
      row(T('Instancia de SearXNG'), h('input', { type: 'text', value: cfg.search.searx, placeholder: T('https://tu-instancia.org'), onchange: e => { const v = e.target.value.trim(); if (v && !/^https?:\/\/\S+$/.test(v)) return toast(T('Escribe la dirección completa, con https://')); cfg.search.searx = v; saveCfg(); } }), T('Escribe la dirección de una instancia de confianza para activarlo.')),
      h('h3', {}, T('Añadir motor')), h('div', { class: 'add' }, n, u, B(T('Añadir'), () => {
        const name = n.value.trim(), url = u.value.trim();
        if (!name || !/^https?:\/\/\S+$/.test(url) || !url.includes('%s')) return toast(T('Falta el nombre, o la dirección no contiene %s donde va la búsqueda.'));
        cfg.search.custom.push({ id: 'x:' + Date.now(), key: name.toLowerCase().replace(/\W/g, '').slice(0, 6) || 'c' + cfg.search.custom.length, name, url }); save();
      }))
    ];
  },
  clima: () => {
    const w = cfg.weather, res = h('div', { class: 'cities' }), norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const pick = c => { Object.assign(w, { on: true, name: c.name, lat: c.lat, lon: c.lon }); save(); };
    const q = h('input', { type: 'text', placeholder: T('Escribe tu ciudad'), oninput: () => { const t = norm(q.value.trim()); res.replaceChildren(...(t ? CITIES.filter(c => norm(c.name + ' ' + enPlace(c.name)).includes(t)).slice(0, 6).map(c => B(place(c.name), () => pick({ ...c, name: place(c.name) }))) : [])); if (t && !res.children.length) res.append(h('p', { class: 'hint' }, T('No está en la lista local. Usa las coordenadas de abajo.'))); } });
    const la = h('input', { type: 'text', inputmode: 'decimal', placeholder: T('Latitud'), value: w.lat ?? '' }), lo = h('input', { type: 'text', inputmode: 'decimal', placeholder: T('Longitud'), value: w.lon ?? '' }), nm = h('input', { type: 'text', placeholder: T('Nombre'), value: w.name });
    return [
      row(T('Consultar el clima'), sw(w.on, v => { if (v && w.lat == null) { toast(T('Primero elige una ciudad.')); return draw(); } w.on = v; if (!v) chrome.storage.local.remove('wx'); save(); }), w.on ? T('{0}, una consulta por hora como máximo', w.name) : T('Apagado: no hay ninguna conexión')),
      row(T('Unidades'), sel(w.unit, { c: 'Celsius', f: 'Fahrenheit' }, v => { w.unit = v; saveCfg(); })),
      h('h3', {}, T('Ciudad')), q, res,
      h('h3', {}, T('O por coordenadas')), h('div', { class: 'add' }, nm, la, lo, B(T('Usar'), () => { const a = parseFloat(la.value.replace(',', '.')), b = parseFloat(lo.value.replace(',', '.')); if (!(Math.abs(a) <= 90 && Math.abs(b) <= 180)) return toast(T('Latitud entre -90 y 90, longitud entre -180 y 180.')); pick({ name: nm.value.trim() || T('Mi zona'), lat: Math.round(a * 10) / 10, lon: Math.round(b * 10) / 10 }); })),
      h('p', { class: 'hint' }, T('Open-Meteo recibe tu IP y unas coordenadas redondeadas a unos 11 km, sin cookies ni cuenta. Es la única conexión que hace esta página. Con una VPN tampoco verá tu IP real.'))
    ];
  },
  musica: () => [
    h('p', { class: 'hint' }, trackCount() === 1 ? T('1 canción guardada en este equipo.') : T('{0} canciones guardadas en este equipo.', trackCount())),
    h('div', { class: 'row' }, B(T('Añadir archivos'), async () => { await addMusic(await pickFiles('audio/*,.flac,.opus,.m4a')); draw(); }, 'pri'), B(T('Añadir carpeta'), async () => { await addMusic(await pickFiles('', { dir: true })); draw(); }), trackCount() > 0 && B(T('Vaciar biblioteca'), async () => { if (confirm(T('¿Quitar todas las canciones de esta página? Tus archivos originales no se tocan.'))) { await clearMusic(); draw(); } })),
    h('p', { class: 'hint' }, T('El navegador guarda una copia de cada canción, porque Brave no permite leer carpetas directamente. Ocupa el mismo espacio que los archivos originales.')),
    h('h3', {}, 'YouTube Music'), h('div', { id: 'ytperm' }), h('p', { class: 'hint' }, T('Suena en su propia pestaña, con tu sesión y las condiciones de Google. Esta página solo lee el título y pulsa los botones.'))
  ],
  pomodoro: () => { const c = getPomo().conf, set = k => v => setConf(k, v); return [row(T('Enfoque'), num(c.focus, 1, 180, set('focus')), T('minutos')), row(T('Descanso'), num(c.short, 1, 60, set('short')), T('minutos')), row(T('Descanso largo'), num(c.long, 1, 120, set('long')), T('minutos')), row(T('Descanso largo cada'), num(c.every, 2, 12, set('every')), T('rondas de enfoque')), row(T('Empezar la siguiente fase sola'), sw(c.auto, set('auto'))), row(T('Sonido al terminar'), sw(c.sound, set('sound')))]; },
  aspecto: () => [
    row(T('Idioma'), sel(cfg.lang, { auto: T('Según el navegador'), es: 'Español', en: 'English' }, v => { cfg.lang = v; save(); })),
    h('h3', {}, T('Color de acento')), h('div', { class: 'swatches' }, Object.keys(COLORS).map(n => h('button', { type: 'button', class: 'sw c-' + n, title: n, 'aria-label': n, 'aria-pressed': String(cfg.accent === n), onclick: () => { cfg.accent = n; save(); } }))),
    row(T('Teñir las carátulas'), sw(cfg.tintCover, v => { cfg.tintCover = v; saveCfg(); }), T('Con el color de acento')),
    row(T('Opacidad de los paneles'), range(cfg, 'opacity', 20, 100, ' %')), row(T('Desenfoque tras los paneles'), range(cfg, 'blur', 0, 40, ' px')),
    row(T('Reloj de 24 horas'), sw(cfg.h24, v => { cfg.h24 = v; saveCfg(); })),
    row(T('Salvapantallas tras'), num(cfg.idle, 0, 120, v => { cfg.idle = v; saveCfg(); }), T('minutos sin actividad; 0 lo desactiva')),
    h('h3', {}, T('Paneles visibles')), ...Object.entries({ clock: T('Reloj'), pomo: 'Pomodoro', search: T('Búsqueda'), fav: T('Favoritos'), weather: T('Clima'), music: T('Música') }).map(([k, l]) => row(l, sw(cfg.show[k], v => { cfg.show[k] = v; saveCfg(); })))
  ],
  privacidad: () => [
    h('p', {}, T('Tus ajustes, fondos, música y favoritos se guardan solo en este navegador. No hay cuentas, estadísticas ni código externo.')),
    h('div', { class: 'set' }, h('span', {}, T('Clima'), h('small', {}, 'api.open-meteo.com')), h('b', { class: cfg.weather.on ? 'warn' : 'good' }, cfg.weather.on ? T('Conectado') : T('Sin conexión'))),
    h('div', { class: 'set' }, h('span', {}, 'YouTube Music', h('small', {}, T('Permiso sobre tu pestaña'))), h('div', { id: 'ytperm' })),
    h('div', { class: 'set' }, h('span', {}, T('Cualquier otro servidor'), h('small', {}, T('La política de seguridad de la extensión lo impide'))), h('b', { class: 'good' }, T('Bloqueado'))),
    h('p', { class: 'hint' }, T('Al buscar o abrir una web sales de esta página, y ese sitio recibe tu visita como siempre.')),
    h('h3', {}, T('Copia de seguridad')), h('div', { class: 'row' },
      B(T('Exportar ajustes'), () => { const u = URL.createObjectURL(new Blob([JSON.stringify({ madriguera: 1, cfg, pomo: getPomo().conf }, null, 2)], { type: 'application/json' })); h('a', { href: u, download: lang() === 'en' ? 'madriguera-settings.json' : 'madriguera-ajustes.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }),
      B(T('Importar ajustes'), async () => { const [f] = await pickFiles('.json', { multiple: false }); if (!f) return; try { const j = JSON.parse(await f.text()); if (!j.madriguera || !j.cfg) throw 0; await replaceCfg(j.cfg); for (const k in j.pomo) await setConf(k, j.pomo[k]); await loadFavs(); save(); toast(T('Ajustes importados')); } catch { toast(T('Ese archivo no es una copia de Madriguera.')); } })),
    h('p', { class: 'hint' }, T('La copia incluye los ajustes, no los fondos ni la música.'))
  ]
};
async function perm() {
  const el = $('#ytperm'); if (!el) return;
  const on = await ytmAllowed();
  el.replaceChildren(on ? B(T('Retirar permiso'), async () => { await revokeYtm(); draw(); }) : h('b', { class: 'good' }, T('Sin permiso')));
}
function draw() {
  const p = $('#pane'), same = p.dataset.tab === tab, y = p.scrollTop; p.dataset.tab = tab;
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === tab), onclick: () => { tab = k; draw(); } }, T(l))), h('p', { class: 'by' }, 'by @dreamofdeathz'));
  p.replaceChildren(h('header', {}, h('h2', {}, T(TABS[tab])), btn('x', T('Cerrar ajustes'), () => $('#settings').close())), ...PANES[tab]().filter(Boolean));
  p.scrollTop = same ? y : 0; perm();
}
export function openSettings(t) { if (t) tab = t; draw(); $('#settings').showModal(); }

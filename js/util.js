// Madriguera, by @dreamofdeathz
export const $ = s => document.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
const P = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
  next: '<path d="M6 6v12l9-6z" fill="currentColor"/><path d="M18 6v12"/>', prev: '<path d="M18 6v12l-9-6z" fill="currentColor"/><path d="M6 6v12"/>',
  shuffle: '<path d="M4 7h3l9 10h4M4 17h3l2.5-2.8M13.500 9.700 16 7h4M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500"/>',
  repeat: '<path d="M4 11V9a2 2 0 0 1 2-2h13M16.500 4.500 19 7l-2.500 2.500M20 13v2a2 2 0 0 1-2 2H5M7.500 19.500 5 17l2.500-2.500"/>',
  one: '<path d="M4 11V9a2 2 0 0 1 2-2h13M16.500 4.500 19 7l-2.500 2.500M20 13v2a2 2 0 0 1-2 2H5M7.500 19.500 5 17l2.500-2.500M11 10.500l1.500-.8v5"/>',
  vol: '<path d="M4 10v4h3l5 4V6l-5 4zM15.500 9.500a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10"/>',
  note: '<circle cx="7.500" cy="17.500" r="2.500"/><circle cx="17" cy="15.500" r="2.500"/><path d="M10 17.500V6.500l9.500-2v11"/>',
  skip: '<path d="m6 6 7 6-7 6zM17 6v12"/>', reset: '<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500V8h3.500"/>',
  image: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="m4 16 4.500-4.500 4 4 2.500-2.500 5 5"/><circle cx="15.500" cy="9.500" r="1.200"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', open: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>',
  pin: '<path d="M12 21v-6M8 4h8l-1 6 3 4H6l3-4z"/>', down: '<path d="m7 10 5 5 5-5"/>', film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8.500 5v14M15.500 5v14M4 12h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',
  partly: '<path d="M9 4v1.500M3.500 9.500H5M5 5.500l1 1M13 5.500l-1 1M6 11.500A3.300 3.300 0 0 1 12 8.500"/><path d="M9 19a3.500 3.500 0 0 1-.300-7 4.800 4.800 0 0 1 9.200 1A3 3 0 0 1 17.500 19z"/>',
  cloud: '<path d="M7.500 18.500a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.600 1.200 3.500 3.500 0 0 1-.300 6.800z"/>',
  rain: '<path d="M7.500 14.500a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.600 1.200 3.500 3.500 0 0 1-.300 6.800zM9 17.500l-1 3M13 17.500l-1 3M17 17.500l-1 3"/>',
  snow: '<path d="M7.500 14.500a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.600 1.200 3.500 3.500 0 0 1-.300 6.800zM8 18v.01M12 18v.01M16 18v.01M10 20.500v.01M14 20.500v.01" stroke-width="2"/>',
  storm: '<path d="M7.500 14.500a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.600 1.200 3.500 3.500 0 0 1-.300 6.800zM13 12l-3 4.500h4L11.500 21"/>',
  fog: '<path d="M7.500 13a3.500 3.500 0 0 1 0-7 5 5 0 0 1 9.500 1 3 3 0 0 1 .500 6zM5 16.500h14M7 20h10"/>'
};
export function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  return t.content.firstChild;
}
export const btn = (name, label, onclick, cls = '') => h('button', { type: 'button', class: 'ib ' + cls, title: label, 'aria-label': label, onclick }, icon(name));
export const mmss = s => { s = Math.max(0, Math.round(s || 0)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
let tt;
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  if (t.popover != null && t.showPopover) { try { t.hidePopover(); } catch {} try { t.showPopover(); } catch {} }
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3800);
}
export const pickFiles = (accept, { multiple = true, dir = false } = {}) => new Promise(ok => {
  const i = h('input', { type: 'file', accept, multiple });
  if (dir) i.webkitdirectory = true;
  i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]);
  i.click();
});
export async function thumb(src, w, hgt, type = 'image/webp') {
  const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
  const k = Math.max(w / sw, hgt / sh), c = new OffscreenCanvas(w, hgt);
  c.getContext('2d').drawImage(src, (w - sw * k) / 2, (hgt - sh * k) / 2, sw * k, sh * k);
  return c.convertToBlob({ type, quality: .82 });
}
export const COLORS = { rosewater: '#f5e0dc', flamingo: '#f2cdcd', pink: '#f5c2e7', mauve: '#cba6f7', red: '#f38ba8', maroon: '#eba0ac', peach: '#fab387', yellow: '#f9e2af', green: '#a6e3a1', teal: '#94e2d5', sky: '#89dceb', sapphire: '#74c7ec', blue: '#89b4fa', lavender: '#b4befe' };

// Madriguera, by @dreamofdeathz
export const DEFAULT = {
  lang: 'auto', accent: 'peach', opacity: 82, blur: 14, h24: true, tintCover: true, idle: 5,
  show: { clock: true, pomo: true, search: true, fav: true, weather: true, music: true },
  search: { engine: 'ddg', off: [], custom: [], searx: '', newTab: false },
  weather: { on: false, name: '', lat: null, lon: null, unit: 'c' },
  fav: { group: null, hidden: [], hiddenGroups: [], order: {}, over: {}, custom: [], pinned: [], icons: 'site', labels: true },
  wall: { current: 'b:fuji', mode: 'fixed', every: 10, off: [], dim: 15, blur: 0 },
  source: 'local'
};
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
export function merge(d, s) {
  if (!isObj(d) || !isObj(s)) return s === undefined || (isObj(d) && !isObj(s)) ? structuredClone(d) : s;
  const o = { ...s };
  for (const k in d) o[k] = merge(d[k], s[k]);
  return o;
}
export let cfg = structuredClone(DEFAULT);
const subs = [];
export const onConfig = f => subs.push(f);
export async function loadCfg() { cfg = merge(DEFAULT, (await chrome.storage.local.get('cfg')).cfg ?? {}); }
export function saveCfg() { subs.forEach(f => f()); return chrome.storage.local.set({ cfg }); }
export const replaceCfg = c => { cfg = merge(DEFAULT, c); return saveCfg(); };
chrome.storage.onChanged.addListener((c, a) => {
  if (a !== 'local' || !c.cfg?.newValue || document.visibilityState === 'visible') return;
  cfg = merge(DEFAULT, c.cfg.newValue); subs.forEach(f => f()); // cambios hechos en otra pestaña
});

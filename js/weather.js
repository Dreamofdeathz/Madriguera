// Madriguera, by @dreamofdeathz
import { T, lang } from './i18n.js';
import { h, icon, $ } from './util.js';
import { cfg } from './config.js';
import { openSettings } from './settings.js';
const HOUR = 3600e3;
const wmo = (c, day = 1) => c === 0 ? [day ? 'sun' : 'moon', T('Despejado')] : c === 1 ? [day ? 'sun' : 'moon', T('Casi despejado')] : c === 2 ? ['partly', T('Nubes y claros')] : c === 3 ? ['cloud', T('Nublado')] : c <= 48 ? ['fog', T('Niebla')] : c <= 57 ? ['rain', T('Llovizna')] : c <= 67 ? ['rain', T('Lluvia')] : c <= 77 ? ['snow', T('Nieve')] : c <= 82 ? ['rain', T('Chubascos')] : c <= 86 ? ['snow', T('Nevadas')] : ['storm', T('Tormenta')];
let busy = false, failed = 0;

async function get() {
  const w = cfg.weather, key = `${w.lat},${w.lon}`;
  const { wx } = await chrome.storage.local.get('wx');
  const have = wx?.key === key ? wx : null;
  if (have && Date.now() - have.at < HOUR) return have;
  if (busy || Date.now() - failed < 5 * 60e3) return have;
  busy = true;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`;
    const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const n = { key, at: Date.now(), data: await r.json() };
    await chrome.storage.local.set({ wx: n });
    return n;
  } catch { failed = Date.now(); return have; }
  finally { busy = false; }
}
export async function drawWeather(force) {
  if (force === true) failed = 0;
  const el = $('#weather');
  if (!cfg.show.weather) return;
  if (!cfg.weather.on || cfg.weather.lat == null) {
    return el.replaceChildren(h('div', { class: 'wxoff' }, icon('cloud'), h('p', {}, T('El clima está apagado y no se conecta a nada.')), h('button', { type: 'button', class: 'b', onclick: () => openSettings('clima') }, T('Elegir ciudad'))));
  }
  const r = await get();
  if (!r) return el.replaceChildren(h('div', { class: 'wxoff' }, icon('cloud'), h('p', {}, busy ? T('Consultando el clima') : T('Open-Meteo no responde. Se volverá a intentar en 5 minutos.')), !busy && h('button', { type: 'button', class: 'b', onclick: () => drawWeather(true) }, T('Reintentar'))));
  const { current: c, daily: d } = r.data, f = cfg.weather.unit === 'f', t = x => Math.round(f ? x * 1.8 + 32 : x) + '°';
  const [ic, label] = wmo(c.weather_code, c.is_day);
  el.replaceChildren(
    h('div', { class: 'wx', title: T('Sensación {0}\nHumedad {1} %\nViento {2}', t(c.apparent_temperature), c.relative_humidity_2m, f ? Math.round(c.wind_speed_10m / 1.609) + ' mph' : Math.round(c.wind_speed_10m) + ' km/h') }, h('span', { class: 'wi' }, icon(ic)), h('div', {}, h('strong', {}, t(c.temperature_2m)), h('span', {}, label))),
    h('div', { class: 'days' }, d.time.slice(1, 4).map((day, i) => h('div', { title: wmo(d.weather_code[i + 1])[1] }, h('span', {}, new Date(day + 'T12:00').toLocaleDateString(lang(), { weekday: 'short' })), icon(wmo(d.weather_code[i + 1])[0]), h('b', {}, t(d.temperature_2m_max[i + 1])), h('span', {}, t(d.temperature_2m_min[i + 1]))))),
    h('p', { class: 'src' }, h('span', {}, cfg.weather.name), h('a', { href: 'https://open-meteo.com/' }, 'Open-Meteo')));
}

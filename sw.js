// Madriguera, by @dreamofdeathz
// Solo gestiona el pomodoro: así avisa aunque cierres la pestaña.
import { nextState, load, save } from './js/pomo-core.js';
import { T, setLang } from './js/i18n.js';

let chain = Promise.resolve();
const queue = fn => (chain = chain.then(fn).catch(console.error));

async function finish() {
  const s = await load();
  if (!s.running || Date.now() < s.endsAt - 300) return;
  const n = nextState(s, true);
  await save(n);
  setLang((await chrome.storage.local.get('cfg')).cfg?.lang);
  const rest = n.phase !== 'focus';
  chrome.notifications.create('pomo', {
    type: 'basic',
    iconUrl: 'icons/128.png',
    title: rest ? T('Toca descansar') : T('Toca concentrarse'),
    message: rest ? T('Descanso: {0} min', n.conf[n.phase]) : T('Enfoque: {0} min', n.conf.focus),
    silent: true
  });
  if (n.conf.sound) {
    try {
      await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Aviso del pomodoro y música local' });
    } catch { /* ya existe */ }
    chrome.runtime.sendMessage({ to: 'offscreen', cmd: 'chime' }).catch(() => {});
  }
}

async function schedule() {
  const s = await load();
  await chrome.alarms.clear('pomo');
  if (s.running) chrome.alarms.create('pomo', { when: s.endsAt });
}

chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.pomo) queue(schedule); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'pomo') queue(finish); });
chrome.runtime.onMessage.addListener(m => { if (m?.to === 'sw' && m.cmd === 'pomo-finish') queue(finish); });
chrome.runtime.onStartup.addListener(() => queue(async () => { await finish(); await schedule(); }));

// Madriguera, by @dreamofdeathz
export const DEFAULT = {
  phase: 'focus', running: false, left: 25 * 60000, endsAt: 0, round: 0, day: '', done: 0,
  conf: { focus: 25, short: 5, long: 15, every: 4, auto: false, sound: true }
};
export const today = () => new Date().toLocaleDateString('sv');
export const dur = (s, p = s.phase) => s.conf[p] * 60000;

export async function load() {
  const { pomo } = await chrome.storage.local.get('pomo');
  const s = { ...DEFAULT, ...pomo, conf: { ...DEFAULT.conf, ...pomo?.conf } };
  if (s.day !== today()) { s.day = today(); s.done = 0; }
  return s;
}
export const save = s => chrome.storage.local.set({ pomo: s });

/** completed = la fase terminó sola; si no, se saltó a mano. */
export function nextState(s, completed) {
  const n = { ...s };
  if (s.phase === 'focus') {
    n.round = s.round + 1;
    if (completed) n.done = s.done + 1;
    n.phase = n.round >= s.conf.every ? 'long' : 'short';
  } else {
    if (s.phase === 'long') n.round = 0;
    n.phase = 'focus';
  }
  n.left = dur(n);
  n.running = completed && s.conf.auto;
  n.endsAt = n.running ? Date.now() + n.left : 0;
  return n;
}

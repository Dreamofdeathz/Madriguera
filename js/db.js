// Madriguera, by @dreamofdeathz
// IndexedDB: tracks y walls guardan fichas; files guarda los archivos.
let p;
const open = () => p ??= new Promise((ok, no) => {
  const r = indexedDB.open('madriguera', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('tracks', { keyPath: 'id' });
    r.result.createObjectStore('walls', { keyPath: 'id' });
    r.result.createObjectStore('files');
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run(stores, mode, fn) {
  const d = await open();
  return new Promise((ok, no) => {
    const t = d.transaction(stores, mode);
    const r = fn(t);
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}
export const all = s => run([s], 'readonly', t => t.objectStore(s).getAll());
export const file = id => run(['files'], 'readonly', t => t.objectStore('files').get(id));
export const add = (s, item, blob) => run([s, 'files'], 'readwrite', t => {
  t.objectStore(s).put(item); t.objectStore('files').put(blob, item.id);
});
export const del = (s, id) => run([s, 'files'], 'readwrite', t => {
  t.objectStore(s).delete(id); t.objectStore('files').delete(id);
});

// Madriguera, by @dreamofdeathz
// Lector mínimo de etiquetas ID3v2 (MP3) y FLAC. Todo en memoria local.
const dec = (b, enc) => new TextDecoder(['latin1', 'utf-16', 'utf-16be', 'utf-8'][enc] || 'latin1').decode(b).replace(/\0+$/, '').split('\0')[0].trim();
const sync = (b, o) => b[o] << 21 | b[o + 1] << 14 | b[o + 2] << 7 | b[o + 3];
const be = (b, o, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[o + i]; return v; };

function id3(b, out) {
  const v = b[3], end = Math.min(b.length, 10 + sync(b, 6)), hs = v === 2 ? 6 : 10; let o = 10;
  if (b[5] & 0x40) o += v === 4 ? sync(b, 10) : be(b, 10, 4) + 4;
  while (o + hs < end && b[o]) {
    const id = String.fromCharCode(...b.subarray(o, o + (v === 2 ? 3 : 4)));
    const n = v === 2 ? be(b, o + 3, 3) : v === 4 ? sync(b, o + 4) : be(b, o + 4, 4);
    const d = b.subarray(o + hs, o + hs + n); o += hs + n;
    if (!n) continue;
    if (id === 'TIT2' || id === 'TT2') out.title = dec(d.subarray(1), d[0]);
    else if (id === 'TPE1' || id === 'TP1') out.artist = dec(d.subarray(1), d[0]);
    else if ((id === 'APIC' || id === 'PIC') && !out.pic) {
      let p = 1; if (v === 2) p += 3; else while (d[p++]);
      p++;
      if (d[0] === 1 || d[0] === 2) { while (p < d.length && (d[p] || d[p + 1])) p += 2; p += 2; } else while (p < d.length && d[p++]);
      out.pic = d.slice(p);
    }
  }
}
function flac(b, out) {
  let o = 4, last = false; const le = p => new DataView(b.buffer, b.byteOffset).getUint32(p, true);
  while (!last && o + 4 < b.length) {
    last = !!(b[o] & 128); const t = b[o] & 127, n = be(b, o + 1, 3); o += 4;
    if (o + n > b.length) break;
    if (t === 4) {
      let p = o + 4 + le(o); let c = le(p); p += 4;
      while (c--) { const l = le(p), [k, ...r] = dec(b.subarray(p + 4, p + 4 + l), 3).split('='); p += 4 + l; const val = r.join('='); if (/^title$/i.test(k)) out.title = val; if (/^artist$/i.test(k)) out.artist ??= val; }
    } else if (t === 6 && !out.pic) {
      let p = o + 4; p += 4 + be(b, p, 4); p += 4 + be(b, p, 4) + 16; out.pic = b.slice(p + 4, p + 4 + be(b, p, 4));
    }
    o += n;
  }
}
export async function readTags(file) {
  const out = {};
  try {
    const hd = new Uint8Array(await file.slice(0, 10).arrayBuffer()), sig = String.fromCharCode(...hd.subarray(0, 4));
    if (sig.startsWith('ID3')) id3(new Uint8Array(await file.slice(0, 10 + sync(hd, 6)).arrayBuffer()), out);
    else if (sig === 'fLaC') flac(new Uint8Array(await file.slice(0, 16 << 20).arrayBuffer()), out);
  } catch (e) { console.warn('Etiquetas ilegibles:', file.name, e); }
  const base = file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').replace(/^\d{1,3}[.\s-]+(?=\D)/, '').trim(), m = base.match(/^(.+?)\s+-\s+(.+)$/);
  return { title: out.title || (m ? m[2] : base) || file.name, artist: out.artist || (!out.title && m ? m[1] : ''), pic: out.pic };
}

// Mosaic crochet: warna bergantian tiap putaran (tumbler) atau tiap 2 baris (lembaran).
// Ubin = potongan motif yang diulang: { w, h, sel }, baris teratas dulu. '1' = kotak yang warnanya dibalik,
// karena ditutup tusukan panjang (dc turun) dari giliran warna berikutnya. Dua kotak atas-bawah tidak bisa dibalik bersamaan.

const sisa = (a, n) => ((a % n) + n) % n;
export const balik = (u, r, x) => u.sel[(u.h - 1 - sisa(r, u.h)) * u.w + sisa(x, u.w)] === '1'; // r = 0 di bawah
export const bolehBalik = (u, r, x) => balik(u, r, x) || (!balik(u, r - 1, x) && !balik(u, r + 1, x));
export const warnaUbin = (u, r, x) => (r % 2) ^ balik(u, r, x);
export function ketukUbin(u, r, x, v) { const i = (u.h - 1 - r) * u.w + x; u.sel = u.sel.slice(0, i) + v + u.sel.slice(i + 1); }

// Dari gambar jadinya (0/1 per kotak) ke kotak yang dibalik.
const ubin = (w, h, warna) => { let sel = ''; for (let r = h - 1; r >= 0; r--) for (let x = 0; x < w; x++) sel += +(warna(r, x) !== r % 2); return { w, h, sel }; };
const T = [0, 0, 1, 1, 2, 1, 1, 0];
export const UBIN = {
  zigzag: ['Zigzag', ubin(12, 6, (r, x) => +[1, 2, 3].includes(sisa(r - 2 * Math.min(x >> 1, (13 - x) >> 1), 6)))],
  wajik: ['Wajik', ubin(8, 10, (r, x) => +(Math.abs(r - 5) <= 2 * T[x]))],
  kotak: ['Kotak', ubin(8, 8, (r, x) => { const a = Math.min(x, 8 - x), b = Math.min(r - 1, 7 - r); return b < 0 ? 0 : +(Math.min(a, b) % 2 === 0 && !(a > 2 && b > 2)); })],
  bata: ['Bata', ubin(8, 8, (r, x) => +(r % 4 !== 0 && x !== (r < 4 ? 0 : 4)))],
};
export const UBIN_BEBAS = { w: 8, h: 8, sel: '00000000' + '00011000' + '00011000' + '01111110' + '01111110' + '00011000' + '00011000' + '00000000' };

export function rapikanUbin(u, mozaik) {
  const bulat = (v, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(24, Math.max(2, v)) : d; };
  const w = bulat(u?.w, 8), h = mozaik ? 2 * Math.ceil(bulat(u?.h, 8) / 2) : bulat(u?.h, 8), s = typeof u?.sel === 'string' ? u.sel : '';
  const o = { w, h, sel: Array.from({ length: w * h }, (_, i) => (mozaik ? /^[01]$/ : /^[0-9a-z]$/).test(s[i] ?? '') ? s[i] : '0').join('') };
  if (mozaik) for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) if (balik(o, r, x) && (balik(o, r + 1, x) || balik(o, r - 1, x))) ketukUbin(o, r, x, '0');
  return o;
}
export function ubahUbin(u, w, h, mozaik) { // sudut kiri bawah tetap di tempatnya
  let sel = ''; for (let r = h - 1; r >= 0; r--) for (let x = 0; x < w; x++) sel += r < u.h && x < u.w ? u.sel[(u.h - 1 - r) * u.w + x] : '0';
  return rapikanUbin({ w, h, sel }, mozaik);
}
export function ulangUbin(u, W, H) { // gambar biasa yang diulang, mulai dari kiri bawah
  let s = ''; for (let r = H - 1; r >= 0; r--) for (let x = 0; x < W; x++) s += u.sel[(u.h - 1 - r % u.h) * u.w + sisa(x - Math.floor(W % u.w / 2), u.w)]; return s;
}

// ---------- Lembaran bolak-balik: tiap warna 2 baris ----------
// Kotak yang dibalik dilewati pakai rantai, lalu ditutup dc turun saat warna berikutnya. Tepi kiri-kanan selalu polos.
const balikDatar = (u, W, H, r, x) => r >= 1 && 2 * (r + 1) < H && x > 0 && x < W - 1 && balik(u, r, x - Math.floor(W % u.w / 2));
export function gambarMozaik(u, W, H) {
  let s = ''; for (let i = H - 1; i >= 0; i--) for (let x = 0; x < W; x++) s += (i >> 1) % 2 ^ balikDatar(u, W, H, i >> 1, x); return s;
}
export function barisMozaik(u, W, H, i, kanan) { // langkah satu baris, urut pengerjaan
  const r = i >> 1, a = Array.from({ length: W }, (_, x) => balikDatar(u, W, H, r, x) ? 'lewat' : i % 2 === 0 && balikDatar(u, W, H, r - 1, x) ? 'turun' : 'sc');
  return kanan ? a.reverse() : a;
}

// ---------- Instruksi ----------
export const runtun = a => { const o = []; for (const t of a) o.at(-1)?.t === t ? o.at(-1).n++ : o.push({ t, n: 1 }); return o; };
export function ringkas(a) { // urutan yang berulang digabung: [{ isi: [...], kali }]
  const kunci = a.map(x => x.t + x.n), o = [];
  for (let i = 0; i < a.length;) {
    let L = 0, k = 1;
    for (let l = 1; l <= 16 && i + 2 * l <= a.length; l++) { let j = 1; while (i + (j + 1) * l <= a.length && kunci.slice(i, i + l).every((v, q) => v === kunci[i + j * l + q])) j++; if (j > 1 && (j - 1) * l > (k - 1) * L) { L = l; k = j; } }
    if (L) { o.push({ isi: a.slice(i, i + L), kali: k }); i += L * k; } else { if (o.at(-1)?.kali === 1) o.at(-1).isi.push(a[i]); else o.push({ isi: [a[i]], kali: 1 }); i++; }
  }
  return o;
}
export function tulisLangkah(langkah, { blo = false, balikan = false }) {
  const S = { sc: n => `${n} sc${blo ? ' BLO' : ''}`, turun: n => `${n} dc turun`, lewat: n => `ch ${n + 1} (lewati ${n})` };
  const K = { sc: n => `${n} tusuk biasa${blo ? ' di helai belakang' : ''}`, turun: n => `${n} tusukan panjang turun`, lewat: n => `rantai ${n + 1}, lewati ${balikan ? 'rantai di bawahnya' : `${n} tusukan`}` };
  const g = ringkas(runtun(langkah)), besar = s => s[0].toUpperCase() + s.slice(1), kata = x => K[x.t](x.n);
  return {
    teks: g.map(({ isi, kali }) => { const s = isi.map(x => S[x.t](x.n)).join(', '); return kali > 1 ? `(${s}) x ${kali}` : s; }).join(', '),
    urutan: g.flatMap(({ isi, kali }) => kali > 1 ? [`Ulangi ${kali} kali: ${isi.map(kata).join(', lalu ')}`] : isi.map(x => besar(kata(x)))),
  };
}

// Pola yang tidak berupa sc rapat: jaring tumbler dan daun stroberi. Rancangan sendiri, tiap putaran bawa langkahnya sendiri (q.tusuk).
import { sebar, arahKerja } from './pola.js';
import { runtun, ringkas } from './mozaik.js';

const deret = (n, f) => Array.from({ length: n }, (_, i) => f(i)), keliling = 2 * Math.PI;

// ---------- Pola: lubang mana yang ditutup ----------
export const CORAK = { polos: 'Polos', garis: 'Garis', selang: 'Selang-seling', spiral: 'Spiral', wajik: 'Wajik', hati: 'Hati' };
export const ukuranJaring = (p, ukur) => ({ m: Math.max(4, Math.round(Math.PI * p.w * ukur.tus / 10 / (p.lubang + 1))), J: Math.max(2, Math.round((p.h * ukur.bar / 10 - 1) / 2.2)) }); // m lubang keliling, J putaran jaring
export const muatCorak = (k, m, J) => k !== 'hati' || (m >= 8 && J >= 7);
// sel dibaca dari kiri atas, dilihat dari depan. Putaran ganjil (dari bawah, mulai 0) bergeser setengah lubang ke kanan.
function gambarCorak(k, m, J) {
  const t = deret(J, () => Array(m).fill('0')), isi = (r, v) => { if (r >= 0 && r < J) t[r][((v % m) + m) % m] = '1'; };
  if (k === 'garis') for (let r = 1; r < J; r += 3) t[r].fill('1');
  if (k === 'selang') for (let r = 0; r < J; r += 2) for (let v = r / 2 % 2; v < m - m % 2; v += 2) isi(r, v);
  if (k === 'spiral') { const n = Math.max(1, Math.round(m / 4)); for (let s = 0; s < n; s++) for (let r = 0; r < J; r++) isi(r, Math.round(s * m / n) + (r >> 1)); }
  if (k === 'wajik' || (k === 'hati' && muatCorak(k, m, J))) {
    const besar = m >= 12 && J >= 7, lebar = k === 'hati' ? [1, 2, 3, 4, -3] : besar ? [1, 2, 3, 2, 1] : [1, 2, 1], W = Math.max(...lebar), sela = k === 'hati' ? 2 : 1; // -3: tiga lubang, yang tengah terbuka
    const nx = Math.floor(m / (W + 1)), ny = Math.max(1, Math.floor((J + sela) / (lebar.length + sela))), r0 = Math.floor((J - ny * (lebar.length + sela) + sela) / 2);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) lebar.forEach((l, i) => {
      const a = r0 + y * (lebar.length + sela), g = a % 2 / 2, tengah = Math.round((m - nx * (W + 1)) / 2 + x * (W + 1) + W / 2 + .25 - g) + g, r = a + i, n = Math.abs(l);
      for (let q = 0; q < n; q++) if (l > 0 || q !== 1) isi(r, Math.round(tengah + q - (n - 1) / 2 - ((r % 2) + 2) % 2 / 2));
    });
  }
  return t;
}
export function polaJaring(p, m, J) { // { w, h, sel } seukuran jaringnya sekarang
  let t = null;
  if (p.corak === 'sendiri' && p.pola) { const { w, h, sel } = p.pola, x0 = Math.floor((m - w) / 2); t = deret(J, r => deret(m, v => (r < h && v >= x0 && v < x0 + w && sel[(h - 1 - r) * w + v - x0]) || '0')); } // tetap di bawah dan di tengah
  t ??= gambarCorak(p.corak, m, J);
  return { w: m, h: J, sel: t.reverse().map(b => b.join('')).join('') };
}
export function rapikanPola(p) {
  const w = Math.round(Number(p?.w)), h = Math.round(Number(p?.h)); if (!(w >= 1 && w <= 2000 && h >= 1 && h <= 500) || typeof p.sel !== 'string') return undefined;
  return { w, h, sel: deret(w * h, i => p.sel[i] === '1' ? '1' : '0').join('') };
}
const awalJaring = 'Awal tiap putaran jaring: ch 3, ini dihitung sebagai dc pertama. Akhir putaran: sl st ke ch 3 tadi.', mulaiJaring = 'Sebelum mulai, sl st dulu sampai ke lubang jaring pertama. Ulangi ini di tiap putaran jaring berikutnya.';
const langkahLubang = (a, c) => { // a: urutan lubang satu putaran, 1 = tertutup
  const g = ringkas(runtun(a.map(v => v ? 'tutup' : 'buka'))), S = c + 1;
  const singkat = x => (s => x.n > 1 ? `(${s}) x ${x.n}` : s)(x.t === 'tutup' ? `${S} dc` : `dc, ch ${c}`), kata = x => `${x.n} lubang ${x.t === 'tutup' ? 'tertutup' : 'terbuka'}`, besar = s => s[0].toUpperCase() + s.slice(1);
  const U = g.flatMap(({ isi, kali }) => kali > 1 ? [`Ulangi ${kali} kali: ${isi.map(kata).join(', lalu ')}`] : isi.map(x => besar(kata(x))));
  return { teks: g.map(({ isi, kali }) => { const s = isi.map(singkat).join(', '); return kali > 1 ? `(${s}) x ${kali}` : s; }).join(', '), ...(U.length > 1 ? { urutan: U } : { kalimat: `${U[0]}.` }) };
};

export function hitungJaring(p, ukur, kidal = false) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar, c = p.lubang, S = c + 1, hex = p.warna[0].hex; // S = tusukan per lubang jaring
  const { m, J } = ukuranJaring(p, ukur), N = m * S, R = N * lt / keliling, tdc = 2.2 * tb;
  const putaran = [], r = [0], y = [0];
  const tambah = (n, naik, q) => { putaran.push({ no: putaran.length + 1, n, dari: putaran.at(-1)?.n ?? 0, jenis: null, d: 0, base: 0, sisa: n, hex, ...q }); r.push(Math.min(n, N) * lt / keliling); y.push(y.at(-1) + naik); };
  for (let n = 0; n < N;) { const lalu = n; n = Math.min(N, n + 6); tambah(n, 0, lalu ? sebar(lalu, n) : { jenis: 'mr' }); }
  const alas = putaran.length, pola = polaJaring(p, m, J), ada = pola.sel.includes('1');
  // Lubang ke-i di putaran j, urut pengerjaan, ada di kolom mana pada gambar. K: jaraknya dari depan, dalam lubang (lihat punggung).
  const arah = arahKerja(p, kidal), K = .5 - m / 4 - .5 / S - (J - 1) / 2, awalKolom = Math.round((m - .5) / 2 - arah * K);
  const tertutup = (j, i) => ada && pola.sel[(J - 1 - j) * m + (((awalKolom - arah * i - (arah > 0 ? Math.ceil(j / 2) : -Math.floor(j / 2))) % m) + m) % m] === '1', baris = j => deret(m, i => tertutup(j, i));
  const berisi = deret(J, j => ada && pola.sel.slice((J - 1 - j) * m, (J - j) * m).includes('1'));
  for (let j = 0; j < J; j++) tambah(N, tdc, berisi[j] || berisi[j - 1] ? barisBerpola(j) : {
    tusuk: deret(N, k => k % S ? { op: 'ch', asal: [] } : { op: 'dc', asal: [j ? k + S / 2 : k] }),
    teks: j ? `(dc ke lubang jaring, ch ${c}) x ${m}` : `(dc, ch ${c}, lewati ${c}) x ${m}`,
    kalimat: j ? `Tusukan panjang (dc) ke lubang jaring, lalu rantai ${c}. Ulangi sampai ${m} kali.` : `Tusukan panjang (dc), rantai ${c}, lewati ${c} tusukan. Ulangi sampai ${m} kali.`,
    catatan: [awalJaring, mulaiJaring][j],
  });
  function barisBerpola(j) {
    const B = baris(j), bawah = j && baris(j - 1);
    const tusuk = deret(N, k => {
      const i = (k - k % S) / S, q = k % S; if (q && !B[i]) return { op: 'ch', asal: [] }; if (!j) return { op: 'dc', asal: [k], penuh: B[i] };
      const a = (k + S / 2) % N, l = Math.floor(a / S); return { op: 'dc', asal: [a], penuh: B[i], ke: a % S === 0 ? 'masuk ke atas dc' : bawah[l] ? 'masuk ke lubang yang tertutup' : 'masuk ke lubang jaring' };
    });
    if (!berisi[j]) return { tusuk, teks: `(dc ke lubang di bawahnya, ch ${c}) x ${m}`, kalimat: `Tusukan panjang (dc) ke lubang di bawahnya, lalu rantai ${c}. Ulangi sampai ${m} kali.`, catatan: j === 1 ? mulaiJaring : undefined };
    return { tusuk, ...langkahLubang(B, c), catatan: j ? j === 1 ? mulaiJaring : undefined : `${awalJaring} Lubang terbuka: 1 dc, ch ${c}, lewati ${c}. Lubang tertutup: ${S} dc, satu di tiap tusukan.` };
  }
  tambah(N, tb, berisi[J - 1] ? {
    tusuk: deret(N, k => k % S && !tertutup(J - 1, (k - k % S) / S) ? { op: 'sc', asal: [k - k % S + S / 2], ke: 'masuk ke lubang jaring' } : { op: 'sc', asal: [k], ke: 'masuk ke atas dc' }),
    teks: `1 sc di tiap dc, ${c} sc di tiap lubang jaring`, kalimat: `1 tusuk biasa di tiap dc, dan ${c} di tiap lubang jaring yang terbuka. Sampai keliling, ${N} tusukan.`,
  } : {
    tusuk: deret(N, k => ({ op: 'sc', asal: [k % S ? k - k % S + S / 2 : k] })),
    teks: `(1 sc di atas dc, ${c} sc di lubang jaring) x ${m}`, kalimat: `1 tusuk biasa di atas dc, lalu ${c} di lubang jaring. Ulangi sampai ${m} kali.`,
  });
  const tepi = putaran.length; let tali = null;
  if (p.tali > 0) {
    const n = Math.max(Math.ceil(Math.PI * R / tb), Math.round(p.tali / tb)); tali = { no: tepi + 1, cm: Math.round(n * tb), tegak: Math.max(0, (n * tb - Math.PI * R) / 2) };
    tambah(2 * n, 0, {
      tusuk: deret(2 * n, k => k < 2 ? { op: 'sc', asal: [k] } : { op: 'sc', asal: [2 * (k >> 1) - 1 - k % 2], diri: true }),
      teks: `tali: (2 sc, ch 1, balik) x ${n}`, kalimat: `Tali: 2 tusuk biasa, rantai 1, balik. Ulangi sampai ${n} baris, sekitar ${Math.round(n * tb)} cm.`,
    }); r[tepi + 1] = R;
  }
  // Tiap putaran jaring mundur setengah lubang. Ujung tepi jatuh di samping supaya talinya melintang.
  const punggung = r.map((_, no) => .25 + 1 / N + Math.max(0, Math.min(J - 1, alas + J - no)) * S / 2 / N);
  return {
    lt, tb, r, y, putaran, rantai: 0, tutup: false, isi: 0, catatan: muatCorak(p.corak, m, J) ? [] : [`Pola ${CORAK[p.corak]} tidak muat di jaring ini, jadi jaringnya polos. Rapatkan lubangnya atau pakai benang yang lebih tipis.`], ...(ada && { pola, cara: caraPola(c, putaran.filter((_, i) => i > alas && i < alas + J && (berisi[i - alas] || berisi[i - alas - 1])).map(q => q.no)) }), punggung, kulit: alas, tali, botol: { r: R - lt * .3, h: y.at(-1) },
    total: putaran.reduce((s, q) => s + q.n, 0), jadi: { w: 2 * R, h: y.at(-1) },
    penutup: tali ? `Jahit ujung tali ke tepi di sisi seberang, di tusukan ${(N >> 1) + 1} dan ${(N >> 1) + 2}. Gunting benang, rapikan ujungnya.` : 'Selesaikan dengan sl st, gunting benang, rapikan ujungnya.',
    arti: 'dc = tusukan panjang, ch = rantai, sl st = tusuk selip.',
  };
}

const caraPola = (c, no) => no.length ? { no, judul: 'Cara mengisi jaringnya', langkah: [
  `Lubang terbuka: 1 dc di lubang di bawahnya, lalu ch ${c}`,
  `Lubang tertutup: ${c + 1} dc. ${['Yang pertama di lubang di bawahnya, yang kedua di atas dc berikutnya', 'Yang 2 di lubang di bawahnya, yang terakhir di lubang sebelahnya', 'Yang 2 di lubang di bawahnya, lalu 1 di atas dc berikutnya, lalu 1 di lubang sebelahnya'][c - 1]}`,
  `Kalau lubang di bawahnya tertutup, tusuk ${c === 2 ? 'di sela 2 dc yang mengisinya' : c === 1 ? 'di dc yang mengisinya' : 'di dc yang tengah'}`,
] } : undefined;

export function hitungDaun(p, ukur) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar, hex = p.warna[0].hex, R = 10 * lt / keliling;
  const c = Math.min(8, Math.max(2, Math.round((p.w / 2 - R) / (.72 * lt)))); // panjang kelopak dalam tusukan
  const isi = ['1 sl st', '1 sc', ...(c > 2 ? ['1 hdc'] : []), ...(c > 3 ? [`${c - 3} dc`] : [])].join(', ');
  const dasar = { d: 0, base: 0, hex }, r = [0, R, R + .72 * c * lt], y = [0, .25 * lt, (.25 + .7 * c) * lt];
  const putaran = [{ no: 1, n: 10, dari: 0, jenis: 'mr', sisa: 10, ...dasar }, { no: 2, n: 5, dari: 10, jenis: null, sisa: 5, ...dasar, tusuk: deret(5, i => ({ op: 'kelopak', asal: [2 * i, 2 * i + 1] })), teks: '5 kelopak', kalimat: 'Buat 1 kelopak. Ulangi sampai 5 kali, sampai kembali ke awal.' }];
  return {
    lt, tb, r, y, putaran, rantai: 0, tutup: false, isi: 0, catatan: [], kulit: 1, total: 15, jadi: { w: 2 * r[2], h: y[2] },
    cara: { judul: 'Cara membuat 1 kelopak', no: [2], langkah: [`ch ${c + 1}`, `Dari rantai ke-2: ${isi}`, 'Lewati 1 tusukan di lingkaran, lalu sl st ke tusukan berikutnya'] },
    penutup: 'Gunting benang, sisakan 20 cm, lalu jahit ke atas buah.',
  };
}

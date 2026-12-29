// Pola yang tidak berupa sc rapat: jaring tumbler dan daun stroberi. Rancangan sendiri, tiap putaran bawa langkahnya sendiri (q.tusuk).
import { sebar } from './pola.js';

const deret = (n, f) => Array.from({ length: n }, (_, i) => f(i)), keliling = 2 * Math.PI;

export function hitungJaring(p, ukur) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar, c = p.lubang, S = c + 1, hex = p.warna[0].hex; // S = tusukan per lubang jaring
  const m = Math.max(4, Math.round(Math.PI * p.w / lt / S)), N = m * S, R = N * lt / keliling, tdc = 2.2 * tb;
  const putaran = [], r = [0], y = [0];
  const tambah = (n, naik, q) => { putaran.push({ no: putaran.length + 1, n, dari: putaran.at(-1)?.n ?? 0, jenis: null, d: 0, base: 0, sisa: n, hex, ...q }); r.push(Math.min(n, N) * lt / keliling); y.push(y.at(-1) + naik); };
  for (let n = 0; n < N;) { const lalu = n; n = Math.min(N, n + 6); tambah(n, 0, lalu ? sebar(lalu, n) : { jenis: 'mr' }); }
  const alas = putaran.length, J = Math.max(2, Math.round((p.h - tb) / tdc));
  for (let j = 0; j < J; j++) tambah(N, tdc, {
    tusuk: deret(N, k => k % S ? { op: 'ch', asal: [] } : { op: 'dc', asal: [j ? k + S / 2 : k] }),
    teks: j ? `(dc ke lubang jaring, ch ${c}) x ${m}` : `(dc, ch ${c}, lewati ${c}) x ${m}`,
    kalimat: j ? `Tusukan panjang (dc) ke lubang jaring, lalu rantai ${c}. Ulangi sampai ${m} kali.` : `Tusukan panjang (dc), rantai ${c}, lewati ${c} tusukan. Ulangi sampai ${m} kali.`,
    catatan: ['Awal tiap putaran jaring: ch 3, ini dihitung sebagai dc pertama. Akhir putaran: sl st ke ch 3 tadi.', 'Sebelum mulai, sl st dulu sampai ke lubang jaring pertama. Ulangi ini di tiap putaran jaring berikutnya.'][j],
  });
  tambah(N, tb, {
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
    lt, tb, r, y, putaran, rantai: 0, tutup: false, isi: 0, catatan: [], punggung, kulit: alas, tali, botol: { r: R - lt * .3, h: y.at(-1) },
    total: putaran.reduce((s, q) => s + q.n, 0), jadi: { w: 2 * R, h: y.at(-1) },
    penutup: tali ? `Jahit ujung tali ke tepi di sisi seberang, di tusukan ${(N >> 1) + 1} dan ${(N >> 1) + 2}. Gunting benang, rapikan ujungnya.` : 'Selesaikan dengan sl st, gunting benang, rapikan ujungnya.',
    arti: 'dc = tusukan panjang, ch = rantai, sl st = tusuk selip.',
  };
}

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

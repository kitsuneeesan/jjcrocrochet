// Jalankan: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './kardigan.js';
import * as P from './pola.js';
import { buatContoh } from './contoh.js';

const jumlah = (m, T, o) => G.susunKotak(m, T, 24, o).filter(r => !r.ular).map(r => r.n).join(' ');
const FOTO = { // jumlah tusukan tiap putaran di foto pola
  bingkai: [9, '16 32 52 76 76 84 96 108 116'], mandala: [9, '8 16 24 32 48 48 36 72 44 84 96 108 116'], cincin: [9, '12 16 28 36 52 60 68 84 96 108 116'], merahmuda: [9, '12 16 20 20 36 52 68 84 96 108 116'],
  papan: [9, '12 28 28 44 44 60 60 76 76 96 108 116'], ular: [9, '12 28 44 60 76 92 96 108 116'], aster: [7, '8 16 24 32 48 48 36 72 84 92'], aster2: [7, '8 16 24 32 48 48 36 72 84 92'], bungakecil: [7, '12 24 36 60 60 68 84 92'],
};
test('jumlah tusukan tiap putaran sama dengan pola di foto', () => {
  assert.deepEqual(Object.keys(FOTO).sort(), Object.keys(G.MOTIF_KOTAK).sort());
  for (const m in FOTO) assert.equal(jumlah(m, FOTO[m][0]), FOTO[m][1], m);
  assert.equal(jumlah('bingkai', 9, { leher: 45 }), '16 32 52 76 76 78 84 90 110');
  assert.equal(jumlah('mandala', 9, { leher: 135 }), '8 16 24 32 48 48 36 72 38 78 84 90 110');
});
test('semua motif, letak dan ukuran: sisinya sama panjang dan sasaran tusukannya ada', () => {
  for (const besar of [0, 1, 2]) for (const letak of G.LETAK) G.ISI_AWAL[letak].forEach((_, i) => {
    const kecil = letak[0] === 'l' && i > 1, T = G.kelompokSisi(besar, kecil), leher = i || !['kanan', 'kiri'].includes(letak) ? null : letak === 'kanan' ? 45 : 135;
    for (const m in G.MOTIF_KOTAK) if (G.bolehDi(m, letak, i, besar)) for (const arah of [1, -1]) {
      const nama = `${m} ${letak} ${i} ${besar}`, B = G.susunKotak(m, T, 24, { leher, arah }), akhir = B.at(-1);
      assert.equal(akhir.n, leher === null ? 4 * G.sisiKotak(T) : 4 * G.sisiKotak(T) - 20 + G.TUSUKAN_LEHER, nama);
      if (leher === null) { // tiap sisi: dari sudut ke sudut
        const sisi = akhir.isi.map(x => x.op).join(' ').split('ch ch').map(s => s.trim().split(/\s+/).filter(Boolean).length); assert.deepEqual(sisi.slice(1, -1), ulang(3, G.sisiKotak(T)), nama);
      }
      for (const r of B) for (const x of r.isi) { for (const q of [x.p, x.a, x.b]) assert.ok(q.every(v => Number.isFinite(v) && Math.abs(v) < 12.6), `${nama} ${r.teks}`); assert.ok(x.asal.every(Number.isInteger)); }
    }
  });
});
const ulang = (n, v) => Array(n).fill(v);
test('kidal: cerminan dari yang tidak kidal', () => {
  const kunci = B => B.at(-1).isi.map(x => x.p.map(v => v.toFixed(3)).join()), a = kunci(G.susunKotak('cincin', 9, 24)), b = kunci(G.susunKotak('cincin', 9, 24, { arah: -1 }));
  assert.equal(a.length, b.length); assert.notDeepEqual(a, b); assert.deepEqual([...a].map(s => s.replace(/-0\.000/g, '0.000')).sort(), [...b].map(s => s.replace(/-0\.000/g, '0.000')).sort());
});
test('contoh kardigan: 5 bagian lalu langkah menjahit, angkanya cocok dengan pola di foto', () => {
  const p = buatContoh('kardigan'); assert.deepEqual(p.item.map(i => i.tipe), [...ulang(5, 'granny'), 'rakit']); assert.deepEqual(p.item.slice(0, 5).map(i => i.letak), G.LETAK);
  for (const i of p.item) { const h = P.hitungBentuk(i, p); if (i.tipe === 'granny') { assert.equal(P.urutkanTusukan(h).filter(t => t.op !== 'ch' && !t.op.startsWith('dc')).every(t => t.p.every(Number.isFinite)), true); assert.ok(Math.abs(h.jadi.h - (i.letak[0] === 'l' ? 43 : 48)) < .5); } }
  const teks = b => G.hitungRakit({ besar: b, warna: p.item[5].warna }, p).putaran.map(q => `${q.teks}|${q.catatan ?? ''}`), s = teks(0);
  assert.match(s[1], /^19 tusukan/); assert.match(s[4], /^116 sc/); assert.match(s[5], /^52 sc.*3 sc, \(ch 2, lewati 2, 9 sc\) x 4, ch 2, lewati 2, 3 sc/); assert.match(s[6], /^56 sc.*Sisanya 52 sc/); assert.match(s[7], /^46 sc.*Sisanya 40 sc/);
  for (const b of [0, 1, 2]) { const m = teks(b)[5], depan = +m.match(/^(\d+)/)[1], pakai = /x 4/.test(m) ? 4 * (+m.match(/(\d+) sc\) x 4/)[1] + 2) : [...m.matchAll(/ch 2, lewati 2, (\d+) sc/g)].slice(0, -1).reduce((a, x) => a + 2 + +x[1], 0); assert.equal(3 + pakai + 2 + 3, depan, `lubang kancing ukuran ${b}`); }
  assert.equal(P.kelompokWarna(p).length, 5);
});
test('data rusak dan motif yang tidak muat dikembalikan ke motif awal', () => {
  const r = G.rapikanKardigan({ letak: 'lkanan', besar: 9, kotak: ['__proto__', 'cincin', 'papan', 7] }, 'granny');
  assert.deepEqual(r, { besar: 0, letak: 'lkanan', kotak: ['ular', 'cincin', 'bungakecil', 'aster'] });
  const p = P.rapikanProyek(JSON.parse(JSON.stringify(buatContoh('kardigan')))); assert.deepEqual(p.item.map(i => [i.tipe, i.letak, i.kotak]), buatContoh('kardigan').item.map(i => [i.tipe, i.letak, i.kotak]));
});

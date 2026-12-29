// Jalankan: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './pola.js';
import { CONTOH, buatContoh, gambarMotif } from './contoh.js';
import * as M from './mozaik.js';

const ukur = { tus: 24, bar: 26 };
function periksa(p, u = ukur, c = null) {
  const h = P.hitungBentuk(p, u, c), t = P.urutkanTusukan(h);
  let lalu = h.rantai;
  for (const q of h.putaran) {
    const s = t.filter(x => x.no === q.no);
    assert.equal(s.length, q.n, `${p.nama} R${q.no}: jumlah hasil`);
    assert.ok(q.n >= 3 && Number.isInteger(q.n));
    if (q.jenis !== 'mr' && !['jaring', 'daun'].includes(p.tipe)) { // semua lubang terpakai, berurutan, tanpa lompat
      const lubang = [...new Set(s.flatMap(x => x.asal))];
      assert.deepEqual(lubang, Array.from({ length: lalu }, (_, i) => i), `${p.nama} R${q.no}: lubang`);
    }
    if (q.sel) assert.equal(q.sel.length, q.n);
    lalu = q.n;
  }
  assert.equal(t.length, h.total);
  assert.ok(h.y.every(Number.isFinite) && h.r.every(Number.isFinite));
  return h;
}

test('tiap putaran cocok dengan putaran sebelumnya, untuk banyak bentuk acak', () => {
  let s = 7; const acak = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  for (let i = 0; i < 1500; i++) {
    const w = acak(.5, 30);
    const p = P.rapikanBentuk({ nama: '#' + i, tipe: Object.keys(P.TIPE)[i % 4], w, w2: acak(0, 30), h: acak(.5, 30), buka: i % 3 ? 0 : acak(0, w), rantai: i % 5 === 0, dari: i % 2 ? 'atas' : 'bawah', pas: i % 7 < 3, titik: Array.from({ length: 7 }, () => acak(0, 1)) });
    periksa(p, { tus: acak(10, 40), bar: acak(10, 40) });
  }
});
test('teks putaran', () => {
  const q = (a, b) => P.teksPutaran({ n: b, ...P.sebar(a, b) });
  assert.equal(q(6, 12), 'inc x 6');
  assert.equal(q(12, 18), '(1 sc, inc) x 6');
  assert.equal(q(48, 42), '(6 sc, dec) x 6');
  assert.equal(q(48, 48), '48 sc');
  assert.equal(q(12, 6), 'dec x 6');
  assert.equal(q(54, 57), '(17 sc, inc) x 3');
  assert.equal(q(50, 56), '(7 sc, inc) x 6, 2 sc');
});
test('bola 8 cm: ukuran jadi mendekati, tertutup, mulai 6', () => {
  const h = periksa(P.rapikanBentuk({ tipe: 'bola', w: 8, h: 8 }));
  assert.equal(h.putaran[0].n, 6); assert.equal(h.putaran.at(-1).n, 6);
  assert.ok(Math.abs(h.jadi.w - 8) < .5, `lebar ${h.jadi.w}`); assert.ok(Math.abs(h.jadi.h - 8) < 1, `tinggi ${h.jadi.h}`);
  assert.ok(h.isi > 0);
});
test('tabung pas ukuran mengikuti keliling', () => {
  const h = periksa(P.rapikanBentuk({ tipe: 'tabung', w: 7.6, h: 13, buka: 7.6, pas: true }));
  assert.equal(h.putaran.at(-1).n, Math.round(Math.PI * 7.6 * 2.4)); assert.equal(h.tutup, false);
  assert.ok(Math.abs(h.jadi.h - 13) < 1, `tinggi ${h.jadi.h}`);
});
test('semua contoh sah, motif tidak terpotong', () => {
  for (const k in CONTOH) {
    const p = buatContoh(k);
    for (const i of p.item) if (i.jenis === 'bentuk' && !['granny', 'rakit'].includes(i.tipe)) assert.deepEqual(periksa(i, p, p.item.find(x => x.id === i.motif?.id)).catatan, [], i.nama);
  }
});
test('motif terbaca benar dari depan, untuk kedua arah mulai dan kidal', () => {
  const c = P.rapikanGambar({ w: 5, h: 2, pal: ['#ffffff', '#000000'], sel: '1100000001' });
  for (const dari of ['bawah', 'atas']) for (const kidal of [false, true]) {
    const p = P.rapikanBentuk({ tipe: 'tabung', w: 7, h: 8, buka: 7, dari, motif: { id: 'x' } });
    const h = P.hitungBentuk(p, ukur, c, kidal), q = h.putaran.filter(x => x.sel); assert.equal(q.length, 2);
    if (dari === 'bawah') q.reverse(); // atas ke bawah
    const lihat = q.map(x => { const s = x.sel.map(v => v === '#000000' ? 1 : 0); if (P.arahKerja(p, kidal) > 0) s.reverse(); const a = Math.floor((x.n - 5) / 2); return s.slice(a, a + 5).join(''); });
    assert.deepEqual(lihat, ['11000', '00001'], `${dari} ${kidal}`);
  }
});
test('chart: arah baca bolak-balik, memutar, kidal', () => {
  const c = P.rapikanGambar({ w: 3, h: 2, pal: ['#ffffff', '#141414'], sel: '100100' });
  assert.deepEqual(P.barisChart(c).map(b => b.isi), ['2 sc putih, 1 sc hitam', '1 sc hitam, 2 sc putih']);
  assert.deepEqual(P.barisChart(c, true).map(b => b.isi), ['1 sc hitam, 2 sc putih', '2 sc putih, 1 sc hitam']);
  c.mode = 'putar'; assert.deepEqual(P.barisChart(c).map(b => b.isi), ['2 sc putih, 1 sc hitam', '2 sc putih, 1 sc hitam']);
});
test('alat gambar', () => {
  const c = P.chartKosong('x', 4, 3, ['#ffffff', '#000000']);
  P.cat(c, 1, 0, 1); P.cat(c, 1, 1, 1); P.cat(c, 1, 2, 1); P.isiArea(c, 0, 0, 1);
  assert.equal(c.sel, '110011001100'); P.cermin(c); assert.equal(c.sel, '001100110011');
  P.ubahUkuran(c, 6, 3); assert.equal(c.sel.length, 18); assert.equal(c.sel.slice(0, 6), '000110');
  assert.ok(P.tulis(c, 'hai <3', 1)); assert.ok(c.w >= 22 && c.h >= 9 && c.sel.length === c.w * c.h); assert.equal(P.tulis(c, '  ~~', 1), false);
});
test('huruf: kelipatan bulat, potong pas, dan tinggi sesuai', () => {
  assert.deepEqual(P.perbesar(['10', '01'], 4), ['1100', '1100', '0011', '0011']);
  assert.equal(P.perbesar(P.hurufKotak('A b'), 1)[0], '01110' + '0000' + '11110');
  const W = 40, a = new Uint8Array(W * 40); for (let y = 8; y < 32; y++) for (let x = 8; x < 16; x++) a[y * W + x] = 255; // batang 8 x 24
  assert.deepEqual(P.kotakkan(a, W, { sel: 8 }), ['1', '1', '1']);
  assert.deepEqual(P.kotakkan(a, W, { baris: 6 }), Array(6).fill('11'));
  assert.equal(P.kotakkan(a, W, { baris: 6, banding: .5 })[0], '1111');
  assert.equal(P.kotakkan(new Uint8Array(1600), W, { baris: 6 }), null);
  assert.equal(P.tempel(P.chartKosong('x', 5, 5, ['#ffffff', '#000000']), ['1'.repeat(250)], 1), false);
});
test('menulis lagi mengganti tulisan lama, juga setelah disimpan, tapi tidak menghapus coretan', () => {
  const kosong = (t) => { const c = P.chartKosong('x', 30, 12, ['#ffffff', '#000000']); P.tulis(c, t, 1); return c; };
  let c = kosong('HALO'); c = P.rapikanGambar(JSON.parse(JSON.stringify(c))); P.tulis(c, 'JJ', 1); assert.equal(c.sel, kosong('JJ').sel);
  P.tulis(c, 'PANJANG SEKALI', 1); assert.ok(c.w > 30); P.tulis(c, 'JJ', 1); assert.equal(c.w, 30);
  P.cat(c, 0, 0, 1); P.tulis(c, 'A', 1); assert.equal(c.sel[0], '1');
  const t = buatContoh('tumbler').item[1]; P.tulis(t, 'JJ', 1); assert.equal([...t.sel].filter(x => x === '1').length, 22); // 'Halo' bawaan ikut terganti
});
test('foto diringkas ke jumlah warna yang diminta', () => {
  const px = []; for (let i = 0; i < 100; i++) px.push(...(i < 60 ? [250 - i % 3, 10, 10, 255] : i < 90 ? [10, 10, 240, 255] : [0, 0, 0, 0]));
  const r = P.ringkasWarna(px, 3);
  assert.equal(r.pal.length, 3); assert.equal(r.sel, '0'.repeat(60) + '1'.repeat(30) + '2'.repeat(10)); assert.equal(r.pal[2], '#ffffff');
  assert.equal(P.ringkasWarna([5, 5, 5, 255, 5, 5, 5, 255], 4).pal.length, 1);
});
test('data rusak dari kode cadangan dirapikan atau ditolak', () => {
  assert.throws(() => P.rapikanProyek({})); assert.throws(() => P.rapikanProyek(null));
  const p = P.rapikanProyek({ tus: 'x', item: [null, { jenis: 'gambar', w: 1e9, h: -4, pal: ['"><img>'], sel: 9 }, { tipe: '__proto__', w: NaN, warna: [{ hex: 'red' }], motif: 5, n: 99 }] });
  assert.equal(p.tus, 24); assert.equal(p.item[1].w, 200); assert.equal(p.item[1].pal[0], '#ffffff'); assert.equal(p.item[2].tipe, 'bola'); periksa(p.item[2]);
});
test('buaya: tiap putaran cocok, jumlah sesuai catatan, puff dan kaki ada', () => {
  const p = P.rapikanBentuk({ tipe: 'tetap', resep: 'buaya', nama: 'Buaya' }), h = periksa(p);
  assert.deepEqual(h.putaran.map(q => q.n), [6, 11, 11, 11, 12, 13, 17, 19, 19, 17, 15, 16, 17, 17, 19, 19, 19, 19, 19, 19, 18, 18, 18, 18, 16, 16, 15, 15, 13, 13, 12, 12, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6]);
  assert.deepEqual(h.kaki, [{ no: 13, k: 0 }, { no: 13, k: 7 }, { no: 23, k: 3 }, { no: 23, k: 8 }]);
  const t = P.urutkanTusukan(h); assert.equal(t.filter(x => x.op === 'puff' && x.no === 13).length, 2);
  const r25 = t.filter(x => x.no === 25 && x.op === 'puff'); assert.deepEqual(r25.map(x => x.k), [11, 14]); assert.deepEqual(r25[1].asal, t.find(x => x.no === 25 && x.k === 13).asal);
  assert.equal(P.teksPutaran(h.putaran[1]), 'inc, (puff, sc) di 1 lubang, inc, (puff, sc) di 1 lubang, inc, sc');
  assert.match(P.teksBentuk(p, h), /R8: 8 sc, inc, 3 sc, inc, 4 sc \[19\] \*/); assert.match(P.teksBentuk(p, h), /R3-4: 11 sc \[11\]/);
  assert.ok(h.punggung.every(v => v > .3 && v < .9));
  assert.equal(P.rapikanBentuk({ tipe: 'tetap', resep: 'constructor' }).tipe, 'bola');
});
test('kalimat biasa', () => {
  const k = (a, b) => P.kalimatPutaran({ n: b, ...P.sebar(a, b) });
  assert.equal(k(12, 18), '1 tusuk biasa, lalu 2 tusukan di satu lubang. Ulangi sampai 6 kali.');
  assert.equal(k(6, 12), '2 tusukan di satu lubang. Ulangi sampai 6 kali.');
  assert.equal(k(50, 56), '7 tusuk biasa, lalu 2 tusukan di satu lubang. Ulangi sampai 6 kali. Terakhir, 2 tusuk biasa.');
  assert.equal(k(18, 18), 'Tusuk biasa sampai keliling, 18 tusukan.');
});

const acakUbin = (s => () => { const n = m => (s = s * 16807 % 2147483647) % m, w = 2 + n(12), h = 2 + n(12); return M.rapikanUbin({ w, h, sel: Array.from({ length: w * h }, () => n(3) ? '0' : '1').join('') }, true); })(11);
const semuaUbin = () => [...Object.values(M.UBIN).map(x => x[1]), ...Array.from({ length: 200 }, acakUbin)];
test('motif mozaik bawaan sah, tidak ada dua kotak atas-bawah yang dibalik', () => {
  for (const [k, [, u]] of Object.entries(M.UBIN)) { assert.equal(u.h % 2, 0); assert.deepEqual(M.rapikanUbin(u, true), u, k); }
  for (const u of semuaUbin()) for (let r = 0; r < u.h; r++) for (let x = 0; x < u.w; x++) { assert.ok(!(M.balik(u, r, x) && M.balik(u, r + 1, x))); assert.equal(M.bolehBalik(u, r, x), M.balik(u, r, x) || !(M.balik(u, r - 1, x) || M.balik(u, r + 1, x))); }
  const zig = Object.values(M.UBIN)[0][1]; assert.deepEqual(M.ubahUbin(M.ubahUbin(zig, 15, 8, true), 12, 6, true), zig);
});
test('mozaik keliling: hasil rajutan sama dengan gambarnya', () => {
  for (const u of semuaUbin()) for (const kidal of [false, true]) {
    const p = P.rapikanBentuk({ tipe: 'tabung', w: 7.6, h: 13, buka: 7.6, pas: true, warna: [{ dari: 1, hex: '#111111' }, { dari: 11, hex: '#aaaaaa' }, { dari: 40, hex: '#111111' }], hias: 'mozaik', mozaik: { ...u, hex: '#bbbbbb' } });
    const h = P.hitungBentuk(p, ukur, null, kidal), z = h.putaran.filter(q => q.tusuk), T = P.urutkanTusukan(h), N = z[0].n; assert.deepEqual(h.catatan, []); assert.equal(N % u.w, 0); assert.ok(z.length >= 20);
    const kain = z.map(q => Array(N).fill(q.hex)), kanan = P.arahKerja(p, kidal) > 0;
    z.forEach((q, j) => { const t = T.filter(x => x.no === q.no); assert.equal(t.length, N); t.forEach(x => { if (x.op === 'turun') { assert.ok(j >= 2); assert.notEqual(T.find(y => y.no === q.no - 1 && y.k === x.k).op, 'turun'); kain[j - 1][x.k] = q.hex; } }); });
    kain.slice(1, -1).forEach((b, i) => b.forEach((v, k) => assert.equal(v, ['#aaaaaa', '#bbbbbb'][M.warnaUbin(u, i + 1, kanan ? N - 1 - k : k)])));
  }
});
test('mozaik lembaran: yang dilewati selalu ditutup, hasilnya sama dengan gambarnya', () => {
  for (const u of semuaUbin()) for (const [W, H] of [[15, 40], [24, 33]]) {
    const g = M.gambarMozaik(u, W, H), kain = Array.from({ length: H }, (_, i) => Array(W).fill((i >> 1) % 2));
    for (let i = 0; i < H; i++) { const b = M.barisMozaik(u, W, H, i, false); assert.equal(b[0], 'sc'); assert.equal(b[W - 1], 'sc');
      b.forEach((t, x) => { if (t === 'turun') { assert.equal(M.barisMozaik(u, W, H, i - 1, false)[x], 'lewat'); kain[i - 1][x] = kain[i - 2][x] = (i >> 1) % 2; } if (t === 'lewat') assert.equal(M.barisMozaik(u, W, H, i % 2 ? i + 1 : i + 2, false)[x], 'turun'); }); }
    assert.equal(kain.reverse().map(b => b.join('')).join(''), g);
  }
  const c = buatContoh('dasi').item[0]; c.dasar = 'mozaik'; c.ubin = { mozaik: M.UBIN.kotak[1] }; P.ukuranDasar(c, 17, 40, gambarMotif);
  const b = P.barisChart(c); assert.equal(b[0].isi, '17 sc'); assert.equal(b[0].hex, b[1].hex); assert.notEqual(b[1].hex, b[2].hex); assert.ok(b.some(x => /dc turun/.test(x.isi))); assert.match(P.teksChart(c), /B3 \(kanan ke kiri\), benang/);
  const l = P.rapikanGambar(JSON.parse(JSON.stringify(c))); assert.equal(l.sel, c.sel); assert.equal(l.dasar, 'mozaik'); assert.equal(l.asli, 'garis');
});
test('langkah yang berulang diringkas', () => {
  const t = M.tulisLangkah([...'aabaabaabcc'].map(x => ({ a: 'sc', b: 'turun', c: 'lewat' })[x]), {});
  assert.equal(t.teks, '(2 sc, 1 dc turun) x 3, ch 3 (lewati 2)'); assert.equal(t.urutan[0], 'Ulangi 3 kali: 2 tusuk biasa, lalu 1 tusukan panjang turun');
});
test('jaring: lubang pas, tali menyambung, untuk banyak ukuran', () => {
  for (const [tus, bar] of [[8, 9], [16, 18], [24, 26], [30, 33]]) for (const w of [5, 7.5, 11]) for (const lubang of [1, 2, 3]) for (const tali of [0, 5, 35]) {
    const p = P.rapikanBentuk({ nama: 'J', tipe: 'jaring', w, h: 20, lubang, tali }), h = periksa(p, { tus, bar }), S = lubang + 1, T = P.urutkanTusukan(h), N = h.putaran[h.kulit].n;
    assert.equal(N % S, 0); assert.ok(Math.abs(h.jadi.w - w) < S * 10 / tus / Math.PI + .01); assert.equal(h.putaran.length, h.kulit + Math.round((20 - 10 / bar) / (22 / bar)) + 1 + (tali ? 1 : 0));
    for (const t of T) for (const a of t.asal) { const n = t.diri ? t.k : h.putaran[t.no - 2].n; assert.ok(a >= 0 && a < n, `${t.no} ${t.k} ${a}`); }
    if (tali) assert.ok(h.putaran.at(-1).n / 2 * h.tb >= Math.PI * h.jadi.w / 2 - .01);
  }
  assert.match(P.teksBentuk(buatContoh('jaring').item[0], P.hitungBentuk(buatContoh('jaring').item[0], { tus: 8, bar: 9 })), /R4: \(dc, ch 2, lewati 2\) x 6 \[18\]/);
});
test('stroberi: biji di dalam rajutan, daun lebih lebar dari buah di bawahnya', () => {
  const p = buatContoh('keychain'), [b, d] = p.item, h = P.hitungBentuk(b, p), D = P.hitungBentuk(d, p); assert.ok(h.biji.length > 12);
  for (const x of h.biji) assert.ok(x.k < h.putaran[x.no - 1].n); assert.match(P.penutup(b, h), /sulam biji hitam.*R4 di tusukan/);
  D.y.forEach((y, i) => { const t = d.y + D.jadi.h - y, k = h.y.findIndex(v => v >= t); if (k > 0) assert.ok(D.r[i] >= h.r[k] - .05, `${i}: ${D.r[i]} < ${h.r[k]}`); });
  assert.deepEqual(P.kelompokWarna(p).map(x => x.nama), ['Buah', 'Biji', 'Daun']);
});
test('hiasan dan motif bisa diganti tanpa menghilangkan yang lama', () => {
  const p = buatContoh('tumbler'), n = () => P.kelompokWarna(p).map(x => x.nama), [t, c] = p.item, sel = () => P.hitungBentuk(t, p, c).putaran.some(q => q.sel);
  assert.deepEqual(n(), ['Tepi', 'Badan', 'Tulisan']); assert.ok(sel()); t.hias = 'polos'; assert.deepEqual(n(), ['Tepi', 'Badan']); assert.ok(!sel()); t.hias = 'mozaik'; assert.deepEqual(n(), ['Tepi', 'Badan', 'Mozaik']); assert.ok(!sel());
  const l = buatContoh('lembaran'), g = l.item[0]; assert.equal(P.kelompokWarna(l).length, 3); g.dasar = 'polos'; P.ukuranDasar(g, 40, 390, gambarMotif); assert.equal(g.h, 390); assert.ok(/^0+$/.test(g.sel)); assert.equal(P.kelompokWarna(l).length, 1);
});
test('lembaran: bagian tidak dirajut ikut ke pola, data tersimpan, dan ganti ukuran', () => {
  assert.ok(!/Bagian 1/.test(P.teksChart(buatContoh('lembaran').item[0]))); const Y = buatContoh('kupluk'), c = Y.item[0];
  const L = P.rapikanGambar({ w: 3, h: 2, sel: '000000', kosong: '010000', bentuk: 'leher' }); assert.equal(L.kosong, '010000'); assert.equal(L.bentuk, 'bebas'); // proyek dari template yang sudah dihapus
  P.ukuranDasar(c, 130, 57, gambarMotif); assert.equal(c.w, 132); assert.equal(c.kosong.length, c.w * c.h);
  const t = P.teksChart(c); assert.match(t, /Bagian 6 dari 6:/); assert.match(t, /Setelah baris ini, gunting benang/); assert.match(t, /6 sela tertutup/); assert.match(t, /Sambung benang baru di tusukan ke-\d+ dari/);
  const B = P.barisChart(c), Q = P.rapikanProyek(JSON.parse(JSON.stringify(Y))).item[0]; assert.equal(Q.kosong, c.kosong); assert.equal(Q.bentuk, 'kupluk'); assert.equal(B.reduce((s, b) => s + b.n, 0), [...c.kosong].filter(v => v === '0').length);
  P.gantiBenang(Y, 16, 18, gambarMotif); assert.equal(c.w % 6, 0); assert.equal(c.kosong.length, c.w * c.h);
  assert.ok(!('kosong' in P.rapikanGambar({ w: 2, h: 2, sel: '0000', kosong: '1111' }))); assert.ok(!('kosong' in P.rapikanGambar({ w: 2, h: 2, kosong: 'rusak' })));
  const kecil = P.rapikanGambar({ w: 4, h: 2, pal: ['#ffffff', '#141414'], sel: '01100110', kosong: '10000000', tempel: [{ w: 99, sel: 'zz', x: 'a' }] }); P.cermin(kecil); assert.equal(kecil.kosong, '00010000'); assert.ok(!kecil.tempel); P.ubahUkuran(kecil, 6, 4); assert.equal(kecil.kosong.length, 24); assert.equal(kecil.kosong.indexOf('1'), 6 + 4);
});

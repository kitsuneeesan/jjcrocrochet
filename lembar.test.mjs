import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './lembar.js';

const buat = (gambar, lain = {}) => { const h = gambar.length, w = gambar[0].length; return { w, h, mode: 'datar', pal: ['#ffffff', '#141414'], sel: '0'.repeat(w * h), kosong: gambar.join('').replace(/[^.]/g, '0').replace(/\./g, '1'), bentuk: 'bebas', ...lain }; };
// Cek yang berlaku untuk bentuk apa pun: tiap kotak dirajut sekali, tiap tusukan punya pijakan yang sudah jadi.
function periksa(c, kidal = false) {
  const S = L.langkahLembar(c, kidal), jadi = new Set(), K = (r, x) => r * 1000 + x, isi = (r, x) => c.kosong?.[(c.h - 1 - r) * c.w + x] !== '1';
  assert.equal(S.length, L.jumlahLangkah(c));
  S.forEach((s, i) => {
    assert.equal(s.no, i + 1); assert.equal(s.kanan, (s.r % 2 === 0) !== kidal);
    const xs = s.kotak.map(t => t.x); xs.forEach((x, k) => k && assert.equal(x - xs[k - 1], s.kanan ? -1 : 1, 'urut tanpa loncat'));
    const pakai = s.kotak.filter(t => t.op !== 'ch').flatMap((t, k, a) => t.op === 'inc' && a[k - 1]?.op === 'inc' && a[k - 1].asal[0] === t.asal[0] ? [] : t.asal);
    assert.equal(new Set(pakai).size, pakai.length, 'satu lubang tidak dipakai dua kali');
    for (const t of s.kotak) {
      assert.equal(isi(s.r, t.x), t.op !== 'ch'); assert.ok(!jadi.has(K(s.r, t.x)), 'sekali saja');
      const siap = s.catatan.some(k => /rantai/i.test(k)) || s.r === 0 || i === 0;
      if (t.op !== 'ch' && !siap) for (const x of t.asal) assert.ok(jadi.has(K(s.r - 1, x)), `baris ${s.r + 1} kotak ${x} belum punya pijakan`);
    }
    s.kotak.forEach(t => jadi.add(K(s.r, t.x)));
  });
  for (let r = 0; r < c.h; r++) for (let x = 0; x < c.w; x++) if (isi(r, x)) assert.ok(jadi.has(K(r, x)), 'semua terajut');
  return S;
}
const ops = s => s.kotak.map(t => t.op).join(' ');

test('kotak penuh: satu langkah per baris', () => { const c = buat(['xxxx', 'xxxx', 'xxxx']); delete c.kosong; const S = periksa(c); assert.equal(S.length, 3); assert.ok(S.every(s => !s.catatan.length && s.bagian === 1)); });
test('pinggir menyempit dan melebar', () => {
  let S = periksa(buat(['.xxx.', 'xxxxx'])); assert.equal(ops(S[1]), 'dec sc dec'); assert.deepEqual(S[1].kotak[0].asal, [0, 1]);
  S = periksa(buat(['...xxxxx', 'xxxxxxxx'])); assert.match(S[1].catatan.join(), /Lewati 3 tusukan pertama pakai sl st/);
  S = periksa(buat(['xxxxx...', 'xxxxxxxx'])); assert.match(S[1].catatan.join(), /Sisakan 3 tusukan di ujung kanan/);
  S = periksa(buat(['xxxxx', '.xxx.'])); assert.equal(ops(S[1]), 'inc inc sc inc inc'); S = periksa(buat(['xxx', '.x.'])); assert.deepEqual(S[1].kotak.map(t => t.asal[0]), [1, 1, 1]);
  S = periksa(buat(['xxxxxx', '..xx..'])); assert.match(S[1].catatan.join(), /Tambah 2 rantai di awal: buat 3 rantai.*Siapkan 2 rantai.*ujung kanan/);
  S = periksa(buat(['.x.', 'xxx'])); assert.deepEqual(S[1].kotak[0].asal, [0, 1, 2]); S = periksa(buat(['.xx', 'xx.'])); assert.equal(ops(S[1]), 'sc sc');
});
test('belahan: tiap sisi diselesaikan, sisi kedua pakai benang baru', () => {
  const S = periksa(buat(['xx...xx', 'xx...xx', 'xxxxxxx'])); assert.deepEqual(S.map(s => [s.r, s.a, s.bagian]), [[0, 0, 1], [1, 0, 1], [2, 0, 1], [1, 5, 2], [2, 5, 2]]);
  assert.match(S[1].catatan.join(), /Berhenti di sini/); assert.ok(S[2].putus); assert.match(S[3].catatan.join(), /Sambung benang baru di tusukan ke-6 dari kiri di baris 1/);
});
test('lubang di tengah: 1 baris dijembatani langsung, lebih tinggi dirajut per sisi dulu', () => {
  let S = periksa(buat(['xxxxx', 'xx.xx', 'xxxxx'])); assert.equal(S.length, 3); assert.equal(ops(S[1]), 'sc sc ch sc sc'); assert.equal(ops(S[2]), 'sc sc sc sc sc');
  S = periksa(buat(['xxxxx', 'xx.xx', 'xx.xx', 'xxxxx'])); assert.equal(S.length, 5); assert.equal(S.filter(s => ops(s).includes('ch')).length, 1);
});
test('mulai dari beberapa potongan lalu bersatu', () => { const S = periksa(buat(['xxxxx', 'xx.xx', 'xx.xx'])); assert.equal(S.length, 4); assert.equal(S.filter(s => s.r === 0).length, 2); });
test('potongan yang terlepas ketahuan', () => { assert.ok(L.terlepas(buat(['xx.', '...', 'xxx']))); assert.ok(L.terlepas(buat(['x..', '.xx']))); assert.ok(!L.terlepas(buat(['xxxxx', 'xx.xx', 'xx.xx']))); });
const kupluk = c => Object.assign(c, { bentuk: 'kupluk', kosong: L.buatKupluk(c.w, c.h) });
test('kupluk sah di banyak ukuran, juga untuk kidal', () => {
  for (const W of [24, 42, 96, 132, 162, 198]) for (const H of [6, 20, 57, 104]) for (const kidal of [false, true]) {
    const c = kupluk(buat(Array(H).fill('x'.repeat(W)))); if (!c.kosong.includes('1')) continue; const S = periksa(c, kidal); assert.ok(!L.terlepas(c));
    if (W / 4 * 1.09 <= H * .7) { assert.equal(S.filter(s => s.r === H - 1).length, 6); assert.ok(S.every(s => !s.catatan.some(k => /sl st|Siapkan|rantai baru/.test(k))), 'pinggir ujung menyempit satu-satu'); }
  }
});
test('disapu sendiri: pinggir, belahan atas, dan lubang tengah', () => {
  for (const kidal of [false, true]) {
    const S = periksa(buat(['xxxx...xxxx', 'xxxx...xxxx', 'xxxxxxxxxxx', 'xxxx...xxxx', '.xxxxxxxxx.', 'xxxxxxxxxxx']), kidal), atas = S.filter(s => s.r === 5); assert.equal(atas.length, 2); assert.equal(atas[0].b - atas[0].a, atas[1].b - atas[1].a);
    assert.ok(S.some(s => s.kotak.filter(t => t.op === 'ch').length === 3), 'lubang tengah dijembatani 3 rantai');
  }
});
test('bentuk acak: selalu bisa dirajut urut', () => {
  let acak = 7; const a = () => (acak = acak * 16807 % 2147483647) / 2147483647;
  for (let u = 0; u < 400; u++) { const W = 3 + Math.floor(a() * 12), H = 2 + Math.floor(a() * 10), p = a() * .5, c = buat(Array.from({ length: H }, () => Array.from({ length: W }, () => a() < p ? '.' : 'x').join(''))); if (c.kosong.includes('0')) periksa(c, u % 2 === 1); }
});
test('mozaik tetap kotak penuh', () => { const c = buat(['x.x.', 'xxxx', 'xxxx', 'xxxx'], { dasar: 'mozaik', ubin: { mozaik: { w: 2, h: 2, sel: '0000' } } }); assert.equal(L.jumlahLangkah(c), 4); assert.equal(L.langkahLembar(c)[3].kotak.length, 4); });
test('ukuran berubah: bentuk ikut, yang diubah sendiri diskalakan', () => {
  const c = buat(Array(60).fill('x'.repeat(120))); kupluk(c); const lama = { w: 120, h: 60 }; Object.assign(c, { w: 60, h: 30, sel: '0'.repeat(1800) }); L.sesuaikan(c, lama); assert.equal(c.kosong, L.buatKupluk(60, 30));
  assert.ok(L.kosongkan(c, 0, 0, true)); assert.ok(c.tangan); assert.equal(c.bentuk, 'kupluk'); Object.assign(c, { w: 120, h: 60, sel: '0'.repeat(7200) }); L.sesuaikan(c, { w: 60, h: 30 }); assert.equal(c.kosong.length, 7200); assert.equal(c.kosong[59 * 120 + 1], '1');
  const d = buat(['x.']); assert.ok(!L.kosongkan(d, 0, 0, true)); assert.ok(L.kosongkan(d, 1, 0, false)); assert.equal(d.kosong, undefined);
});
test('tempelan: tembus, diulang rata, melewati yang tidak dirajut', () => {
  const c = buat(Array(6).fill('x'.repeat(20))); delete c.kosong; const m = { w: 2, h: 2, sel: '1001', pal: ['#ffffff', '#e0282e'] }, sel = L.samakanWarna(c, m); assert.equal(sel, '2002'); assert.equal(c.pal.length, 3);
  c.tempel = [{ id: 'a', nama: 'x', w: 2, h: 2, sel, x: 3, y: 1, ulang: false, jarak: 2 }]; const s = L.selJadi(c); assert.equal(s[3 * 20 + 3], '2'); assert.equal(s[3 * 20 + 4], '0'); assert.equal(s[4 * 20 + 4], '2');
  c.tempel[0].ulang = true; const x = L.letakTempel(c, c.tempel[0]); assert.equal(x.length, 5); assert.ok(x.every((v, i) => !i || v - x[i - 1] === 4)); c.kosong = '0'.repeat(119) + '1'; c.kosong = c.kosong.slice(0, 80 + x[1] + 1) + '1' + c.kosong.slice(80 + x[1] + 2); assert.equal(L.letakTempel(c, c.tempel[0]).length, 4);
  L.satukan(c); assert.ok(!c.tempel && c.sel.includes('2'));
});
test('kupluk jadi: keliling menyusut sampai kecil di puncak', () => { const c = buat(Array(57).fill('x'.repeat(132))); kupluk(c); const { h, tusukan } = L.hitungKupluk(c, { tus: 24, bar: 26 }); assert.ok(Math.abs(h.r[0] - 8.75) < .1); assert.ok(h.r.at(-1) < 1.3); assert.ok(h.jadi.h > 13 && h.jadi.h < 20); assert.equal(tusukan.length, [...c.kosong].filter(v => v === '0').length); });

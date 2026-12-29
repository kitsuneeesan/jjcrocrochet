// Jalankan: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './pola.js';
import * as J from './jaring.js';

const BENANG = [[8, 9], [16, 18], [24, 26], [30, 33]], buat = o => P.rapikanBentuk({ nama: 'J', tipe: 'jaring', w: 7.5, h: 20, tali: 0, lubang: 2, ...o });
const hitung = (o, [tus, bar] = BENANG[1], kidal = false) => { const p = buat(o), u = { tus, bar }, h = P.hitungBentuk(p, u, null, kidal); return { p, h, T: P.urutkanTusukan(h), ...J.ukuranJaring(p, u) }; };
const barisSel = s => Array.from({ length: s.h }, (_, j) => s.sel.slice((s.h - 1 - j) * s.w, (s.h - j) * s.w)); // dari bawah

test('lubang tertutup: jumlah tusukan tetap, dan tiap tusukan masuk ke tempat yang ada', () => {
  for (const benang of BENANG) for (const lubang of [1, 2, 3]) for (const corak of Object.keys(J.CORAK)) for (const kidal of [false, true]) {
    const polos = hitung({ lubang }, benang, kidal), { h, T, m, J: B } = hitung({ lubang, corak }, benang, kidal), S = lubang + 1, N = m * S;
    assert.deepEqual(h.putaran.map(q => q.n), polos.h.putaran.map(q => q.n)); assert.deepEqual(h.jadi, polos.h.jadi);
    const sel = J.polaJaring({ corak }, m, B), baris = barisSel(sel);
    for (let j = 0; j < B; j++) {
      const t = T.filter(x => x.no === h.kulit + 1 + j), tutup = [...baris[j]].filter(v => v === '1').length;
      assert.equal(t.length, N); assert.equal(t.filter(x => x.op === 'dc').length, m + tutup * lubang, `${corak} ${j}`);
      for (const x of t) if (x.op === 'dc') { const a = x.asal[0]; assert.ok(a >= 0 && a < N); assert.ok(Math.abs(((x.k + (j ? S / 2 : 0) - a) % N + N) % N) < 1e-9); }
    }
    assert.ok(T.filter(x => x.no === h.kulit + B + 1).every(x => x.op === 'sc' && x.asal[0] < N));
    if (corak !== 'polos' && J.muatCorak(corak, m, B)) assert.ok(sel.sel.includes('1') && sel.sel.includes('0'), `${corak} ${m}x${B}`);
    assert.equal(h.catatan.length, J.muatCorak(corak, m, B) ? 0 : 1);
  }
});
test('gambar dan rajutan sama, dilihat dari depan, untuk tangan kanan dan kidal', () => {
  for (const lubang of [1, 2, 3]) for (const benang of BENANG.slice(0, 3)) for (const kidal of [false, true]) {
    const { m, J: B } = J.ukuranJaring(buat({ lubang }), { tus: benang[0], bar: benang[1] }); let sel = ''; for (let i = 0; i < m * B; i++) sel += i * 7 % 5 < 2 ? '1' : '0';
    const { h, T } = hitung({ lubang, corak: 'sendiri', pola: { w: m, h: B, sel } }, benang, kidal), S = lubang + 1, N = m * S, arah = kidal ? -1 : 1, b = barisSel({ w: m, h: B, sel });
    const lihat = []; // [kolom di layar, putaran, tertutup]
    for (let j = 0; j < B; j++) { const no = h.kulit + 1 + j, t = T.filter(x => x.no === no); for (let i = 0; i < m; i++) lihat.push([-arah * ((i * S + S / 2 + .5) / N - h.punggung[no]) * m + (m - .5) / 2 - (j % 2) / 2, j, t[i * S + 1].op === 'dc']); }
    const sisa = lihat[0][0] - Math.floor(lihat[0][0]); // semua putaran bergeser sama, paling jauh setengah lubang dari tengah
    assert.ok([sisa, sisa - 1].filter(g => Math.abs(g) < .5 + 1e-6).some(g => lihat.every(([x, j, tutup]) => { const v = Math.round(x - g); return Math.abs(x - g - v) < 1e-6 && tutup === (b[j][((v % m) + m) % m] === '1'); })), `${m}x${B} ${kidal}`);
  }
});
test('pola sendiri: tetap di bawah dan di tengah kalau ukurannya berubah, data rusak dibuang', () => {
  const pola = { w: 4, h: 2, sel: '01101111' };
  assert.deepEqual(barisSel(J.polaJaring({ corak: 'sendiri', pola }, 6, 3)), ['011110', '001100', '000000']);
  assert.deepEqual(barisSel(J.polaJaring({ corak: 'sendiri', pola }, 4, 1)), ['1111']);
  assert.equal(buat({ corak: 'sendiri' }).corak, 'polos'); assert.equal(buat({ corak: '__proto__' }).corak, 'polos'); assert.equal(buat({ corak: 'sendiri', pola: { w: 1e9, h: 2, sel: '1' } }).pola, undefined);
  assert.equal(buat({ corak: 'sendiri', pola: { w: 2, h: 2, sel: '1x' } }).pola.sel, '1000');
});
test('kalimat pola: diringkas dan bisa dibaca', () => {
  const { h, p } = hitung({ corak: 'sendiri', pola: { w: 6, h: 8, sel: '001001' + '000000'.repeat(7) } }, BENANG[0]), q = h.putaran[h.kulit + 7];
  assert.match(q.teks, /\(dc, ch 2\) x 2, 3 dc/); assert.match(P.kalimatPutaran(q), /lubang terbuka.*1 lubang tertutup/); assert.match(h.putaran.at(-1).teks, /1 sc di tiap dc, 2 sc di tiap lubang jaring/);
  assert.match(P.teksBentuk(p, h), /Cara mengisi jaringnya: Lubang terbuka/);
  assert.equal(hitung({ corak: 'garis' }, BENANG[0]).h.putaran.find(x => /3 dc/.test(x.teks))?.teks, '(3 dc) x 6');
});

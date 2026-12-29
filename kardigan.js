// Kardigan dari kotak granny: tiap kotak dirajut memutar dari tengah, lalu dijahit.
// Jumlah tusukan tiap putaran mengikuti pola dari foto. Kalimatnya ditulis sendiri.
import { namaWarna } from './pola.js';

export const BENANG_KARDIGAN = [['#1c7a78', 'Dasar dan pinggiran'], ['#d9a4d3', 'Warna 2'], ['#e8572c', 'Warna 3'], ['#f0d39a', 'Warna 4'], ['#f0b51e', 'Warna 5']];
export const UKURAN_KARDIGAN = ['S', 'M', 'L'];
const TINGGI = { ch: .5, sc: 1, hdc: 1.5, dc: 2, tr: 3, dc2: 2, dc3: 2, slst: .5 }, LEBAR = { ch: .8, dc2: 1.6, dc3: 2 }, lebar = op => LEBAR[op] ?? 1;
const ulang = (n, v) => Array(n).fill(v), rantai = n => ulang(n, ['ch', null]), tiap = (op, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [op, a + i]);

// ---------- Motif ----------
// Satu putaran ditulis per seperempat kotak: [tusukan, sasaran]. Sasaran = nomor tusukan di seperempat putaran sebelumnya,
// [a, b] = sela di antara keduanya. Boleh lewat batas: itu berarti masuk ke seperempat berikutnya.
// sudut: jarak (lebar tusukan) dari sudut ke awal seperempat, minus kalau mulainya sebelum sudut. Tanpa sudut = masih bundar.
// q: 0 bundar, 1 persegi. w: nomor warna. sisi: [tusukan pertama setelah sudut, banyaknya] untuk putaran berikutnya.
const SDT = n => -(n + .8); // kelompok sudut: n tusukan, ch 2, n tusukan
const tiapTusukan = (op, n, w, sasaran, sisi, A) => ({ w, q: 1, sudut: SDT(n), ops: [...ulang(n, [op, sasaran]), ...rantai(2), ...ulang(n, [op, sasaran]), ...tiap(op, sisi[0], sisi[0] + sisi[1] - 1)], sisi: [n + 2, sisi[1] + 2 * n], pojok: [n, n + 1],
  teks: `${op} di tiap tusukan, (${n} ${op}, ch 2, ${n} ${op}) di sudut`, kalimat: `${n} ${op}, ch 2, ${n} ${op} di tiap sudut. Sisanya 1 ${op} di tiap tusukan.` });
const cincinAwal = (n, op, w) => ({ w, q: 0, ops: ulang(n / 4, [op, 'cincin']), teks: `${n} ${op} di magic ring`, kalimat: `Buat magic ring, lalu ${n} ${op} di dalamnya.` });

const kelopakTengah = () => [
  cincinAwal(8, 'sc', 2),
  { w: 4, q: 0, ops: [['dc2', 0], ...rantai(2), ['dc2', 1], ...rantai(2)], teks: '(1 kelopak dari 2 dc, ch 2) x 8', kalimat: 'Di tiap sc: 1 kelopak, lalu ch 2. Ulangi 8 kali.', catatan: 'Kelopak: 2 dc di lubang yang sama, digabung jadi satu di atas (dc2tog).' },
  { w: 0, q: 0, ops: [['dc3', [1, 2]], ...rantai(3), ['dc3', [4, 5]], ...rantai(3)], teks: '(1 kelopak dari 3 dc di lubang rantai, ch 3) x 8', kalimat: 'Di tiap lubang rantai: 1 kelopak, lalu ch 3. Ulangi 8 kali.', catatan: 'Kelopak di sini dari 3 dc yang digabung jadi satu di atas (dc3tog).' },
  { w: 3, q: 0, ops: [2, 6].flatMap(x => [['dc', x], ['dc', x], ['ch', null], ['dc', x], ['dc', x]]), teks: '(2 dc, ch 1, 2 dc) di tiap lubang rantai', kalimat: 'Di tiap lubang rantai: 2 dc, ch 1, 2 dc.' },
  { w: 2, q: 0, ops: [0, 1, 2, 2, 3, 4, 5, 6, 7, 7, 8, 9].map(x => ['dc', x]), teks: '1 dc di tiap dc, 2 dc di tiap ch 1', kalimat: '1 dc di tiap dc, dan 2 dc di tiap rantai.' },
  { w: 4, q: 0, ops: [1, 4, 7, 10].flatMap(x => ulang(3, ['dc', x])), teks: '3 dc di tiap tusukan ke-3, 16 kelompok', kalimat: '3 dc di satu lubang, lewati 2 tusukan. Ulangi sampai 16 kelompok.' },
  { w: 1, q: .9, sudut: SDT(3), ops: [...ulang(3, ['tr', [2, 3]]), ...rantai(2), ...ulang(3, ['tr', [2, 3]]), ...rantai(2), ['sc', [5, 6]], ...rantai(3), ['sc', [8, 9]], ...rantai(3), ['sc', [11, 12]], ...rantai(2)], pojok: [3, 4], sela: [[8, 9], 12, 16, [19, 20]],
    teks: '(3 tr, ch 2, 3 tr di sela, ch 2, sc di sela, ch 3, sc, ch 3, sc, ch 2) x 4', kalimat: 'Di satu sela kelompok: 3 tr, ch 2, 3 tr. Ini jadi sudut. Lalu ch 2, sc di sela berikutnya, ch 3, sc, ch 3, sc, ch 2. Ulangi 4 kali.' },
];
// Bunga yang kelopaknya jatuh di sudut, lalu diratakan jadi persegi.
const ratakan = (w, sc, dc, awal, q) => ({ w, q: 1, rata: true, t: 1, sudut: -.8, ops: [...rantai(2), ...tiap('sc', awal, awal + sc - 1), ...tiap('dc', awal + sc, awal + sc + dc - 1), ...tiap('tr', q, q + 2), ...tiap('dc', q + 3, q + 2 + dc), ...tiap('sc', q + 3 + dc, awal + q - 1)], sisi: [2, 2 * (sc + dc) + 3], pojok: [0, 1],
  teks: `(ch 2 di tengah kelopak, ${sc} sc, ${dc} dc, 3 tr di atas sc, ${dc} dc, ${sc} sc) x 4`, kalimat: `Mulai dari tengah kelopak: ch 2 untuk sudut, ${sc} sc, ${dc} dc, 3 tr di atas 3 sc yang pendek, ${dc} dc, ${sc} sc. Ulangi 4 kali.`, catatan: 'Putaran ini meratakan bunganya jadi persegi.' });
const duaWarna = (n, awal) => ({ w: 2, q: .9, sudut: -2.5, ops: [...ulang(5, ['dc', awal[0], 2]), ...Array.from({ length: n }, (_, i) => ['dc', awal[1] + i, (i >> 1) % 2 ? 2 : 1])], pojok: [2], sisi: [3, n + 4],
  isi: [[5, 2], ...Array.from({ length: n / 2 }, (_, i) => [2, i % 2 ? 2 : 1])], catatan: 'Benang yang tidak dipakai diselipkan di dalam tusukan, jadi tidak perlu digunting.' });
const polosSc = n => ({ w: 1, q: .9, sudut: -2.5, ops: tiap('sc', 0, n - 1), pojok: [2], sisi: [3, n - 1], teks: '1 sc di tiap tusukan', kalimat: '1 sc di tiap tusukan. Sudutnya tidak ditambah.' });

// mulai: jumlah kelompok per sisi (sudut dihitung 1) di putaran kelompok pertama. ke: tusukan sisi yang ditusuk di putaran itu.
export const MOTIF_KOTAK = {
  bingkai: { nama: 'Bunga bingkai', mulai: 7, ke: [3, 6, 10, 14, 17], grup: [0, 1, 0], inti: [
    cincinAwal(16, 'tr', 0),
    { w: 3, q: 0, ops: [0, 0, 1, 1, 2, 2, 3, 3].map(x => ['tr', x]), teks: '2 tr di tiap tusukan', kalimat: '2 tr di tiap tusukan.' },
    { w: 2, q: .25, ops: [...tiap('sc', 0, 2), ...[3, 4, 5, 6, 7].flatMap(x => ulang(2, ['tr', x]))], teks: '(3 sc, 2 tr di tiap 5 tusukan berikutnya) x 4', kalimat: '3 sc, lalu 2 tr di tiap 5 tusukan berikutnya. Ulangi 4 kali.' },
    { w: 4, q: .5, ops: [...tiap('sc', 0, 2), ...[2, 1, 2, 1, 2, 2, 1, 2, 1, 2].flatMap((n, i) => ulang(n, ['dc', 3 + i]))], teks: '(3 sc, 16 dc di atas 10 tr: 2, 1, 2, 1, 2, 2, 1, 2, 1, 2) x 4', kalimat: 'sc di atas 3 sc. Di atas 10 tr buat 16 dc, isi tiap tusukannya: 2, 1, 2, 1, 2, 2, 1, 2, 1, 2. Ulangi 4 kali.' },
    ratakan(0, 5, 3, 11, 19),
  ] },
  mandala: { nama: 'Mandala', mulai: 7, grup: [1, 2, 0], keTeks: 'sc', inti: [...kelopakTengah(),
    { w: 0, q: 1, sudut: SDT(3), ops: [...ulang(3, ['hdc', [3, 4]]), ...rantai(2), ...ulang(3, ['hdc', [3, 4]]), ...[[8, 9], 12, 16, [19, 20]].flatMap(x => ulang(3, ['hdc', x]))], pojok: [3, 4], teks: '(3 hdc, ch 2, 3 hdc) di sudut, 3 hdc di tiap lubang rantai', kalimat: '3 hdc, ch 2, 3 hdc di tiap sudut. 3 hdc di tiap lubang rantai.' },
    { w: 3, q: 1, sudut: SDT(3), ikut: true, ops: [...ulang(3, ['hdc', [3, 4]]), ...rantai(2), ...ulang(3, ['hdc', [3, 4]]), ...[7, 10, 13, 16, 19].flatMap((x, i) => [...(i ? rantai(3) : []), ['sc', [x, x + 1]]])], pojok: [3, 4], sela: [8, 12, 16, 20, 24], teks: '(3 hdc, ch 2, 3 hdc) di sudut, 1 sc di tiap sela dengan ch 3 di antaranya', kalimat: '3 hdc, ch 2, 3 hdc di tiap sudut. Di sisinya 1 sc di tiap sela, dengan ch 3 di antara tiap sc.' },
  ] },
  cincin: { nama: 'Cincin', mulai: 7, ke: [3, 6, 9, 12, 15], grup: [2, 1, 0], inti: [
    cincinAwal(12, 'dc', 1),
    { w: 0, q: 0, ops: [['sc', 0], ['sc', 1], ['sc', 2], ['sc', 2]], teks: '(2 sc, 2 sc di satu lubang) x 4', kalimat: '2 sc, lalu 2 sc di satu lubang. Ulangi 4 kali.' },
    { w: 4, q: .8, sudut: SDT(2), ops: [...ulang(2, ['dc', 0]), ...rantai(2), ...ulang(2, ['dc', 0]), ...tiap('dc', 1, 3)], pojok: [2, 3], sisi: [4, 7], teks: '((2 dc, ch 2, 2 dc) di satu lubang, 3 dc) x 4', kalimat: '2 dc, ch 2, 2 dc di satu lubang untuk sudut, lalu 3 dc. Ulangi 4 kali.' },
    tiapTusukan('sc', 1, 0, [2, 3], [4, 7]), tiapTusukan('dc', 2, 3, [1, 2], [3, 9]), tiapTusukan('sc', 1, 0, [2, 3], [4, 13]), tiapTusukan('hdc', 1, 2, [1, 2], [3, 15]),
  ] },
  merahmuda: { nama: 'Kotak merah muda', mulai: 7, ke: [3, 6, 9, 12, 15], grup: [4, 3, 0], inti: [
    cincinAwal(12, 'dc', 0),
    { w: 3, q: 0, ops: [0, 1, 2, 2].map(x => ['hdc', x]), teks: '(2 hdc, 2 hdc di satu lubang) x 4', kalimat: '2 hdc, lalu 2 hdc di satu lubang. Ulangi 4 kali.' },
    { w: 4, q: .2, ops: [0, 1, 2, 3, 3].map(x => ['sc', x]), teks: '(3 sc, 2 sc di satu lubang) x 4', kalimat: '3 sc, lalu 2 sc di satu lubang. Ulangi 4 kali.' },
    { w: 1, q: .7, sudut: -.8, ops: [...rantai(2), ...tiap('sc', 0, 4)], pojok: [0, 1], sisi: [2, 5], teks: '(5 sc, ch 2) x 4', kalimat: '5 sc, lalu ch 2 untuk sudut. Ulangi 4 kali.' },
    tiapTusukan('dc', 2, 2, [0, 1], [2, 5]), tiapTusukan('dc', 2, 1, [2, 3], [4, 9]), tiapTusukan('dc', 2, 1, [2, 3], [4, 13]),
  ] },
  papan: { nama: 'Papan catur', mulai: 8, ke: [2, 5, 8, 11, 14, 17], grup: [0, 0], inti: [
    cincinAwal(12, 'dc', 2), duaWarna(2, [0, 1]), polosSc(7), duaWarna(6, [2, 3]), polosSc(11), duaWarna(10, [2, 3]), polosSc(15), duaWarna(14, [2, 3]), polosSc(19),
  ] },
  ular: { nama: 'Ular', mulai: 8, ke: [3, 7, 10, 14, 17, 21], grup: [0, 0], ular: 3, inti: [
    { w: 0, q: .5, sudut: -.8, ops: [...rantai(2), ...ulang(3, ['dc', 'cincin'])], pojok: [0, 1], sisi: [2, 3], teks: '(3 dc, ch 2) x 4 di magic ring', kalimat: 'Buat magic ring, lalu 3 dc, ch 2 di dalamnya. Ulangi 4 kali.' },
    tiapTusukan('dc', 2, 0, [0, 1], [2, 3]), ...[7, 11, 15, 19].map(n => tiapTusukan('dc', 2, 0, [2, 3], [4, n])),
  ] },
  aster: { nama: 'Aster', mulai: 6, op: 'hdc', grup: [0, 0], keTeks: 'lubang rantai', inti: kelopakTengah() },
  aster2: { nama: 'Aster krem', mulai: 6, op: 'hdc', grup: [3, 0], keTeks: 'lubang rantai', inti: kelopakTengah() },
  bungakecil: { nama: 'Bunga kecil', mulai: 7, ke: [3, 6, 9, 12, 15], grup: [0], inti: [
    cincinAwal(12, 'dc', 0),
    { w: 3, q: 0, ops: [0, 0, 1, 1, 2, 2].map(x => ['dc', x]), teks: '2 dc di tiap tusukan', kalimat: '2 dc di tiap tusukan.' },
    { w: 2, q: .25, ops: [...tiap('sc', 0, 2), ...[3, 4, 5].flatMap(x => ulang(2, ['tr', x]))], teks: '(3 sc, 2 tr di tiap 3 tusukan berikutnya) x 4', kalimat: '3 sc, lalu 2 tr di tiap 3 tusukan berikutnya. Ulangi 4 kali.' },
    { w: 4, q: .5, ops: [...tiap('sc', 0, 2), ...[3, 4, 5, 6, 7, 8].flatMap(x => ulang(2, ['dc', x]))], teks: '(3 sc, 2 dc di tiap 6 tr) x 4', kalimat: 'sc di atas 3 sc, lalu 2 dc di tiap 6 tr. Ulangi 4 kali.' },
    ratakan(1, 4, 2, 9, 15), tiapTusukan('hdc', 1, 0, [0, 1], [2, 15]),
  ] },
};
// Putaran kelompok: T = jumlah kelompok per sisi, sudut dihitung 1.
function putaranKelompok(M, T, i) {
  const op = i ? 'dc' : M.op ?? 'dc', L = M.inti.at(-1), S = L.sisi, sasaran = i ? Array.from({ length: T - 2 }, (_, j) => [7 + 3 * j, 8 + 3 * j]) : M.ke ? M.ke.map(k => S[0] + k - 1) : L.sela, pojok = i ? [3, 4] : L.pojok.length > 1 ? L.pojok : L.pojok[0];
  const di = i ? 'tiap sela' : M.ke ? `tusukan ke-${M.ke.slice(0, -1).join(', ')} dan ${M.ke.at(-1)} di tiap sisi` : `tiap ${M.keTeks}`;
  return { w: M.grup[Math.min(i, M.grup.length - 1)], q: 1, sudut: SDT(3), grup: T, ops: [...ulang(3, [op, pojok]), ...rantai(2), ...ulang(3, [op, pojok]), ...sasaran.flatMap(x => ulang(3, [op, x]))],
    teks: `(3 ${op}, ch 2, 3 ${op}) di sudut, 3 ${op} di ${di}`, kalimat: `3 ${op}, ch 2, 3 ${op} di tiap sudut. Lalu 3 ${op} di ${di}.` };
}
const tepiKotak = T => ({ w: 0, q: 1, sudut: SDT(1), tepi: true, ops: [['sc', [3, 4]], ...rantai(2), ['sc', [3, 4]], ...tiap('sc', 5, 4 + 3 * T)], teks: 'sc di tiap dc, (1 sc, ch 2, 1 sc) di sudut', kalimat: '1 sc di tiap dc. Di tiap sudut: 1 sc, ch 2, 1 sc.' });
export function putaranMotif(m, T) { const M = MOTIF_KOTAK[m], o = [...M.inti]; for (let i = 0; M.mulai + i <= T; i++) o.push(putaranKelompok(M, M.mulai + i, i)); return [...o, tepiKotak(T)]; }
export const kelompokSisi = (besar, kecil) => (kecil ? 7 : 9) + besar;
export const sisiKotak = T => 3 * T + 2; // tusukan per sisi

// ---------- Letak ----------
const NAMA_LETAK = { belakang: ['kiri atas', 'kanan atas', 'kiri bawah', 'kanan bawah'], kanan: ['atas', 'bawah'], kiri: ['atas', 'bawah'], lkanan: ['atas, sisi belakang', 'atas, sisi depan', 'bawah, sisi belakang', 'bawah, sisi depan'], lkiri: ['atas, sisi depan', 'atas, sisi belakang', 'bawah, sisi depan', 'bawah, sisi belakang'] };
export const ISI_AWAL = { belakang: ['bingkai', 'mandala', 'cincin', 'merahmuda'], kanan: ['bingkai', 'cincin'], kiri: ['mandala', 'merahmuda'], lkanan: ['ular', 'papan', 'bungakecil', 'aster'], lkiri: ['ular', 'papan', 'bungakecil', 'aster2'] };
export const LETAK = Object.keys(ISI_AWAL);
const kecilDi = (letak, i) => letak[0] === 'l' && i > 1, leherDi = (letak, i) => (letak === 'kanan' || letak === 'kiri') && !i;
export const bolehDi = (m, letak, i, besar) => MOTIF_KOTAK[m].mulai <= kelompokSisi(besar, kecilDi(letak, i)) - (leherDi(letak, i) ? 2 : 0);
export const namaLetak = (letak, i) => NAMA_LETAK[letak][i];
const kisi = letak => letak === 'kanan' || letak === 'kiri' ? 1 : 2;

// ---------- Satu kotak: tempat tiap tusukan ----------
const mod = (a, n) => ((a % n) + n) % n;
// Hasilnya per putaran: { ...putaran, isi: [{ op, w, a, b, p, asal, lubang, sudut, lb }], cincin }. Titik dalam cm dari tengah kotak.
export function susunKotak(m, T, sisi, { leher = null, arah = 1 } = {}) {
  const R = putaranMotif(m, T), W = R.map(r => r.ops.reduce((s, [op]) => s + lebar(op), 0)), pusat = R.map(r => { let c = 0; return r.ops.map(([op]) => (c += lebar(op)) - lebar(op) / 2); });
  // Putaran tanpa sudut diputar supaya tusukannya segaris dengan putaran di luarnya.
  const geser = R.map(r => r.sudut);
  for (let i = R.length - 2; i >= 0; i--) if (geser[i] === undefined) {
    let s = 0, n = 0; const u = x => Math.floor(x / R[i].ops.length) + pusat[i][mod(x, R[i].ops.length)] / W[i];
    R[i + 1].ops.forEach(([, ke], k) => { if (ke === null) return; for (const x of [ke].flat()) { s += (geser[i + 1] + pusat[i + 1][k]) / W[i + 1] - u(x); n++; } }); geser[i] = s / n * W[i];
  }
  const t = R.map(r => r.t ?? Math.max(...r.ops.map(([op]) => TINGGI[op]))), jumlah = t.reduce((a, b) => a + b, .5), satuan = sisi / 2 / jumlah, S = [.5 * satuan]; t.forEach(x => S.push(S.at(-1) + x * satuan));
  const awal = (leher ?? 45) * Math.PI / 180, putar = a => [Math.cos(a), Math.sin(a)];
  const bentuk = (u, q) => { // titik di garis luar seukuran 1, u = seperempat putaran dihitung dari sudut pertama
    const i = Math.floor(u), f = u - i, [cx, cy] = putar(awal + arah * Math.PI / 2 * u), P = putar(awal + arah * Math.PI / 2 * i), Q = putar(awal + arah * Math.PI / 2 * (i + 1)), k = Math.SQRT2;
    return [(1 - q) * cx + q * k * (P[0] + (Q[0] - P[0]) * f), (1 - q) * cy + q * k * (P[1] + (Q[1] - P[1]) * f)];
  };
  const kali = (p, s) => [p[0] * s, p[1] * s], campur = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], rata = L => [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
  const lewatPutaran = R.map((r, i) => !leher && leher !== 0 ? 0 : r.grup ? Math.max(0, r.grup - (T - 3)) : r.tepi ? 3 : r.ikut && R[i + 1].grup > T - 3 ? 1 : 0);
  const hasil = []; let lalu = null;
  R.forEach((r, i) => {
    const n = r.ops.length, semua = [];
    for (let s = 0; s < 4; s++) r.ops.forEach(([op, ke, w], k) => {
      const u = s + (geser[i] + pusat[i][k]) / W[i], sasaran = ke === null || ke === 'cincin' ? [] : [ke].flat().map(x => lalu[mod(s * lalu.length / 4 + x, lalu.length)]);
      const dasar = sasaran.length ? sasaran.reduce((a, x) => a + x.S, 0) / sasaran.length : S[i], St = op === 'ch' ? S[i + 1] - .2 * satuan : r.rata ? S[i + 1] : Math.min(S[i + 1], dasar + TINGGI[op] * satuan);
      const p = kali(bentuk(u, r.q), St), sisiKe = Math.floor(u), sudut = r.q > .6 ? awal + arah * Math.PI / 2 * (sisiKe + .5) : awal + arah * Math.PI / 2 * u;
      const b = sasaran.length > 1 || (sasaran[0]?.op === 'ch') ? rata(sasaran.map(x => campur(x.p, x.dasar, x.op === 'ch' ? 0 : .3))) : sasaran.length ? sasaran[0].p : kali(bentuk(u, 0), S[0]);
      const jarak = 8 * St * (r.q > .6 ? 1 : Math.PI / 4) / (4 * W[i]) * lebar(op);
      semua.push({ op, w: w ?? r.w, u, S: St, p, dasar: b, sudut, jarak, k: s * n + k, asal: sasaran.map(x => x.k), sela: sasaran.length > 1 || sasaran[0]?.op === 'ch', cincin: ke === 'cincin' });
    });
    lalu = semua; const L = lewatPutaran[i]; let pakai = semua;
    if (L) { const s = r.tepi ? 1 : 3, putong = r.tepi ? 1 + 3 * 3 : 3 * L; pakai = [...semua.slice(s + 2), ...semua.slice(0, s + 2)].slice(putong, -(putong + 2)); }
    const isi = pakai.map(x => {
      const miring = [Math.sin(x.sudut) * x.jarak * .6 * arah, -Math.cos(x.sudut) * x.jarak * .6 * arah]; // arah kerja, untuk rantai yang rebah
      return { op: x.op, w: x.w, p: x.p, sudut: x.sudut, asal: x.asal, sela: x.sela, cincin: x.cincin, lubang: x.op === 'ch' ? [] : ulang({ dc2: 2, dc3: 3 }[x.op] ?? 1, x.dasar), ...(x.op === 'ch' ? { b: [x.p[0] + miring[0], x.p[1] + miring[1]], a: [x.p[0] - miring[0], x.p[1] - miring[1]], lb: satuan * .55 } : { b: x.dasar, a: x.p, lb: Math.min(sisi / sisiKotak(T) * (x.op === 'dc3' ? 1.7 : x.op === 'dc2' ? 1.4 : 1.2), x.jarak * 1.2) }) };
    });
    if (L && r.tepi) { // sc di sepanjang potongan leher
      const a = isi.at(-1).p, z = isi[0].p, N = putar(awal);
      for (let k = 0; k < TUSUKAN_LEHER; k++) { const p = campur(a, z, (k + 1) / (TUSUKAN_LEHER + 1)), b = [p[0] - N[0] * satuan, p[1] - N[1] * satuan]; isi.push({ op: 'sc', w: r.w, p, sudut: awal, asal: [], pinggir: true, lubang: [b], b, a: p, lb: sisi / sisiKotak(T) * 1.15 }); }
    }
    const u0 = L ? pakai[0].u : 0, u1 = L ? pakai.at(-1).u + (pakai.at(-1).u < u0 ? 4 : 0) : 4, RUAS = 48, garis = (q, s) => Array.from({ length: RUAS + 1 }, (_, k) => kali(bentuk(u0 + (u1 - u0) * k / RUAS, q), s));
    hasil.push({ ...r, n: isi.reduce((s, x) => s + ({ ch: 0, dc2: 2, dc3: 3 }[x.op] ?? 1), 0), lewat: L, isi, dalam: garis(i ? R[i - 1].q : 0, i ? S[i] : 0), luar: garis(r.q, S[i + 1]) });
    if (MOTIF_KOTAK[m].ular !== undefined && i === MOTIF_KOTAK[m].inti.length - 1) hasil.push(garisUlar(MOTIF_KOTAK[m].ular, S[i + 1], satuan, awal, arah));
  });
  return hasil;
}
export const TUSUKAN_LEHER = 14;
function garisUlar(w, S, satuan, awal, arah) { // sl st di permukaan: 11 garis per sisi, dari pinggir ke garis serong dan balik
  const isi = [], lt = 2 * S / 23, langkah = lt * 1.05; let titik = [];
  for (let s = 0; s < 4; s++) {
    const N = awal + arah * Math.PI / 2 * (s + .5), n = [Math.cos(N), Math.sin(N)], d = [-n[1] * arah, n[0] * arah], P = (x, y) => [d[0] * x + n[0] * y, d[1] * x + n[1] * y];
    for (let g = 0; g < 11; g++) { const x = (g - 5) * 2 * lt, luar = [x, S - .4 * satuan], dalam = [x, Math.max(Math.abs(x) + .35 * lt, .8 * lt)]; titik.push(...(g % 2 ? [dalam, luar] : [luar, dalam]).map(([a, b]) => P(a, b))); }
  }
  for (let i = 1; i < titik.length; i++) {
    const [a, b] = [titik[i - 1], titik[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / langkah));
    for (let k = 0; k < n; k++) { const p = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], q = p((k + .5) / n); isi.push({ op: 'slst', w, p: q, sudut: Math.atan2(b[1] - a[1], b[0] - a[0]), asal: [], muka: true, lubang: [q], b: p(k / n), a: p((k + 1) / n), lb: satuan * .6 }); }
  }
  return { w, ular: true, n: isi.length, isi, teks: 'sl st krem di permukaan, 11 garis di tiap sisi', kalimat: 'Pindah ke atas kotak yang sudah jadi. Buat garis ular pakai sl st di permukaan: dari pinggir ke garis serong sudut, geser 1 tusukan, lalu balik ke pinggir. Ada 11 garis di tiap sisi.', catatan: 'Benangnya dipegang di belakang kotak, hakpennya menusuk dari depan. Jangan ditarik kencang supaya kotaknya tidak mengerut.' };
}

// ---------- Satu bagian ----------
export const CATATAN_KOTAK = 'Tiap putaran mulai dari sisi depan dan ditutup sl st. Tusukan pertama diganti rantai: ch 1 untuk sc, ch 2 untuk hdc, ch 3 untuk dc, ch 4 untuk tr.';
const WAKIL = { ch: .45, sc: 1, hdc: 1.45, dc: 2, tr: 2.7, dc2: 3.4, dc3: 5, slst: .5 }; // banyak benang dibanding 1 sc
export function hitungGranny(p, ukur, kidal = false) {
  const lt = 10 / ukur.tus, letak = p.letak, k = kisi(letak), putaran = [], tusukan = [], cincin = [], pakai = ulang(p.warna.length, 0), hex = p.warna.map(w => w.hex);
  const sB = lt * sisiKotak(kelompokSisi(p.besar, false)), sK = lt * sisiKotak(kelompokSisi(p.besar, true)), H = letak[0] === 'l' ? sB + sK : 2 * sB, nm = namaWarna(hex);
  p.kotak.forEach((m, i) => {
    const kecil = kecilDi(letak, i), T = kelompokSisi(p.besar, kecil), s = kecil ? sK : sB, x0 = k === 1 ? 0 : i % 2 ? s / 2 : -s / 2, y0 = i < k ? H - sB / 2 : s / 2, leher = leherDi(letak, i) ? (letak === 'kanan' ? 45 : 135) : null;
    const pindah = q => [q[0] + x0, q[1] + y0], judul = `Kotak ${i + 1} dari ${p.kotak.length}: ${MOTIF_KOTAK[m].nama} (${NAMA_LETAK[letak][i]})`, B = susunKotak(m, T, s, { leher, arah: kidal ? -1 : 1 }); let r = 0;
    B.forEach((b, j) => {
      const no = putaran.length + 1, isi = b.isi && Array.isArray(b.isi[0]) ? null : b.isi; if (!b.ular) r++;
      const dua = b.ops && b.ops.some(o => o[2] !== undefined && o[2] !== b.w), urut = dua && (() => { const o = []; for (const [, , w] of b.ops) o.at(-1)?.w === w ? o.at(-1).n++ : o.push({ w, n: 1 }); return o; })();
      const teks = dua ? `(${urut.map(u => `${u.n} dc ${nm.get(hex[u.w])}`).join(', ')}) x 4` : b.teks, kalimat = dua ? `Pakai 2 warna. Di sudut: 5 dc ${nm.get(hex[2])} di satu lubang. Lalu 1 dc di tiap tusukan: ${urut.slice(1).map(u => `${u.n} ${nm.get(hex[u.w])}`).join(', ')}. Ulangi 4 kali.` : b.ular ? b.kalimat : b.kalimat;
      const catatan = [j ? null : CATATAN_KOTAK, b.catatan,
        b.lewat && !b.tepi ? `Satu sudut dilewati untuk leher, jadi ini dirajut sebagai baris, tidak ditutup jadi lingkaran. Sambung benang baru di sela ${b.lewat > 1 || b.grup ? 'pertama ' : ''}setelah sudut itu, lewati 3 sudut lainnya, dan berhenti di sela terakhir sebelumnya.` : null,
        b.tepi && b.lewat ? `Rajut sekeliling kotak: ${sisiKotak(T)} sc di sisi panjang, ${sisiKotak(T) - 10} sc di sisi pendek, dan ${TUSUKAN_LEHER} sc di potongan serongnya.` : null].filter(Boolean).join(' ') || undefined;
      const h = hex[b.w]; putaran.push({ no, n: b.n, hex: h, jenis: 'granny', judul: j ? undefined : judul, kepala: judul, ke: b.ular ? 'Garis ular' : `Putaran ${r} dari ${B.length - (MOTIF_KOTAK[m].ular === undefined ? 0 : 1)}`, label: b.ular ? 'Ular' : `R${r}`, teks: b.ular ? `sl st di permukaan, 11 garis di tiap sisi` : teks, kalimat, catatan });
      if (b.luar) cincin.push({ no, hex: h, dalam: b.dalam.map(pindah), luar: b.luar.map(pindah) });
      isi.forEach((x, q) => { pakai[x.w] += WAKIL[x.op] * lt; tusukan.push({ no, k: q, n: isi.length, op: x.op, asal: x.asal, hex: hex[x.w], p: pindah(x.p), a: pindah(x.a), b: pindah(x.b), lubang: x.lubang.map(pindah), sudut: x.sudut, lb: x.lb, muka: x.muka,
        ke: x.op === 'ch' ? 'tidak menusuk apa pun' : x.muka ? 'menembus kotak dari depan' : x.cincin ? 'masuk ke magic ring' : x.pinggir ? 'masuk ke pinggir baris' : x.sela ? 'masuk ke sela' : `masuk ke tusukan ${x.asal.map(a => a + 1).join(' dan ')} putaran sebelumnya` }); });
    });
  });
  const w = k === 1 ? sB : 2 * sB;
  return { lt, tb: lt, r: [w / 2], y: [0], putaran, rantai: 0, tutup: false, isi: 0, catatan: [], total: putaran.reduce((s, q) => s + q.n, 0), jadi: { w, h: H }, warna: hex, benang: pakai, tusukan, cincin,
    peta: { letak, sB, sK, H }, penutup: `Semua kotak ${p.nama.toLowerCase()} sudah jadi. Sisakan benang yang panjang untuk menjahit.`, arti: ARTI };
}
const ARTI = 'dc = tusukan panjang, hdc = setengah panjang, tr = tusukan lebih panjang dari dc, ch = rantai, sl st = tusuk selip.';

// ---------- Menjahit, pinggiran, kancing ----------
export function hitungRakit(p, ukur, kidal = false) {
  const lt = 10 / ukur.tus, T = kelompokSisi(p.besar, false), B = sisiKotak(T), K = sisiKotak(kelompokSisi(p.besar, true)), bahu = B - 10, leher = 2 * (B - bahu), depan = 4 + B + bahu, sela = depan - 16, sB = B * lt, sK = K * lt, hex = p.warna[0].hex, cm = v => Math.round(v);
  const jarak = Array.from({ length: 4 }, (_, i) => Math.floor((i + 1) * sela / 4) - Math.floor(i * sela / 4)), polos = jarak.every(v => v === jarak[0]);
  const lubang = polos ? `3 sc, (ch 2, lewati 2, ${jarak[0]} sc) x 4, ch 2, lewati 2, 3 sc` : `3 sc, ${jarak.map(v => `ch 2, lewati 2, ${v} sc`).join(', ')}, ch 2, lewati 2, 3 sc`;
  const L = [
    ['Jahit kotak', 'jahit kotak tiap bagian', 'Susun kotak tiap bagian sesuai gambar, lalu jahit. Jahit lewat helai belakang tiap tusukan, pakai benang warna dasar.', `Di lengan, kotak bawah punya ${K} tusukan per sisi dan kotak atas ${B}. Jadi 6 kali, ambil 2 tusukan kotak atas sekaligus, sebar rata.`],
    ['Bahu', `${bahu} tusukan tiap bahu`, `Jahit bahu depan ke belakang: ${bahu} tusukan dari pinggir luar, sekitar ${cm(bahu * lt)} cm. Sisanya di tengah jadi leher.`],
    ['Pasang lengan', 'lengan ke badan', `Jahit lengan ke badan. Sambungan antara 2 kotak atas lengan harus pas di garis bahu. Lengannya menempel setinggi kotak atas, ${cm(sB)} cm di depan dan ${cm(sB)} cm di belakang.`],
    ['Sisi badan dan bawah lengan', 'sisi kanan dan kiri', 'Lipat lengan, lalu jahit bawah lengan. Teruskan ke bawah, jahit sisi badan di kotak bawah. Kerjakan kanan dan kiri.'],
    ['Pinggiran bawah', `${4 * B} sc, 4 baris`, `${4 * B} sc di sepanjang bawah badan, ${B} di tiap kotak. Buat 4 baris bolak-balik, sekitar 2,5 cm.`],
    ['Pinggiran depan', `${depan} sc, 4 baris, kanan dan kiri`, `Di tiap sisi depan: ${depan} sc. Hitungannya 4 di pinggiran bawah, ${B} di kotak bawah, ${bahu} di kotak atas. Buat 4 baris, sekitar 3 cm.`, `Di sisi kanan, baris ke-3 dibuat 5 lubang kancing: ${lubang}.`],
    ['Pinggiran leher', `${8 + 2 * TUSUKAN_LEHER + leher} sc, 3 baris`, `${8 + 2 * TUSUKAN_LEHER + leher} sc di sekeliling leher: 4 di pinggiran depan, ${TUSUKAN_LEHER} di potongan serong, ${leher} di belakang, ${TUSUKAN_LEHER} di serong satunya, lalu 4 lagi. Buat 3 baris.`, `Di baris ke-2, buat 4 dec, satu di tiap sudutnya. Sisanya ${4 + 2 * TUSUKAN_LEHER + leher} sc.`],
    ['Manset', `${2 * K} sc, 4 putaran, kanan dan kiri`, `${2 * K} sc di sekeliling ujung lengan. Buat 4 putaran, di kedua lengan.`, `Di putaran ke-2, buat 6 dec yang disebar rata. Sisanya ${2 * K - 6} sc.`],
    ['Kancing', '5 kancing, 22 sampai 25 mm', 'Buat 5 kancing: 6 sc di magic ring, lalu 12 sc, lalu tusuk biasa tanpa ditambah sampai sebesar kancingnya. Masukkan kancingnya, tarik benangnya sampai rapat.', 'Jahit 5 kancing itu di sisi kiri, pas dengan lubangnya. Sisi kiri ada di bawah sisi kanan.'],
  ];
  const putaran = L.map(([ke, teks, kalimat, catatan], i) => ({ no: i + 1, n: 0, hex, jenis: 'granny', langkah: true, ke, kepala: `Langkah ${i + 1} dari ${L.length}`, label: `${i + 1}`, teks, kalimat, catatan }));
  const tusukan = [], tb = .63, tambah = (no, letak, b, a) => tusukan.push({ no, k: tusukan.length, n: 1, op: 'sc', asal: [], hex, letak, b, a, p: a, lubang: [b], sudut: 0, lb: lt * 1.15, ke: '' });
  const garis = (no, letak, n, A, Z, N, baris, t = tb) => { for (let r = 0; r < baris; r++) for (let i = 0; i < n; i++) { const f = (i + .5) / n, x = A[0] + (Z[0] - A[0]) * f, y = A[1] + (Z[1] - A[1]) * f; tambah(no, letak, [x + N[0] * r * t, y + N[1] * r * t], [x + N[0] * (r + 1) * t, y + N[1] * (r + 1) * t]); } };
  garis(5, 'belakang', 2 * B, [-sB, 0], [sB, 0], [0, -1], 4); garis(5, 'kanan', B, [-sB / 2, 0], [sB / 2, 0], [0, -1], 4); garis(5, 'kiri', B, [-sB / 2, 0], [sB / 2, 0], [0, -1], 4);
  const y0 = -4 * tb, y1 = 2 * sB - 10 * lt, s = Math.SQRT1_2;
  garis(6, 'kanan', depan, [sB / 2, y0], [sB / 2, y1], [1, 0], 4, .75); garis(6, 'kiri', depan, [-sB / 2, y1], [-sB / 2, y0], [-1, 0], 4, .75);
  garis(7, 'kanan', TUSUKAN_LEHER, [sB / 2, y1], [sB / 2 - 10 * lt, 2 * sB], [s, s], 3); garis(7, 'kiri', TUSUKAN_LEHER, [-sB / 2 + 10 * lt, 2 * sB], [-sB / 2, y1], [-s, s], 3); garis(7, 'belakang', leher, [-10 * lt, 2 * sB], [10 * lt, 2 * sB], [0, 1], 3);
  garis(7, 'kanan', 4, [sB / 2, y1], [sB / 2 + 3, y1], [0, 1], 3); garis(7, 'kiri', 4, [-sB / 2 - 3, y1], [-sB / 2, y1], [0, 1], 3);
  for (const l of ['lkanan', 'lkiri']) garis(8, l, 2 * K - 6, [-sK, 0], [sK, 0], [0, -1], 4);
  let y = 3.5; const kancing = [0, ...jarak].map((v, i) => { y += i ? v + 2 : 0; return [sB / 2 + 1.5, y0 + (y + .5) * (y1 - y0) / depan]; });
  return { lt, tb, r: [sB], y: [0], putaran, rantai: 0, tutup: false, isi: 0, catatan: [], total: tusukan.length, jadi: { w: 2 * sB + 3, h: 2 * sB + 2.5 }, lengan: sB + sK + 2.5, dada: 4 * sB + 3, sisi: [sB, sK], warna: [hex], benang: [tusukan.length * lt], tusukan, cincin: [], kancing, peta: { letak: 'kanan', sB, sK, H: 2 * sB }, penutup: 'Kardigannya jadi. Rapikan semua ujung benang di sisi dalam.', arti: ARTI };
}

// ---------- Kardigan jadi ----------
// Dari titik di bagian yang datar ke titik di kardigan: x ke kanan, y ke atas, z ke depan. Dilihat dari depan, sisi kanan pemakai ada di kiri.
export function letakJadi({ sB, sK }, letak, [x, y]) {
  const W = sB + 1.5, akar = v => Math.sqrt(Math.max(0, 1 - v * v)), halus = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, tebalLengan = w => w * .24;
  if (letak[0] === 'l') {
    const d = sB + sK - y, depan = (letak === 'lkanan') === (x > 0), w = sB - (sB - sK) * halus((d / sB - .45) / .55), a = Math.min(1, Math.abs(x) / (d < sB ? sB : sK)) * w, off = w / 2 - a;
    const A = .72, d1 = .62 * sB, th = A * Math.min(1, Math.max(0, d) / d1), R = d1 / A, lebih = Math.max(0, d - d1), cx = R * Math.sin(th) + lebih * Math.cos(th) + Math.min(0, d), cy = -R * (1 - Math.cos(th)) - lebih * Math.sin(th);
    const X = W + cx + off * Math.sin(th), Y = 1.5 * sB + cy + off * Math.cos(th), z = tebalLengan(w) * akar(2 * off / w);
    return [letak === 'lkanan' ? -X : X, Y, depan ? z : -z];
  }
  const X = letak === 'belakang' ? -x * W / sB : (letak === 'kanan' ? -1 : 1) * (1.5 + sB / 2) + x, u = Math.min(1, Math.abs(X) / W), atas = Math.max(0, (y - 1.5 * sB) / (.5 * sB));
  const badan = .3 * W * Math.sqrt(akar(u)) * akar(Math.min(1, atas)), pundak = y > sB ? tebalLengan(sB) * akar(Math.min(1, Math.abs(y - 1.5 * sB) / (.5 * sB))) * halus((u - .5) / .5) : 0, z = Math.max(badan, pundak);
  return [X, y, letak === 'belakang' ? -z : z + (letak === 'kanan' && x > sB / 2 ? .5 : 0)];
}

// ---------- Pola tertulis dan data ----------
export function teksGranny(p, h) {
  const nm = namaWarna(h.warna), out = [p.nama]; let kepala = '';
  for (const q of h.putaran) { if (!q.langkah && q.kepala !== kepala) { kepala = q.kepala; out.push('', kepala); } out.push(q.langkah ? `${q.no}. ${q.ke}: ${q.kalimat}` : `${q.label}, benang ${nm.get(q.hex)}: ${q.teks} [${q.n}]`); if (q.catatan) out.push(`  ${q.catatan}`); }
  return [...out, '', h.penutup, ...(p.tipe === 'granny' ? [h.arti] : [])].join('\n');
}
export function rapikanKardigan(p, tipe) {
  const besar = [0, 1, 2].includes(p.besar) ? p.besar : 0; if (tipe === 'rakit') return { besar };
  const letak = LETAK.includes(p.letak) ? p.letak : 'belakang';
  return { besar, letak, kotak: ISI_AWAL[letak].map((d, i) => typeof p.kotak?.[i] === 'string' && Object.hasOwn(MOTIF_KOTAK, p.kotak[i]) && bolehDi(p.kotak[i], letak, i, besar) ? p.kotak[i] : d) };
}
// Perkiraan meter benang per warna. Dicocokkan ke kebutuhan ukuran S di pola asalnya, sudah termasuk cadangan 15%.
export const meterBenang = daftar => daftar.reduce((o, h) => { h.warna.forEach((hex, i) => { o.set(hex, (o.get(hex) ?? 0) + h.benang[i] * .0715); }); return o; }, new Map());

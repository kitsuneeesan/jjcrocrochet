// Lembaran bolak-balik: bagian yang tidak dirajut, urutan kerja, dan motif yang ditempel.
// Baris r = 0 di bawah, kolom x = 0 di kiri. c.kosong: '1' = tidak dirajut, urutannya sama dengan c.sel (baris atas dulu).
import { barisMozaik } from './mozaik.js';

export const UJUNG = 6; // jumlah ujung kupluk
export const bisaKosong = c => c.mode === 'datar' && c.dasar !== 'mozaik';
export const adaKosong = c => bisaKosong(c) && !!c.kosong;

// ---------- Kupluk ----------
export function buatKupluk(W, H) { // tiap ujung menyempit seperti juring bola: tingginya seperempat keliling
  const t = Math.max(2, Math.min(Math.round(W / 4 * 1.09), Math.round(H * .7))), dasar = H - t, batas = Array.from({ length: UJUNG + 1 }, (_, i) => Math.round(i * W / UJUNG)); let s = '';
  for (let r = H - 1; r >= 0; r--) for (let x = 0; x < W; x++) {
    const i = batas.findLastIndex(b => b <= x), a = batas[i], b = batas[i + 1], L = b - a, masuk = r < dasar ? 0 : Math.min(Math.floor((L - 2) / 2), Math.round(L * (1 - Math.cos((r - dasar + .5) / t * Math.PI / 2)) / 2));
    s += x < a + masuk || x >= b - masuk ? '1' : '0';
  }
  return s;
}
export function kosongkan(c, x, r, v) { // v: true = tidak dirajut. Kotak terakhir tidak boleh dikosongkan.
  if (x < 0 || r < 0 || x >= c.w || r >= c.h) return false;
  const s = c.kosong ?? '0'.repeat(c.w * c.h), i = (c.h - 1 - r) * c.w + x, n = v ? '1' : '0'; if (s[i] === n) return false;
  const baru = s.slice(0, i) + n + s.slice(i + 1); if (!baru.includes('0')) return false;
  c.tangan = true; if (baru.includes('1')) { c.kosong = baru; c.bentuk ??= 'bebas'; } else { delete c.kosong; delete c.bentuk; delete c.tangan; }
  return true;
}
// Setelah ukuran berubah. lama: { w, h } sebelumnya. geser: [dx, dy] kalau gambarnya digeser, bukan diskalakan.
export function sesuaikan(c, lama, geser) {
  const { w: W, h: H } = c;
  if (c.kosong) {
    const s = c.kosong, ambil = (y, x) => x >= 0 && y >= 0 && x < lama.w && y < lama.h && s[y * lama.w + x] === '1'; let k = '';
    if (c.bentuk === 'kupluk' && !c.tangan) k = buatKupluk(W, H);
    else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) k += (geser ? ambil(y - geser[1], x - geser[0]) : ambil(Math.floor((y + .5) * lama.h / H), Math.floor((x + .5) * lama.w / W))) ? '1' : '0';
    if (k.includes('1') && k.includes('0')) c.kosong = k; else { delete c.kosong; delete c.bentuk; delete c.tangan; }
  }
  for (const t of c.tempel ?? []) {
    if (geser) { t.x += geser[0]; t.y += H - lama.h - geser[1]; }
    else { t.x = Math.round((t.x + t.w / 2) * W / lama.w - t.w / 2); t.y = Math.round((t.y + t.h / 2) * H / lama.h - t.h / 2); }
    batasi(c, t);
  }
}

// ---------- Motif yang ditempel ----------
// Tempelan: { id, nama, w, h, sel, x, y, ulang, jarak }. Kotak '0' tembus. (x, y) = kotak kiri bawahnya.
export function batasi(c, t) { t.x = Math.min(c.w - 1, Math.max(1 - t.w, t.x)); t.y = Math.min(c.h - 1, Math.max(1 - t.h, t.y)); }
const kosongDi = (c, r, x) => adaKosong(c) && c.kosong[(c.h - 1 - r) * c.w + x] === '1';
export function letakTempel(c, t) { // kolom kiri tiap salinan
  if (!t.ulang) return [t.x];
  const n = Math.max(1, Math.floor(c.w / (t.w + t.jarak)));
  return Array.from({ length: n }, (_, k) => Math.round((k + .5) * c.w / n - t.w / 2)).filter(x0 => {
    for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const r = t.y + t.h - 1 - j, x = x0 + i; if (t.sel[j * t.w + i] !== '0' && r >= 0 && r < c.h && (x < 0 || x >= c.w || kosongDi(c, r, x))) return false; }
    return true;
  });
}
export function selJadi(c) { // gambar setelah semua tempelan dipasang
  if (!c.tempel?.length || !bisaKosong(c)) return c.sel;
  const s = [...c.sel];
  for (const t of c.tempel) for (const x0 of letakTempel(c, t)) for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
    const v = t.sel[j * t.w + i], x = x0 + i, y = c.h - t.y - t.h + j; if (v !== '0' && x >= 0 && x < c.w && y >= 0 && y < c.h) s[y * c.w + x] = v;
  }
  return s.join('');
}
export function satukan(c) { if (c.tempel?.length) { c.sel = selJadi(c); delete c.dasar; } delete c.tempel; }
// Warna motif dicari di daftar warna gambar, ditambah kalau belum ada. Warna 0 = tembus, jadi tidak ikut.
export function samakanWarna(c, m) {
  const peta = m.pal.map((hex, i) => { if (!i || !m.sel.includes(i.toString(36))) return 0; let k = c.pal.indexOf(hex, 1); if (k < 0) { if (c.pal.length < 36) c.pal.push(hex); k = c.pal.length - 1; } return k; });
  return [...m.sel].map(v => (peta[parseInt(v, 36)] ?? 0).toString(36)).join('');
}

// ---------- Urutan kerja ----------
// Satu langkah = satu jalur di satu baris. Baris yang terbelah punya beberapa jalur, tiap jalur dirajut terus ke atas sampai habis.
// Lubang yang tertutup di atasnya dijembatani rantai (ch) di baris kosong paling atas, jadi baris berikutnya bisa menusuk rantai itu.
function cariJalur(c) {
  const { w: W, h: H } = c, isi = (r, x) => !kosongDi(c, r, x);
  const ruas = Array.from({ length: H }, (_, r) => { const o = []; for (let x = 0; x < W; x++) if (isi(r, x)) { if (o.at(-1)?.b === x) o.at(-1).b++; else o.push({ a: x, b: x + 1 }); } return o; });
  const jalur = ruas.map((R, r) => { const o = []; for (const u of R) { const l = o.at(-1); if (l && ruas[r + 1]?.some(q => q.a < l.b && q.b > u.a)) { l.ruas.push(u); l.b = u.b; } else o.push({ r, a: u.a, b: u.b, ruas: [u], anak: [], induk: [] }); } return o; });
  for (const S of jalur.flat()) for (const u of S.ruas) { u.induk = jalur[S.r - 1]?.find(p => u.a < p.b && u.b > p.a); if (u.induk && !S.induk.includes(u.induk)) { S.induk.push(u.induk); u.induk.anak.push(S); } }
  return jalur;
}
export function langkahLembar(c, kidal = false) {
  const sel = selJadi(c), warna = (r, x) => parseInt(sel[(c.h - 1 - r) * c.w + x], 36), arah = r => (r % 2 === 0) !== kidal; // true: kanan ke kiri
  if (c.dasar === 'mozaik') return Array.from({ length: c.h }, (_, r) => {
    const kanan = arah(r), v = (r >> 1) % 2;
    return { no: r + 1, r, a: 0, b: c.w, kanan, bagian: 1, catatan: [], kotak: barisMozaik(c.ubin.mozaik, c.w, c.h, r, kanan).map((op, i) => { const x = kanan ? c.w - 1 - i : i; return { x, v, op: op === 'lewat' ? 'ch' : op, asal: op === 'lewat' ? [] : [x], br: op === 'turun' ? r - 3 : r - 1 }; }) };
  });
  const jalur = cariJalur(c), urut = jalur.flatMap((J, r) => arah(r) ? [...J].reverse() : J), hasil = []; let kini = null, tunjuk = 0, bagian = 0;
  for (;;) {
    let S = null, lanjut = false;
    if (kini) { // benang masih di ujung jalur ini: teruskan ke jalur di atasnya yang paling dekat
      const anak = [...kini.anak].sort((p, q) => arah(p.r) ? q.a - p.a : p.a - q.a)[0], depan = anak && (arah(anak.r) ? anak.ruas.at(-1) : anak.ruas[0]);
      if (anak && depan.induk === kini && anak.induk.every(p => p.sudah)) { S = anak; lanjut = true; }
    }
    if (!S) { while (urut[tunjuk]?.sudah) tunjuk++; S = urut[tunjuk]; if (!S) break; bagian++; if (hasil.length) hasil.at(-1).putus = true; }
    S.sudah = true; hasil.push({ no: hasil.length + 1, bagian, ...rajutJalur(S, jalur[S.r], arah(S.r), lanjut, warna, hasil.length > 0) }); kini = S;
  }
  return hasil;
}
function rajutJalur(S, sebaris, kanan, lanjut, warna, susulan) {
  const { r } = S, sisi = kanan ? 'kanan' : 'kiri', ujung = kanan ? 'kiri' : 'kanan', kotak = [], catatan = [], muka = u => kanan ? u.b - 1 : u.a, akhir = u => kanan ? u.a : u.b - 1;
  const semua = sebaris.flatMap(J => J.ruas.map(u => ({ u, J }))), kerja = kanan ? [...S.ruas].reverse() : S.ruas, d = kanan ? -1 : 1;
  kerja.forEach((u, i) => {
    const p = u.induk, xs = Array.from({ length: u.b - u.a }, (_, k) => muka(u) + d * k), n = xs.length, ada = x => p && x >= p.a && x < p.b;
    if (i) { const g = Math.abs(muka(u) - akhir(kerja[i - 1])) - 1; for (let k = 1; k <= g; k++) kotak.push({ x: akhir(kerja[i - 1]) + d * k, op: 'ch', asal: [] }); }
    const T = xs.map(x => ({ x, op: 'sc', asal: [x] })), saudara = semua.filter(q => q.u.induk === p && q.u !== u).map(q => d * (muka(q.u) - muka(u)));
    const kd = xs.findIndex(ada), kb = kd < 0 ? -1 : [...xs].reverse().findIndex(ada), awal = !i;
    if (kd < 0) { // tidak ada apa-apa di bawahnya
      if (awal) { if (susulan) catatan.push(`Buat rantai baru: ${n + 1} rantai, mulai dari rantai ke-2 dari hakpen.`); } else catatan.push(`Siapkan ${n} rantai pakai potongan benang lain, lalu teruskan tusukannya ke rantai itu.`);
      kotak.push(...T); return;
    }
    const pertama = !saudara.some(v => v < 0), terakhir = !saudara.some(v => v > 0), masuk = kd ? 0 : Math.abs(muka(u) - muka(p)), keluar = kb ? 0 : Math.abs(akhir(u) - akhir(p));
    if (awal && !lanjut) catatan.push(kd ? `Sambung benang baru di ujung ${sisi} baris ${r}.` : masuk ? `Sambung benang baru di tusukan ke-${masuk + 1} dari ${sisi} di baris ${r}.` : `Sambung benang baru di ujung ${sisi} bagian ini, di baris ${r}.`);
    const decDepan = !kd && masuk === 1 && pertama && (lanjut || !awal), decAkhir = !kb && keluar === 1 && terakhir;
    if (kd > 1) catatan.push(awal ? `Tambah ${kd} rantai di awal: buat ${kd + 1} rantai, lalu mulai dari rantai ke-2 dari hakpen.` : `Siapkan ${kd} rantai pakai potongan benang lain, lalu tusuk rantai itu dulu.`);
    if (n === 2 && ((kd === 1 && decAkhir) || (kb === 1 && decDepan))) { T[0].asal = [decDepan ? muka(p) : xs[1]]; T[1].asal = [decDepan ? xs[0] : akhir(p)]; } // sekadar bergeser satu kotak
    else {
      if (kd === 1) for (const t of T.slice(0, 2)) { t.op = 'inc'; t.asal = [xs[1]]; }
      if (kb === 1) for (const t of T.slice(-2)) { t.op = 'inc'; t.asal = [xs[n - 2]]; }
      if (decDepan) { T[0].op = 'dec'; T[0].asal = [muka(p), ...T[0].asal]; }
      if (decAkhir) { T[n - 1].op = 'dec'; T[n - 1].asal = [...T[n - 1].asal, akhir(p)]; }
    }
    if (masuk > 1 && pertama && (lanjut || !awal)) catatan.push(awal ? `Lewati ${masuk} tusukan pertama pakai sl st, lalu ch 1.` : `Lewati ${masuk} tusukan sebelum lanjut.`);
    if (kb > 1) catatan.push(`Siapkan ${kb} rantai pakai potongan benang lain di ujung ${ujung}. ${kb} tusukan terakhir masuk ke rantai itu.`);
    if (i === kerja.length - 1) { if (!terakhir) catatan.push('Berhenti di sini, sisa barisnya dirajut belakangan.'); else if (keluar > 1) catatan.push(`Sisakan ${keluar} tusukan di ujung ${ujung}.`); }
    kotak.push(...T);
  });
  for (const t of kotak) { t.v = warna(r, t.x); t.br = r - 1; }
  const g = kotak.filter(t => t.op === 'ch').length; if (g) catatan.push('Rantai (ch) di baris ini jadi tepi atas lubang. Di baris berikutnya, tusuk tiap rantai itu.');
  if (kotak.some(t => t.op === 'dec')) catatan.push(kotak.some(t => t.asal.length > 2) ? 'dec di sini: gabungkan 3 tusukan jadi 1.' : 'dec: gabungkan 2 tusukan jadi 1, supaya pinggirnya menyempit.');
  if (kotak.some(t => t.op === 'inc')) catatan.push('inc: 2 tusukan di satu lubang, supaya pinggirnya melebar.');
  return { r, a: S.a, b: S.b, kanan, kotak, catatan };
}
export const jumlahLangkah = c => adaKosong(c) ? cariJalur(c).reduce((s, J) => s + J.length, 0) : c.h;
export function terlepas(c) { // ada potongan yang tidak menyambung ke potongan lain?
  if (!adaKosong(c)) return false;
  const S = cariJalur(c).flat(), lihat = new Set([S[0]]), antre = [S[0]]; while (antre.length) { const s = antre.pop(); for (const t of [...s.anak, ...s.induk]) if (!lihat.has(t)) { lihat.add(t); antre.push(t); } }
  return lihat.size < S.length;
}

// ---------- Untuk preview 3D ----------
export function hitungLembar(c, ukur, kidal) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar, langkah = langkahLembar(c, kidal), tusukan = [], sel = selJadi(c);
  for (const s of langkah) s.kotak.forEach((t, k) => tusukan.push({ no: s.no, k, n: s.kotak.length, op: t.op, asal: t.asal, x: t.x, r: s.r, br: t.br, hex: c.pal[t.v], alas: c.pal[parseInt(sel[(c.h - 1 - s.r) * c.w + t.x], 36)] }));
  return { p: { id: c.id, n: 1, dari: 'bawah' }, mozaik: c.dasar === 'mozaik', langkah, tusukan, h: { datar: { w: c.w, h: c.h }, lt, tb, jadi: { w: c.w * lt, h: c.h * tb }, putaran: langkah.map(s => ({ no: s.no, n: s.kotak.length, hex: c.pal[s.kotak[0].v] })) } };
}
// Kupluk setelah dijahit: tiap baris jadi lingkaran sepanjang tusukannya, sela dan sisinya rapat.
export function hitungKupluk(c, ukur) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar, sel = selJadi(c), r = [], y = [], putaran = [], tusukan = [];
  const baris = []; for (let b = 0; b < c.h; b++) { const isi = []; for (let x = 0; x < c.w; x++) if (!kosongDi(c, b, x)) isi.push(x); if (!isi.length) break; baris.push(isi); }
  // Keenam ujung menyempit bersamaan, jadi jumlahnya turun 12 sekali loncat. Diratakan 9 baris supaya kubahnya mulus.
  const rata = b => { const j = Math.min(4, b, baris.length - 1 - b); let s = 0; for (let k = -j; k <= j; k++) s += baris[b + k].length; return s / (2 * j + 1); };
  for (const [b, isi] of baris.entries()) {
    const R = rata(b) * lt / 2 / Math.PI, no = b + 1; if (!b) { r.push(R); y.push(0); }
    y.push(y[b] + Math.sqrt(Math.max(.04 * tb * tb, tb * tb - (R - r[b]) ** 2))); r.push(R);
    putaran.push({ no, n: isi.length, hex: c.pal[parseInt(sel[(c.h - 1 - b) * c.w + isi[0]], 36)] });
    isi.forEach((x, k) => tusukan.push({ no, k, n: isi.length, op: 'sc', asal: [], hex: c.pal[parseInt(sel[(c.h - 1 - b) * c.w + x], 36)] }));
  }
  return { p: { id: c.id, n: 1, dari: 'bawah' }, tusukan, h: { r, y, lt, tb, putaran, tutup: true, jadi: { w: 2 * Math.max(...r), h: y.at(-1) } } };
}

// ---------- Data tersimpan ----------
export function rapikanLembar(c, g) { // c: mentah, g: gambar yang sudah dirapikan
  const n = g.w * g.h;
  if (typeof c.kosong === 'string' && c.kosong.length === n && /^[01]+$/.test(c.kosong) && c.kosong.includes('1') && c.kosong.includes('0')) { g.kosong = c.kosong; g.bentuk = c.bentuk === 'kupluk' ? 'kupluk' : 'bebas'; if (c.tangan) g.tangan = true; }
  const bulat = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const T = (Array.isArray(c.tempel) ? c.tempel : []).slice(0, 40).map(t => { const m = rapikanMotif(t, g.pal.length), o = { id: m.id, nama: m.nama, w: m.w, h: m.h, sel: m.sel, x: bulat(t?.x, -99, 999, 0), y: bulat(t?.y, -99, 999, 0), ulang: !!t?.ulang, jarak: bulat(t?.jarak, 0, 60, 4) }; batasi(g, o); return o; });
  if (T.length) g.tempel = T;
}
export function rapikanMotif(m, warna = 36) {
  const bulat = v => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(24, Math.max(2, v)) : 8; }, w = bulat(m?.w), h = bulat(m?.h), s = typeof m?.sel === 'string' ? m.sel : '';
  const id = typeof m?.id === 'string' && m.id ? m.id.slice(0, 40) : Math.random().toString(36).slice(2, 9);
  return { id, nama: typeof m?.nama === 'string' && m.nama.trim() ? m.nama.slice(0, 30) : 'Motif', w, h, sel: Array.from({ length: w * h }, (_, i) => /^[0-9a-z]$/.test(s[i] ?? '') && parseInt(s[i], 36) < warna ? s[i] : '0').join('') };
}

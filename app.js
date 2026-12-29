import * as K from './pola.js';
import { CONTOH, buatContoh, gambarMotif } from './contoh.js';
import { GERAK, buatGerak, potongan, lama, gambarPada } from './gerak.js';
import * as M from './mozaik.js';
import { FONT, siapkanFont, teksKeKotak } from './huruf.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ang = (v, d = 1) => v.toLocaleString('id-ID', { maximumFractionDigits: d });
const KUNCI = 'jjcrocrochet.v1';
const tenang = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Keadaan ----------
let S = muat(), P = null, item = null, hasil = null; // P: proyek aktif, item: bagian aktif, hasil: hitungan bagian aktif
let layar = 'awal', semua = true, sorot = null, tiga = null;
let alat = 'kuas', tinta = 1, zum = 1;
let tulisan = { teks: 'HALO', font: 'kotak', tinggi: 7 }, urutHuruf = 0;
let mundur = [], maju = [], catatTerakhir = '', catatWaktu = 0;

function muat() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI));
    const proyek = d.proyek.flatMap(p => { try { return [K.rapikanProyek(p)]; } catch { return []; } });
    return { proyek, aktif: d.aktif, kidal: !!d.kidal, lengkap: !!d.lengkap };
  } catch { return { proyek: [], aktif: null, kidal: false, lengkap: false }; } // belum ada data, atau rusak
}
let jam = 0, gagalSimpan = false;
function simpanKini() {
  clearTimeout(jam); jam = 0;
  try { localStorage.setItem(KUNCI, JSON.stringify(S)); gagalSimpan = false; }
  catch { if (!gagalSimpan) pesan('Browser menolak menyimpan. Buat kode cadangan di Menu supaya pola tidak hilang.', 9000); gagalSimpan = true; }
}
const simpan = () => { clearTimeout(jam); jam = setTimeout(simpanKini, 300); };
addEventListener('pagehide', () => { if (jam) simpanKini(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && jam) simpanKini(); });

function catat(kunci = '') { // simpan keadaan sebelum diubah; ketikan beruntun di kolom sama digabung
  const kini = Date.now();
  if (!kunci || kunci !== catatTerakhir || kini - catatWaktu > 1200) { mundur.push(JSON.stringify(P)); if (mundur.length > 80) mundur.shift(); maju = []; }
  catatTerakhir = kunci; catatWaktu = kini; tampilAtas();
}
function lompat(dari, ke) {
  if (!dari.length) return;
  ke.push(JSON.stringify(P)); const p = JSON.parse(dari.pop()); p.prog = P.prog; // centang tidak ikut mundur
  S.proyek[S.proyek.findIndex(x => x.id === P.id)] = p; catatTerakhir = ''; P = p; pilihItem(P.item.find(i => i.id === item.id) || P.item[0]);
}
let jamPesan = 0;
function pesan(t, lama = 3200) { $('pesan').textContent = t; clearTimeout(jamPesan); jamPesan = setTimeout(() => { $('pesan').textContent = ''; }, lama); }

// ---------- Layar: awal, atur, rajut ----------
const daftarRajut = () => { const m = K.chartMotif(P); return P.item.filter(i => !m.has(i.id)); };
const itemUtama = () => daftarRajut()[0] ?? P.item[0];
function buka(p, ke) { P = p; S.aktif = p.id; mundur = []; maju = []; semua = true; hentiMain(); item = null; pindah(ke); }
function pindah(ke) {
  hentiMain(); sorot = null; layar = ke;
  if (ke === 'awal') { tampilAtas(); tampilAwal(); }
  else {
    if (!item || !P.item.includes(item)) item = itemUtama();
    if (!S.lengkap) { if (ke === 'atur') item = itemUtama(); else if (!daftarRajut().includes(item) || beres(item)) item = daftarRajut().find(i => !beres(i)) ?? itemUtama(); }
    semuaTampilan();
  }
  scrollTo(0, 0); simpan();
}
function pilihItem(i) { hentiMain(); item = i; sorot = null; tinta = 1; zum = 1; if (i.tulis) tulisan = { ...i.tulis }; semuaTampilan(); }
function semuaTampilan() { tampilAtas(); hitung(); tampilPanel(); tampilPanggung(); simpan(); }

const chartUntuk = p => p.motif && P.item.find(x => x.id === p.motif.id && x.jenis === 'gambar');
const cache = new WeakMap();
function hitungBagian(p) {
  const c = chartUntuk(p), kunci = JSON.stringify([p, c, P.tus, P.bar, S.kidal]), a = cache.get(p);
  if (a?.kunci === kunci) return a;
  const h = K.hitungBentuk(p, P, c, S.kidal), b = { p, h, tusukan: K.urutkanTusukan(h), kunci }; cache.set(p, b); return b;
}
function hitung() { hasil = item.jenis === 'bentuk' ? hitungBagian(item) : null; }
function berubah({ panel = false } = {}) { hitung(); if (panel) tampilPanel(); else tampilInfo(); tampilPanggung(); simpan(); }

function tampilAtas() {
  const kerja = layar !== 'awal'; $('awal').hidden = kerja; $('kerja').hidden = !kerja;
  document.body.className = `${S.lengkap ? 'lengkap' : 'mudah'} ${layar}`;
  for (const b of $('tangga').children) { b.toggleAttribute('aria-current', b.dataset.l === layar); b.disabled = b.dataset.l !== 'awal' && !P; }
  $('urung').hidden = $('ulangi').hidden = layar !== 'atur'; $('ulangi').hidden ||= !S.lengkap; $('urung').disabled = !mundur.length; $('ulangi').disabled = !maju.length;
  $('lengkap').setAttribute('aria-pressed', S.lengkap);
  if (!kerja) return;
  const d = S.lengkap ? P.item : layar === 'rajut' ? daftarRajut() : []; $('bagian').hidden = !S.lengkap && d.length < 2;
  $('bagian').innerHTML = d.map(i => `<button data-item="${esc(i.id)}" class="${beres(i) ? 'beres' : ''}" aria-pressed="${i === item}">${esc(i.nama)}${i.n > 1 ? ' ×2' : ''}</button>`).join('') + (S.lengkap ? '<button data-tambah="bentuk">+ Bentuk</button><button data-tambah="gambar">+ Gambar</button>' : '');
}
const ukurAtas = new ResizeObserver(() => document.documentElement.style.setProperty('--tinggi-atas', `${$('atas').offsetHeight + $('bagian').offsetHeight}px`)); for (const id of ['atas', 'bagian']) ukurAtas.observe($(id));

function kemajuan(p) { const L = P; P = p; const d = daftarRajut(), n = d.reduce((s, i) => s + progres(i), 0), t = d.reduce((s, i) => s + total(i), 0); P = L; return Math.floor(n / t * 100); }
const LATAR = ['#ff9ecb', '#ffffff', '#8fd8ff', '#ffe45c', '#c9b6ff', '#9cf0b8', '#ffb27a'];
function tampilAwal() {
  const p = S.proyek.find(x => x.id === S.aktif) ?? S.proyek.at(-1), lain = S.proyek.filter(x => x !== p).reverse();
  const status = x => { const k = kemajuan(x); return k >= 100 ? 'Selesai' : k ? `Sudah ${k}%` : 'Belum mulai dirajut'; };
  $('awal').innerHTML = `<h1>Mau bikin apa?</h1>
  ${p ? `<button class="lanjut" data-buka="${esc(p.id)}">${Object.hasOwn(CONTOH, p.asal ?? '') ? `<img src="gambar/${p.asal}.webp" alt="" width="84" height="84">` : ''}<span><b>Lanjutkan ${esc(p.nama)}</b>${status(p)}</span></button>` : ''}
  <div class="kartu">${Object.entries(CONTOH).map(([k, [n, d]], i) => `<button data-contoh="${k}"><span class="gbr" style="background:${LATAR[i]}"><img src="gambar/${k}.webp" alt="" width="400" height="400"></span><span class="ket"><b>${n}</b>${d}</span></button>`).join('')}</div>
  ${S.lengkap ? '<h2>Mulai dari kosong</h2><div class="punya"><button data-contoh="bentuk">Bentuk 3D kosong</button><button data-contoh="gambar">Gambar kotak-kotak kosong</button></div>' : ''}
  ${lain.length ? `<h2>Punyamu</h2><div class="punya">${lain.map(x => `<button data-buka="${esc(x.id)}">${esc(x.nama)}, ${status(x).toLowerCase()}</button>`).join('')}</div>` : ''}`;
}
$('awal').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { contoh: c, buka: id } = b.dataset;
  if (id) { const p = S.proyek.find(x => x.id === id); return buka(p, Object.values(p.prog).some(Boolean) ? 'rajut' : 'atur'); }
  const p = c === 'bentuk' ? K.rapikanProyek({ nama: 'Bentuk baru', item: [{ nama: 'Bagian 1', w: 6, h: 6 }] }) : c === 'gambar' ? K.rapikanProyek({ nama: 'Gambar baru', item: [K.chartKosong('Gambar 1', 24, 24, ['#ffffff', '#d61f7c', '#141414'])] }) : buatContoh(c);
  S.proyek.push(p); buka(p, 'atur');
};
$('ke-awal').onclick = () => pindah('awal');
$('tangga').onclick = e => { const l = e.target.dataset.l; if (l && l !== layar) { if (layar === 'awal') buka(P ?? S.proyek[0], l); else pindah(l); } };
$('lengkap').onclick = () => { S.lengkap = !S.lengkap; semua = true; if (layar === 'awal') { tampilAtas(); tampilAwal(); simpan(); } else pindah(layar); pesan(S.lengkap ? 'Mode lengkap nyala: semua alat muncul.' : 'Kembali ke tampilan mudah.'); };
$('urung').onclick = () => lompat(mundur, maju); $('ulangi').onclick = () => lompat(maju, mundur);
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || layar !== 'atur' || /^(text|number|)$/.test(e.target.type ?? 'x') || document.querySelector('dialog[open]')) return;
  e.preventDefault(); e.shiftKey ? lompat(maju, mundur) : lompat(mundur, maju);
});
$('bagian').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.item) return pilihItem(P.item.find(i => i.id === b.dataset.item));
  catat(); const baru = b.dataset.tambah === 'bentuk' ? K.rapikanBentuk({ nama: 'Bagian ' + (P.item.length + 1), tipe: 'bola', w: 6, h: 6 }) : K.chartKosong('Gambar ' + (P.item.length + 1), 24, 24, ['#ffffff', '#d61f7c', '#141414']);
  P.item.push(baru); layar = 'atur'; pilihItem(baru); $('bagian').scrollLeft = 1e5;
};

// ---------- Panel ----------
const f = (label, k, v, a = '', ket = '') => `<label class="f">${label}<input type="number" inputmode="decimal" id="f-${k}" data-k="${k}" value="${Math.round(v * 100) / 100}" ${a}>${ket ? `<small>${ket}</small>` : ''}</label>`;
const cek = (label, k, v) => `<label class="cek"><input type="checkbox" id="f-${k}" data-k="${k}" ${v ? 'checked' : ''}>${label}</label>`;
const nama = () => `<label class="f" style="margin-bottom:14px">Nama<input id="f-nama" data-k="nama" maxlength="60" value="${esc(item.nama)}"></label>`;
const sampel = () => `<details><summary>Sampel rajutan: ${ang(P.tus)} tusukan × ${ang(P.bar)} baris per 10 cm</summary><p class="kecil">Rajut kotak kecil pakai benang dan hakpen yang akan dipakai, lalu hitung. Ukuran pola hanya setepat angka ini. Berlaku untuk seluruh proyek.</p><div class="grid">${f('Tusukan per 10 cm', 'P.tus', P.tus, 'min="5" max="80" step=".5"')}${f('Baris per 10 cm', 'P.bar', P.bar, 'min="5" max="80" step=".5"')}</div></details>`;
const aksi = () => `<div class="tombol" style="margin-top:18px"><button data-a="gandakan">Gandakan bagian ini</button><button data-a="hapus" ${P.item.length < 2 ? 'disabled' : ''}>Hapus bagian ini</button></div>`;
const pilihFont = (data, aktif) => Object.entries(FONT).map(([k, v]) => `<button type="button" data-${data}="${k}" aria-pressed="${k === aktif}" style="${v.keluarga ? `font:${v.css} 19px '${v.keluarga}',Archivo,sans-serif` : ''}">${v.nama}</button>`).join('');

function tampilPanel() {
  $('panel').innerHTML = layar === 'rajut' ? (S.lengkap ? panelRajutLengkap() : panelRajut()) : !S.lengkap ? panelMudah() : ['tetap', 'jaring', 'daun'].includes(item.tipe) ? panelTetap() : item.jenis === 'bentuk' ? panelBentuk() : panelGambar();
  tampilInfo(); if ($('siluet')) lukisSiluet();
  if ($('tulis')) contohHuruf(); if ($('tulis') || $('mt')) siapkanFont().catch(() => {});
}
const BENANG = { tipis: ['Tipis', 'hakpen 2 mm', 30, 33], sedang: ['Sedang', 'hakpen 3 mm', 24, 26], tebal: ['Tebal', 'hakpen 5 mm', 16, 18], kaos: ['Kaos', 'hakpen 9 mm', 8, 9] };
const LUBANG = { 1: 'Rapat', 2: 'Sedang', 3: 'Renggang' }, UKURAN = ['Kecil', 'Sedang', 'Besar'];
const tekan = (data, pilihan, aktif) => Object.entries(pilihan).map(([k, v]) => `<button type="button" data-${data}="${k}" aria-pressed="${k === String(aktif)}">${v}</button>`).join('');
const panelJaring = i => `<h3>Lubang jaring</h3><div class="tiga" role="group" aria-label="Lubang jaring">${tekan('lubang', LUBANG, i.lubang)}</div><div class="grid" style="margin-top:16px">${f('Panjang tali (cm)', 'tali', i.tali, 'min="0" max="150" step="1"', '0 = tanpa tali')}</div>`;
function panelMudah() {
  const ukur = P.item.filter(i => i.jenis === 'bentuk' && i.tipe !== 'tetap'), i = item, c = i.jenis === 'bentuk' && chartUntuk(i), a = 'min="1" max="60" step=".5"';
  const ukuran = i.jenis === 'gambar' ? f('Lebar (cm)', 'S.cw', i.w * 10 / P.tus, `min="3" max="${Math.floor(2000 / P.tus)}" step=".5"`) + f('Panjang (cm)', 'S.ch', i.h * 10 / P.bar, `min="3" max="${Math.floor(4000 / P.bar)}" step=".5"`)
    : ukur.length === 1 ? f('Lebar (cm)', 'S.w', i.w, a) + f('Tinggi (cm)', 'S.h', i.h, a) : ukur.length ? f('Tinggi (cm)', 'S.t', K.tinggiProyek(P), 'min="3" max="60" step=".5"') : '';
  return `<h2>${esc(P.nama)}</h2>${ukuran ? `<h3>Ukuran</h3><div class="grid">${ukuran}</div>` : ''}
  ${i.tipe === 'jaring' ? panelJaring(i) : ''}${panelHias()}
  <h3>Warna</h3><div class="warna2">${K.kelompokWarna(P).map((w, k) => `<label><input type="color" id="mw${k}" data-mw="${k}" value="${w.hex}">${esc(w.nama)}</label>`).join('')}</div>
  <h3>Tebal benang</h3><div class="tiga empat" role="group" aria-label="Tebal benang">${Object.entries(BENANG).map(([k, [n, h, t, b]]) => `<button data-benang="${k}" aria-pressed="${P.tus === t && P.bar === b}">${n}<small>${h}</small></button>`).join('')}</div><p class="kecil">Ini perkiraan. Kalau ukurannya harus pas, isi sampel rajutan di Mode lengkap.</p>
  <div id="info" class="catatan"></div><div class="aksi"><button class="utama besar" data-l="rajut">Mulai merajut</button></div>`;
}
// ---------- Hiasan tumbler, motif dasi dan lembaran ----------
let ubinBuka = false;
const HIAS = { tulisan: 'Tulisan', mozaik: 'Mozaik', polos: 'Polos' }, ASLI = { garis: 'Garis', hati: 'Hati' };
const punyaHias = i => i.jenis === 'bentuk' ? !!(i.hias && i.mozaik) : i.mode === 'datar';
const teknik = i => i.jenis === 'bentuk' ? i.hias : i.dasar;
const ubinKini = i => i.jenis === 'bentuk' ? i.mozaik : i.ubin?.[i.dasar];
const palUbin = i => { if (i.jenis === 'gambar') return i.pal; const b = hitungBagian(i).h.putaran.find(q => q.tusuk); return [b?.hex ?? i.warna[0].hex, i.mozaik.hex]; }; // warna 1 = putaran mozaik pertama
function panelHias() {
  const i = item; if (!punyaHias(i)) return ''; const t = teknik(i), c = i.jenis === 'bentuk' && chartUntuk(i), u = ubinKini(i), bentuk = i.jenis === 'bentuk';
  const kepala = bentuk ? `<h3>Hiasan</h3><div class="tiga" role="group" aria-label="Hiasan">${tekan('hias', HIAS, t)}</div>` : `<h3>Motif</h3><div class="pilihan" role="group" aria-label="Motif">${tekan('dasar', { ...(i.asli && { [i.asli]: ASLI[i.asli] }), mozaik: 'Mozaik', sendiri: 'Bikin sendiri', polos: 'Polos' }, t)}</div>`;
  if (t === 'tulisan' && c?.tulis) {
    const U = FONT[c.tulis.font]?.ukuran ?? [7, 14, 21], k = U.reduce((a, v, j) => Math.abs(v - c.tulis.tinggi) < Math.abs(U[a] - c.tulis.tinggi) ? j : a, 0);
    return kepala + `<label class="f" style="margin:14px 0 12px">Tulisan<input id="mt" maxlength="20" autocomplete="off" placeholder="Tanpa tulisan" value="${esc(c.tulis.teks)}"></label><div class="pilihan geser" id="mfont" role="group" aria-label="Font">${pilihFont('mfont', c.tulis.font)}</div><div class="tiga" id="mukur" role="group" aria-label="Ukuran tulisan">${tekan('mukur', { ...UKURAN }, k)}</div>`;
  }
  if (t !== 'mozaik' && t !== 'sendiri') return kepala;
  const moz = t === 'mozaik', siap = moz && Object.keys(M.UBIN).find(k => { const b = M.UBIN[k][1]; return b.w === u.w && b.h === u.h && b.sel === u.sel; }), buka = !moz || ubinBuka || !siap;
  return kepala + (moz ? `<div class="pilihan" role="group" aria-label="Motif mozaik" style="margin-top:14px">${tekan('ubin', Object.fromEntries(Object.entries(M.UBIN).map(([k, [n]]) => [k, n])), buka ? '' : siap)}<button data-a="ubin" aria-pressed="${buka}">Bikin motif</button></div>` : '')
    + (buka ? `<div class="catatan"><p class="kecil">Ketuk kotaknya. Motif ini diulang otomatis.${moz ? ' Kotak bergaris tidak bisa diketuk, karena kotak di atas atau bawahnya sudah dibalik.' : ''}</p>${moz ? '' : `<div class="tombol" id="tinta" role="group" aria-label="Warna">${i.pal.map((w, k) => `<button type="button" class="w" data-tinta="${k}" style="background:${w}" aria-pressed="${k === tinta}" aria-label="Warna ${k + 1}"></button>`).join('')}${i.pal.length < 8 ? '<button data-a="tinta">+ Warna</button>' : ''}</div>`}<div id="ubin" role="group" aria-label="Kotak motif" style="--k:${u.w}">${kotakUbin()}</div>
    <div class="grid" style="margin:12px 0">${f('Lebar (kotak)', 'U.w', u.w, 'min="2" max="24" step="1"')}${f('Tinggi (kotak)', 'U.h', u.h, `min="2" max="24" step="${moz ? 2 : 1}"`)}</div><button data-a="kosong">Kosongkan</button></div>` : '');
}
function kotakUbin() {
  const i = item, u = ubinKini(i), W = palUbin(i), moz = teknik(i) === 'mozaik'; let s = '';
  for (let r = u.h - 1; r >= 0; r--) for (let x = 0; x < u.w; x++) {
    const v = moz ? M.warnaUbin(u, r, x) : parseInt(u.sel[(u.h - 1 - r) * u.w + x], 36), kunci = moz && !M.bolehBalik(u, r, x);
    s += `<button type="button" data-u="${r},${x}" class="${kunci ? 'kunci' : ''}" ${kunci ? 'aria-disabled="true"' : ''} style="background-color:${W[v] ?? W[0]}" aria-label="Baris ${r + 1} kotak ${x + 1}, warna ${v + 1}"></button>`;
  }
  return s;
}
function segarUbin() { if ($('ubin')) { const a = document.activeElement?.dataset?.u; $('ubin').innerHTML = kotakUbin(); if (a) $('ubin').querySelector(`[data-u="${a}"]`)?.focus(); } }
function pakaiUbin() { if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); segarUbin(); berubah(); }
let sapuan = null; // nilai yang sedang disapukan jari atau mouse
function ketukKotak(r, x) {
  const u = ubinKini(item), moz = teknik(item) === 'mozaik'; if (!(r >= 0 && x >= 0 && r < u.h && x < u.w) || (moz && !M.bolehBalik(u, r, x))) return;
  const lamaNya = u.sel[(u.h - 1 - r) * u.w + x]; sapuan ??= moz ? (lamaNya === '1' ? '0' : '1') : tinta.toString(36); if (lamaNya === sapuan) return;
  M.ketukUbin(u, r, x, sapuan); pakaiUbin();
}
$('panel').addEventListener('pointerdown', e => { const u = e.target.dataset?.u; if (!u || e.button) return; e.preventDefault(); catat(); sapuan = null; $('ubin').setPointerCapture(e.pointerId); ketukKotak(...u.split(',').map(Number)); if (sapuan === null) mundur.pop(), tampilAtas(); });
$('panel').addEventListener('pointermove', e => { if (sapuan === null) return; const k = $('ubin').getBoundingClientRect(), u = ubinKini(item); ketukKotak(u.h - 1 - Math.floor((e.clientY - k.top) / k.height * u.h), Math.floor((e.clientX - k.left) / k.width * u.w)); });
for (const t of ['pointerup', 'pointercancel']) $('panel').addEventListener(t, () => { sapuan = null; });
function gantiDasar(d) {
  catat(); const c = item; tinta = Math.min(1, c.pal.length - 1); c.ubin ??= {};
  if (d === 'mozaik') c.ubin.mozaik ??= { ...M.UBIN.zigzag[1] }; if (d === 'sendiri') c.ubin.sendiri ??= { ...M.UBIN_BEBAS };
  while (ASLI[d] && c.pal.length < 3) c.pal.push('#ffffff');
  c.dasar = d; K.ukuranDasar(c, c.w, c.h, gambarMotif); berubah({ panel: true });
}
const panelTetap = () => nama() + `${item.tipe === 'tetap' ? '' : `<div class="grid">${f('Lebar (cm)', 'w', item.w, 'min=".5" max="60" step=".1"')}${item.tipe === 'jaring' ? f('Tinggi (cm)', 'h', item.h, 'min="3" max="80" step=".5"') : ''}</div>`}${item.tipe === 'jaring' ? panelJaring(item) : ''}<div id="info" class="catatan"></div><h3>Warna benang</h3><div class="warna"><input type="color" id="f-wh0" data-wh="0" value="${item.warna[0].hex}" aria-label="Warna benang"></div>${item.tipe === 'tetap' ? '<p class="kecil">Jumlah tusukan pola ini sudah tetap, jadi ukurannya mengikuti benang dan hakpen.</p>' : ''}${sampel()}${aksi()}`;
function panelBentuk() {
  const p = item, chart = P.item.filter(x => x.jenis === 'gambar');
  return nama() + `<div class="pilihan" role="group" aria-label="Bentuk">${Object.entries(K.TIPE).map(([k, v]) => `<button data-tipe="${k}" aria-pressed="${p.tipe === k}">${v}</button>`).join('')}</div>
  ${p.tipe === 'siluet' ? '<svg id="siluet" viewBox="0 0 300 260" role="group" aria-label="Siluet. Geser titik ke kiri atau kanan."></svg>' : ''}
  <div class="grid">${f(p.tipe === 'kerucut' ? 'Lebar bawah (cm)' : 'Lebar (cm)', 'w', p.w, 'min=".5" max="60" step=".1"')}${p.tipe === 'kerucut' ? f('Lebar atas (cm)', 'w2', p.w2, 'min="0" max="60" step=".1"') : ''}${f('Tinggi (cm)', 'h', p.h, 'min=".5" max="80" step=".1"')}${f('Lubang di ujung akhir (cm)', 'buka', p.buka, 'min="0" max="60" step=".1"', '0 = tertutup')}</div>
  <div id="info" class="catatan"></div>
  <h3>Warna benang</h3><div id="warna">${p.warna.map((w, i) => `<div class="warna"><label for="f-wd${i}">Mulai R</label><input type="number" id="f-wd${i}" data-wd="${i}" min="1" value="${w.dari}" ${i ? '' : 'disabled'}><input type="color" id="f-wh${i}" data-wh="${i}" value="${w.hex}" aria-label="Warna mulai putaran ${w.dari}">${i ? `<button data-whapus="${i}">Hapus</button>` : ''}</div>`).join('')}</div><button data-a="warna">Tambah ganti warna</button>
  ${panelHias()}${p.hias === 'mozaik' ? `<div class="warna"><input type="color" id="f-mhex" data-mhex value="${p.mozaik.hex}" aria-label="Warna kedua mozaik">Warna kedua mozaik</div>` : ''}${p.biji ? `<div class="warna" style="margin-top:12px"><input type="color" id="f-bhex" data-bhex value="${p.biji.hex}" aria-label="Warna biji">Biji</div>` : ''}
  <h3 style="margin-top:20px">Motif lilit</h3><label class="f" style="margin-bottom:10px"><span class="sr">Motif</span><select id="f-motif" data-motif><option value="">Tanpa motif</option>${chart.map(c => `<option value="${esc(c.id)}" ${p.motif?.id === c.id ? 'selected' : ''}>${esc(c.nama)} (${c.w} × ${c.h})</option>`).join('')}<option value="+">Buat gambar baru</option></select></label>
  ${chartUntuk(p) ? `<div class="grid">${f('Naik (baris)', 'motif.naik', p.motif.naik, 'step="1"')}${f('Geser ke kanan (tusukan)', 'motif.geser', p.motif.geser, 'step="1"')}</div>${cek('Ulangi sekeliling', 'motif.ulang', p.motif.ulang)}<p class="kecil">Warna pertama di gambar mengikuti warna benang bagian ini. Di rajutan memutar, tusukan sc condong sedikit tiap putaran, jadi motif tinggi bisa agak miring.</p>` : ''}
  <details><summary>Cara merajut</summary><div class="grid"><label class="f">Mulai dari<select id="f-dari" data-k="dari"><option value="bawah">Bawah</option><option value="atas" ${p.dari === 'atas' ? 'selected' : ''}>Atas</option></select></label><label class="f">Jumlah<select id="f-n" data-k="n"><option value="1">Buat 1</option><option value="2" ${p.n === 2 ? 'selected' : ''}>Buat 2, kiri dan kanan</option></select></label></div>
  ${cek('Awal terbuka (mulai dari rantai, bukan magic ring)', 'rantai', p.rantai)}${cek('Diisi dakron', 'isi', p.isi)}${['tabung', 'kerucut'].includes(p.tipe) ? cek('Dinding lurus pas ukuran, tidak dibulatkan ke kelipatan 6', 'pas', p.pas) : ''}</details>
  <details><summary>Letak di benda jadi</summary><p class="kecil">Hanya untuk preview semua bagian. Tidak mengubah pola.</p><div class="grid">${[['x', 'Kanan (cm)'], ['y', 'Naik (cm)'], ['z', 'Maju (cm)'], ['miring', 'Miring (derajat)']].map(([k, l]) => f(l, k, p[k], `step="${k === 'miring' ? 1 : .1}"`)).join('')}</div></details>
  ${sampel()}${aksi()}`;
}
function panelGambar() {
  const c = item;
  return nama() + `<div class="grid">${f('Lebar (cm)', 'cw', c.w * 10 / P.tus, 'min=".5" max="400" step=".5"', '<span id="kw"></span>')}${f('Tinggi (cm)', 'ch', c.h * 10 / P.bar, 'min=".5" max="400" step=".5"', '<span id="kh"></span>')}</div>
  <label class="f" style="margin-bottom:16px">Cara merajut<select id="f-mode" data-k="mode"><option value="datar">Bolak-balik (datar)</option><option value="putar" ${c.mode === 'putar' ? 'selected' : ''}>Memutar (tabung)</option></select></label>
  ${panelHias()}
  <h3>Tulis nama atau inisial</h3><form id="tulis"><div class="grid"><label class="f">Teks<input id="f-tulis" maxlength="30" autocomplete="off" value="${esc(tulisan.teks)}"></label><label class="f">Tinggi (baris)<input type="number" id="f-tinggi" min="5" max="80" value="${tulisan.tinggi}"></label></div>
  <div class="pilihan" id="font" role="group" aria-label="Font">${pilihFont('font', tulisan.font)}</div>
  <div class="catatan"><canvas id="contoh-huruf" role="img" aria-label="Contoh tulisan"></canvas><p id="ket-huruf" class="kecil" style="margin:0"></p></div><button class="utama">Tulis ke gambar</button></form><p class="kecil" style="margin-top:8px">Ketik &lt;3 untuk ♥. Ditulis di tengah pakai warna yang sedang dipilih. Kalau hurufnya terlalu padat, naikkan tingginya. Menulis lagi akan mengganti tulisan terakhir.</p>
  <h3>Ambil dari foto</h3><div class="grid"><label class="f">Jumlah warna<input type="number" id="f-jw" min="2" max="12" value="5"></label><label class="f">Foto<input type="file" id="f-foto" accept="image/*"></label></div><p class="kecil">Lebar tetap ${c.w} tusukan, tinggi mengikuti foto. Foto diproses di perangkat ini, tidak diunggah.</p>
  ${sampel()}${aksi()}`;
}
function tampilInfo() {
  if ($('kw')) { $('kw').textContent = `${item.w} tusukan`; $('kh').textContent = `${item.h} baris`; }
  if (!$('info')) return;
  if (!hasil) { $('info').innerHTML = `<b>${ang(item.w * 10 / P.tus)} × ${ang(item.h * 10 / P.bar)} cm</b><br>${item.w} tusukan, ${item.h} baris.`; return; }
  const { jadi, putaran, total: t, catatan } = hasil.h, d = daftarRajut();
  if (!S.lengkap && d.length > 1) $('info').innerHTML = `<b>${d.length} bagian</b> yang dijahit jadi satu, ${ang(d.reduce((s, i) => s + (i.n || 1) * (i.jenis === 'bentuk' ? hitungBagian(i).h.total : i.w * i.h), 0))} tusukan.`;
  else $('info').innerHTML = `<b>Jadi sekitar ${ang(jadi.w)} × ${ang(jadi.h)} cm</b>${hasil.h.tali ? `, tali ${hasil.h.tali.cm} cm` : ''}<br>${putaran.length} putaran, ${ang(t)} tusukan${S.lengkap ? `, paling lebar ${Math.max(...putaran.map(q => q.n))} tusukan` : ''}.${catatan.map(c => `<br>${esc(c)}`).join('')}`;
}

// Siluet: titik digeser dengan jari, mouse, atau panah kiri/kanan.
function lukisSiluet() {
  const s = $('siluet'), T = item.titik, n = T.length - 1, Y = i => 240 - i * 220 / n, X = v => 150 + v * 130;
  const t = K.siluet({ ...item, dari: 'bawah', rantai: true, buka: 0, w: 2, h: 1 }), sisi = k => t.map(([r, y]) => `${150 + k * r * 130},${240 - y * 220}`);
  s.innerHTML = `<polygon points="${[...sisi(1), ...sisi(-1).reverse()].join(' ')}" fill="${item.warna.at(-1).hex}" stroke="var(--ink)" stroke-width="2"/>` + T.map((v, i) => `<circle cx="${X(v)}" cy="${Y(i)}" r="11" fill="var(--aksen)" stroke="var(--bg)" stroke-width="3" tabindex="0" role="slider" data-t="${i}" aria-label="Lebar titik ${i + 1} dari bawah" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v * 100)}"/>`).join('');
}
function geserTitik(i, v) { item.titik[i] = Math.round(Math.min(1, Math.max(0, v)) * 100) / 100; lukisSiluet(); berubah(); }
let titikAktif = null;
$('panel').addEventListener('pointerdown', e => { const i = e.target.dataset?.t; if (i === undefined) return; catat(); titikAktif = +i; $('siluet').setPointerCapture(e.pointerId); });
$('panel').addEventListener('pointermove', e => { if (titikAktif === null) return; const k = $('siluet').getBoundingClientRect(); geserTitik(titikAktif, ((e.clientX - k.left) / k.width * 300 - 150) / 130); });
for (const t of ['pointerup', 'pointercancel']) $('panel').addEventListener(t, () => { titikAktif = null; });
$('panel').addEventListener('keydown', e => {
  const i = e.target.dataset?.t, d = { ArrowRight: .03, ArrowUp: .03, ArrowLeft: -.03, ArrowDown: -.03 }[e.key]; if (i === undefined || !d) return;
  e.preventDefault(); catat('t' + i); geserTitik(+i, item.titik[i] + d); $('siluet').querySelector(`[data-t="${i}"]`).focus();
});
$('panel').addEventListener('input', e => ubah(e.target, false));
$('panel').addEventListener('change', e => ubah(e.target, true));
function ubah(el, selesai) {
  const { k, wd, wh } = el.dataset;
  const { mw } = el.dataset;
  if (el.id === 'mt') { if (!selesai) tulisMudah(); return; }
  if (mw !== undefined) { catat('mw' + mw); K.kelompokWarna(P)[mw].ubah(el.value); segarUbin(); return berubah(); }
  if ('mhex' in el.dataset || 'bhex' in el.dataset) { catat('mhex'); ('mhex' in el.dataset ? item.mozaik : item.biji).hex = el.value; segarUbin(); return berubah(); }
  if (el.id === 'f-tulis') { tulisan.teks = el.value; return void contohHuruf(); }
  if (el.id === 'f-tinggi') { const v = Math.round(+el.value); if (v >= 5 && v <= 80) tulisan.tinggi = v; else if (selesai) el.value = tulisan.tinggi; return void contohHuruf(); }
  if (el.id === 'f-foto') return void (selesai && el.files[0] && ambilFoto(el.files[0]));
  if ('motif' in el.dataset) {
    if (!selesai) return; catat();
    if (el.value === '+') { const c = K.chartKosong('Motif ' + item.nama, 21, 11, ['#ffffff', '#141414'], 'putar'); P.item.push(c); item.motif = { id: c.id, naik: 0, geser: 0, ulang: false }; return pilihItem(c); }
    item.motif = el.value ? { id: el.value, naik: 0, geser: 0, ulang: false } : null; return berubah({ panel: true });
  }
  if (wd !== undefined) { if (!selesai) return; catat(); item.warna[wd].dari = Math.max(2, Math.round(+el.value) || 2); item.warna.sort((a, b) => a.dari - b.dari); return berubah({ panel: true }); }
  if (wh !== undefined) { catat('wh' + wh); item.warna[wh].hex = el.value; if (item.tipe === 'siluet') lukisSiluet(); return berubah(); }
  if (!k) return;
  const angka = el.type === 'number', v = el.type === 'checkbox' ? el.checked : angka ? parseFloat(el.value) : el.value;
  if (angka && !Number.isFinite(v)) { if (selesai) tampilPanel(); return; }
  if (angka && !selesai && (v < +(el.min || -Infinity) || v > +(el.max || Infinity))) return; // masih mengetik
  if (selesai && angka && el.dataset.sudah === el.value) return tampilPanel();
  if (!selesai && /^(cw|ch|U\.)/.test(k)) return; // mengubah ukuran kotak menunggu ketikan selesai
  if (angka) el.dataset.sudah = el.value;
  if (k.startsWith('S.')) return ubahMudah(k, v, selesai);
  if (k.startsWith('U.')) { catat(); const u = ubinKini(item); Object.assign(u, M.ubahUbin(u, k === 'U.w' ? v : u.w, k === 'U.h' ? v : u.h, teknik(item) === 'mozaik')); if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); return berubah({ panel: true }); }
  catat(k);
  if (k === 'P.tus' || k === 'P.bar') { P[k.slice(2)] = Math.min(80, Math.max(5, v)); return berubah({ panel: selesai }); }
  if (k === 'cw' || k === 'ch') { const w = k === 'cw' ? v * P.tus / 10 : item.w, h = k === 'ch' ? v * P.bar / 10 : item.h; if (item.dasar) K.ukuranDasar(item, w, h, gambarMotif); else K.ubahUkuran(item, w, h); return berubah({ panel: true }); }
  if (k.startsWith('motif.')) item.motif[k.slice(6)] = v;
  else {
    if (k === 'w' && item.tipe === 'tabung' && item.buka === item.w) item.buka = v; // tabung terbuka penuh tetap terbuka penuh
    item[k] = k === 'n' ? +v : v;
  }
  Object.assign(item, item.jenis === 'bentuk' ? K.rapikanBentuk({ ...item, nama: item.nama || ' ' }) : {});
  if (k === 'nama' || k === 'n') { if (selesai && !String(v).trim()) item.nama = 'Bagian'; tampilAtas(); }
  berubah({ panel: selesai && k !== 'nama' });
}
// Langkah Atur yang mudah: satu angka mengubah seluruh proyek.
function ubahMudah(k, v, selesai) {
  catat(k); const i = item;
  if (k === 'S.t') K.skalaProyek(P, v / K.tinggiProyek(P));
  if (k === 'S.w') { if (i.buka === i.w) i.buka = v; else i.buka = Math.round(i.buka * v / i.w * 100) / 100; i.w = v; }
  if (k === 'S.h') { const g = v / i.h; i.h = v; i.warna.forEach(w => { w.dari = 1 + Math.round((w.dari - 1) * g); }); }
  if (k === 'S.cw' || k === 'S.ch') { const w = k === 'S.cw' ? v * P.tus / 10 : i.w, h = k === 'S.ch' ? v * P.bar / 10 : i.h; if (i.dasar) K.ukuranDasar(i, w, h, gambarMotif); else K.ubahUkuran(i, w, h); }
  berubah({ panel: selesai });
}
let urutTulis = 0;
async function tulisMudah() { // tulisan di benda langsung ikut ketikan
  const urut = ++urutTulis, c = chartUntuk(item), t = { ...c.tulis, teks: $('mt').value }; let b = null;
  if (t.teks.trim()) { try { b = await teksKeKotak(t.teks, t.font, t.tinggi, P); } catch { return pesan('Font ini gagal diunduh. Cek internet, atau pilih font Kotak.'); } if (!b) return pesan('Font ini tidak punya huruf itu. Coba font lain.'); }
  if (urut !== urutTulis || chartUntuk(item) !== c) return;
  if (b && b[0].length > 198) return pesan('Tulisannya kepanjangan.');
  catat('tulis'); if (b) K.gantiTulisan(c, b, 1); else if (c.bekas?.hasil === c.sel) { Object.assign(c, { w: c.bekas.w, h: c.bekas.h, sel: c.bekas.sel }); delete c.bekas; }
  c.tulis = t; berubah();
}
async function contohHuruf() {
  const urut = ++urutHuruf, c = $('contoh-huruf'), ket = $('ket-huruf'); let b = null, salah = '';
  try { b = await teksKeKotak(tulisan.teks, tulisan.font, tulisan.tinggi, P); if (!b && tulisan.teks.trim()) salah = 'Font ini tidak punya huruf itu. Coba font lain.'; }
  catch { salah = 'Font ini gagal diunduh. Cek internet, atau pakai font Kotak.'; }
  if (urut !== urutHuruf || !c.isConnected) return; // sudah ada ketikan yang lebih baru
  c.hidden = !b; ket.textContent = salah || (b ? `${b[0].length} tusukan × ${b.length} baris` : 'Ketik sesuatu dulu.'); if (!b) return;
  const k = Math.max(1, Math.min(8, Math.floor(1200 / b[0].length))), t = k * P.tus / P.bar, x = (c.width = b[0].length * k, c.height = Math.ceil(b.length * t), c.getContext('2d'));
  x.fillStyle = getComputedStyle(c).color; b.forEach((r, j) => [...r].forEach((q, i) => { if (q === '1') x.fillRect(i * k, j * t, k - (k > 3 ? .8 : 0), t - (k > 3 ? .8 : 0)); }));
}
$('panel').addEventListener('submit', async e => {
  e.preventDefault(); const c = item, t = { ...tulisan }; let b = null;
  try { b = await teksKeKotak(t.teks, t.font, t.tinggi, P); } catch { return pesan('Font ini gagal diunduh. Cek internet, atau pakai font Kotak.'); }
  if (!b || c !== item) return;
  if (b[0].length > 198 || b.length > 198) return pesan('Tulisannya terlalu lebar. Maksimal 198 tusukan, jadi pendekkan teks atau kecilkan tingginya.');
  catat(); K.gantiTulisan(c, b, tinta); c.tulis = t; berubah({ panel: true });
});
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.l) return pindah(d.l);
  if (d.ist) return bukaIstilah(d.ist);
  if (d.mfont) { chartUntuk(item).tulis = { ...chartUntuk(item).tulis, font: d.mfont, tinggi: FONT[d.mfont].ukuran[+$('mukur').querySelector('[aria-pressed=true]').dataset.mukur] }; for (const x of $('mfont').children) x.setAttribute('aria-pressed', x === b); return void tulisMudah(); }
  if (d.mukur) { const c = chartUntuk(item); c.tulis = { ...c.tulis, tinggi: FONT[c.tulis.font].ukuran[d.mukur] }; for (const x of $('mukur').children) x.setAttribute('aria-pressed', x === b); return void tulisMudah(); }
  if (d.u) { if (!e.detail) { catat(); sapuan = null; ketukKotak(...d.u.split(',').map(Number)); sapuan = null; } return; } // lewat keyboard; jari dan mouse ditangani pointerdown
  if (d.hias) { if (d.hias === item.hias) return; catat(); item.hias = d.hias; return berubah({ panel: true }); }
  if (d.dasar) return d.dasar === item.dasar ? undefined : gantiDasar(d.dasar);
  if (d.ubin) { catat(); ubinBuka = false; Object.assign(ubinKini(item), M.UBIN[d.ubin][1]); if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); return berubah({ panel: true }); }
  if (d.tinta) { tinta = +d.tinta; return tampilPanel(); }
  if (d.lubang) { catat(); item.lubang = +d.lubang; return berubah({ panel: true }); }
  if (d.a === 'ubin') { ubinBuka = !ubinBuka; return tampilPanel(); }
  if (d.a === 'tinta') { catat(); item.pal.push('#1fa7a0'); tinta = item.pal.length - 1; return berubah({ panel: true }); }
  if (d.a === 'kosong') { catat(); const u = ubinKini(item); u.sel = '0'.repeat(u.sel.length); if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); return berubah({ panel: true }); }
  if (d.benang) { const [, , t, r] = BENANG[d.benang]; if (P.tus === t && P.bar === r) return; catat(); K.gantiBenang(P, t, r, gambarMotif); return berubah({ panel: true }); }
  if (d.font) { tulisan.font = d.font; tulisan.tinggi = FONT[d.font].tinggi; $('f-tinggi').value = tulisan.tinggi; for (const x of $('font').children) x.setAttribute('aria-pressed', x === b); return void contohHuruf(); }
  if (d.tipe && d.tipe !== item.tipe) { catat(); item.tipe = d.tipe; if (d.tipe === 'bola' && item.buka >= item.w) item.buka = 0; return berubah({ panel: true }); }
  if (d.whapus) { catat(); item.warna.splice(+d.whapus, 1); return berubah({ panel: true }); }
  if (d.no) return pilihPutaran(+d.no === sorot ? null : +d.no);
  if (d.cek) { const n = (salinan() - 1) * jml() + +d.cek; return selesaikan(progres() === n ? n - 1 : n); }
  if (d.ke) return pilihItem(P.item.find(i => i.id === d.ke));
  if (d.a === 'warna') { catat(); const w = item.warna; w.push({ dari: Math.min(hasil.h.putaran.length, w.at(-1).dari + 5), hex: '#d61f7c' }); berubah({ panel: true }); }
  if (d.a === 'gandakan') { catat(); const c = { ...structuredClone(item), id: K.idBaru(), nama: item.nama.slice(0, 50) + ' salinan' }; P.item.splice(P.item.indexOf(item) + 1, 0, c); pilihItem(c); }
  if (d.a === 'hapus') { catat(); const i = P.item.indexOf(item); P.item.splice(i, 1); pesan('Bagian dihapus. Tekan Urungkan untuk mengembalikan.'); pilihItem(P.item[Math.max(0, i - 1)]); }
  if (d.a === 'salin') salin(teksItem(item));
  if (d.a === 'salinsemua') salin([`${P.nama}\nSampel: ${ang(P.tus)} tusukan x ${ang(P.bar)} baris per 10 cm\nsc = tusuk tunggal, inc = 2 sc di satu lubang, dec = 2 lubang jadi 1 sc`, ...(S.lengkap ? P.item : daftarRajut()).map(teksItem)].join('\n\n'));
  if (d.a === 'maju') selesaikan(progres() + 1);
  if (d.a === 'mundur') selesaikan(progres() - 1);
  if (d.a === 'ulang') selesaikan(0);
  if (d.a === 'animasi') { const no = Math.min(jml(), kini() + 1); mulaiMain(hasil.tusukan.findIndex(t => t.no === no)); }
});
const teksItem = i => i.jenis === 'bentuk' ? K.teksBentuk(i, hitungBagian(i).h) : K.teksChart(i, S.kidal);

async function ambilFoto(file) {
  try {
    const g = await createImageBitmap(file), k = Math.min(12, Math.max(2, Math.round(+$('f-jw').value) || 5)), w = item.w, h = Math.min(200, Math.max(1, Math.round(w * 10 / P.tus * g.height / g.width * P.bar / 10)));
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, w, h); g.close();
    const r = K.ringkasWarna(x.getImageData(0, 0, w, h).data, k); if (r.pal.length < 2) r.pal.push('#141414');
    catat(); Object.assign(item, { w, h, pal: r.pal, sel: r.sel }); tinta = 1; berubah({ panel: true }); pesan('Foto jadi chart. Rapikan pakai kuas kalau perlu.');
  } catch { pesan('Foto itu tidak bisa dibuka. Coba JPG atau PNG.'); }
}
// ---------- Rajut ----------
// Kemajuan dihitung lewat semua salinan: bagian yang dibuat 2 kali punya 2 x jumlah putaran.
const jml = (i = item) => i.jenis === 'bentuk' ? hitungBagian(i).h.putaran.length : i.h;
const total = i => jml(i) * (i.n || 1);
const progres = (i = item) => Math.min(total(i), P.prog[i.id] || 0);
const beres = i => progres(i) >= total(i);
const salinan = () => Math.min(item.n || 1, Math.floor(progres() / jml()) + 1);
const kini = () => beres(item) ? jml() : progres() % jml(); // putaran yang sudah jadi di salinan ini

function barisPola() {
  if (!hasil) { const nm = K.namaWarna(item.pal); return K.barisChart(item, S.kidal).map(b => ({ no: b.no, isi: b.isi, n: b.n, ket: b.kanan ? '←' : '→', arah: b.arah, urutan: b.urutan, hex: b.hex, warna: b.warna, catatan: b.catatan, deret: b.deret && { isi: b.deret.map(x => ({ ...x, nama: nm.get(x.hex) })), ulang: 1 } })); }
  const nm = K.namaWarna(K.warnaBentuk(hasil.h));
  return hasil.h.putaran.map(q => {
    const w = q.sel && K.deretWarna(q.sel);
    return { no: q.no, isi: K.teksPutaran(q, nm), kalimat: K.kalimatPutaran(q), urutan: K.urutanPutaran(q), n: q.n, hex: q.hex, warna: nm.get(q.hex), dakron: q.no === hasil.h.isi, catatan: q.catatan, sesuai: q.sesuai, cara: hasil.h.cara?.no.includes(q.no) && hasil.h.cara, deret: w?.isi.length > 1 ? { isi: w.isi.map(x => ({ ...x, nama: nm.get(x.hex) })), ulang: w.ulang } : null };
  });
}
const SINGKATAN = { 'dc turun': 'turun', dc: 'dc', BLO: 'blo', sc: 'sc', inc: 'inc', dec: 'dec', puff: 'puff', hdc: 'hdc', ch: 'ch', 'magic ring': 'mr', 'sl st': 'slst' };
const istilah = t => esc(t).replace(/\b(dc turun|magic ring|sl st|sc|inc|dec|puff|hdc|dc|ch|BLO)\b/g, m => `<button class="ist" data-ist="${SINGKATAN[m]}">${m}</button>`);
const awalan = () => hasil ? (hasil.h.rantai ? `Awal: rantai ${hasil.h.rantai}, sambung jadi lingkaran.` : '') : item.mode === 'putar' ? `Awal: rantai ${item.w}, sambung jadi lingkaran.` : `Awal: rantai ${item.w + 1}, mulai dari rantai ke-2 dari hakpen. Tiap akhir baris ch 1, lalu balik.`;
const akhiran = () => hasil ? K.penutup(item, hasil.h) : 'Gunting benang, rapikan ujungnya.';
const tempelan = k => (k.dakron ? '<div class="tempel">Mulai isi dakron sekarang, tambah sedikit demi sedikit.</div>' : '') + (k.catatan ? `<div class="tempel">${istilah(k.catatan)}</div>` : '') + (k.cara ? `<div class="tempel">${k.cara.judul}:<ol>${k.cara.langkah.map(x => `<li>${istilah(x)}</li>`).join('')}</ol></div>` : '') + (k.sesuai ? `<p class="kecil">${esc(K.CATATAN_SESUAI)}</p>` : '');
function kartuKini(B) {
  const k = B[kini()], kata = hasil ? 'Putaran' : 'Baris', dua = item.n > 1 ? `, buah ke-${salinan()} dari 2` : '';
  if (!k) {
    const lanjut = daftarRajut().find(i => !beres(i));
    return `<div class="kini"><p class="nomor">${esc(item.nama)} selesai</p><p class="${akhiran().length > 90 ? 'tempel' : 'kalimat'}">${istilah(akhiran())}</p>${lanjut ? `<div class="aksi"><button class="utama besar" data-ke="${esc(lanjut.id)}">Lanjut ke ${esc(lanjut.nama)}</button></div>` : `<div class="tempel">${daftarRajut().length > 1 ? 'Semua bagian sudah jadi. Tinggal dijahit, letaknya lihat di preview.' : 'Selamat, sudah jadi!'}</div>`}<div class="baris"><button data-a="mundur">Mundur</button><button data-a="ulang">Rajut lagi dari awal</button></div></div>`;
  }
  return `<div class="kini"><p class="nomor">${kata} ${k.no} dari ${B.length}${dua}${k.arah ? `, dari ${k.arah}` : ''}</p><div class="meter"><i style="width:${kini() / B.length * 100}%"></i></div>
  ${k.no === 1 && awalan() ? `<div class="tempel">${istilah(awalan())}</div>` : ''}${k.no === 1 && salinan() > 1 ? '<div class="tempel">Buah pertama selesai. Sekarang buat satu lagi yang sama persis.</div>' : ''}
  ${k.deret ? `<p class="kalimat">Tusuk biasa, ikuti warnanya${k.deret.ulang > 1 ? `, ulangi ${k.deret.ulang} kali` : ''}:</p><ol class="deret">${k.deret.isi.map(x => `<li style="background:${x.hex};color:${terang(x.hex) ? '#000' : '#fff'}">${x.n}<small>${esc(x.nama)}</small></li>`).join('')}</ol>` : k.urutan ? `<ol class="urutan">${k.urutan.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p class="kalimat">${esc(k.kalimat ?? `Tusuk biasa, ${k.n} tusukan.`)}</p>`}
  <p class="singkat">${k.hex ? `<i class="titik" style="background:${k.hex}"></i>Benang ${esc(k.warna)}. ` : ''}${k.deret ? '' : `Singkatnya: ${istilah(k.isi)}. `}Total ${k.n} tusukan.</p>${tempelan(k)}
  <div class="aksi"><button class="utama besar" data-a="maju">Selesai, lanjut</button></div><div class="baris"><button data-a="mundur" ${progres() ? '' : 'disabled'}>Mundur</button>${hasil && tiga ? '<button data-a="animasi">Lihat animasinya</button>' : ''}</div></div>`;
}
const terang = h => parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5, 7), 16) * .11 > 140;
function daftarPola(B) {
  const n = kini(), H = hasil ? 'R' : 'B';
  return `<ol id="pola">${B.map((b, i) => `${b.hex && b.hex !== B[i - 1]?.hex ? `<li class="tanda"><span><i class="titik" style="background:${b.hex}"></i>Benang ${esc(b.warna)}</span></li>` : ''}${b.dakron ? '<li class="tanda">Mulai isi dakron</li>' : ''}<li class="${b.no <= n ? 'sudah' : ''} ${b.no === sorot ? 'pilih' : ''}" id="b-${b.no}"><button class="kotak" data-cek="${b.no}" aria-pressed="${b.no <= n}" aria-label="${H}${b.no} selesai"><i>${b.no <= n ? '✓' : ''}</i></button><button class="isi" data-no="${b.no}"><b>${H}${b.no}${b.ket ? ` ${b.ket}` : ''}</b>${esc(b.isi)} [${b.n}]${b.sesuai ? ' *' : ''}</button></li>`).join('')}</ol><p>${esc(akhiran())}</p>${B.some(b => b.sesuai) ? `<p class="kecil">${esc(K.CATATAN_SESUAI)}</p>` : ''}<div class="tombol"><button data-a="salin">Salin pola ini</button>${daftarRajut().length > 1 ? '<button data-a="salinsemua">Salin semua bagian</button>' : ''}<button data-a="ulang" ${progres() ? '' : 'disabled'}>Ulang dari awal</button></div>`;
}
let daftarBuka = false;
function panelRajut() { const B = barisPola(); return `${kartuKini(B)}<details id="d-semua" style="margin-top:26px" ${daftarBuka ? 'open' : ''}><summary>Lihat semua ${hasil ? 'putaran' : 'baris'}</summary>${daftarPola(B)}</details>`; }
const panelRajutLengkap = () => { const B = barisPola(); return kartuKini(B) + `<h3>Semua ${hasil ? 'putaran' : 'baris'}</h3>` + daftarPola(B); };
$('panel').addEventListener('toggle', e => { if (e.target.id === 'd-semua') daftarBuka = e.target.open; }, true);
function selesaikan(n) { P.prog[item.id] = Math.max(0, Math.min(total(item), n)); sorot = null; hentiMain(); tampilAtas(); tampilPanel(); tampilPanggung(); simpan(); }
function pilihPutaran(no) { sorot = no; hentiMain(); tampilPanel(); if (hasil) { tiga?.sorot(no); tampilPemutar(); } else lukisChart(); }

async function salin(t) {
  try { await navigator.clipboard.writeText(t); pesan('Tersalin.'); }
  catch { dialog(`<h2>Salin manual</h2><p>Browser menolak menyalin otomatis. Pilih semua teks ini lalu salin.</p><textarea id="teks" rows="12" readonly>${esc(t)}</textarea><div class="tombol" style="margin-top:14px"><button data-tutup class="utama">Tutup</button></div>`); $('teks').select(); }
}

// ---------- Panggung ----------
let terlihat = null; // tulisan yang terakhir ditengok
const lihatSemua = () => S.lengkap ? semua : layar === 'atur' || daftarRajut().every(beres);
function tampilPanggung() {
  if (layar === 'awal') return;
  const b = item.jenis === 'bentuk'; $('tiga').hidden = !b; $('kanvas').hidden = b; $('pemutar').hidden = !b;
  if (!b) { tampilAlat(); lukisChart(); return; }
  if (main) main.t = Math.min(main.t, hasil.tusukan.length - 1);
  tiga?.set({ proyek: P.id, bagian: P.item.filter(x => x.jenis === 'bentuk').map(hitungBagian), fokus: item.id, semua: lihatSemua(), sorot, maju: layar === 'rajut' && !beres(item) ? kini() : null, kidal: S.kidal });
  if (main) tiga?.main(main.t);
  const lihat = layar === 'atur' && !S.lengkap && item.hias === 'tulisan' && P.id + chartUntuk(item)?.sel; if (lihat && lihat !== terlihat && !tenang.matches) tiga?.tengok(); terlihat = lihat;
  tampilPemutar();
}
let main = null, KEC = [.5, 1, 3, 12, 60]; let kec = 1, ikut = true;
function tampilPemutar() {
  if (!hasil) return; const banyak = P.item.filter(x => x.jenis === 'bentuk').length > 1 || item.n > 1, w = $('pemutar'), L = S.lengkap;
  $('tiga').classList.toggle('main', !!main);
  if (!main) {
    $('cara').hidden = true; tiga?.geser(0);
    w.innerHTML = !L ? '' : `<div class="baris">${banyak ? `<button data-m="semua" aria-pressed="${semua}">Semua bagian</button><button data-m="satu" aria-pressed="${!semua}">${esc(item.nama)} saja</button>` : ''}<button data-m="mulai" ${tiga ? '' : 'disabled'}>Animasi tusukan</button><button data-m="pas" ${tiga ? '' : 'disabled'}>Paskan</button></div><p>${sorot ? `Putaran ${sorot} menyala. Ketuk di luar benda untuk melepas.` : 'Ketuk satu tusukan untuk melihat putarannya.'}</p>`;
    return;
  }
  if (!$('m-geser')) w.innerHTML = `<p id="m-teks"></p><input type="range" id="m-geser" min="0" max="${hasil.tusukan.length - 1}" step="1" aria-label="Posisi tusukan"><div class="baris"><button data-m="mundur">Mundur 1</button><button class="utama" data-m="main" id="m-main"></button><button data-m="maju">Maju 1</button>${L ? `<label>Putaran <input type="number" class="angka" id="m-no" min="1" max="${hasil.h.putaran.length}"></label><label>Cepat <select id="m-kec">${KEC.map((k, i) => `<option value="${i}" ${i === kec ? 'selected' : ''}>${['Pelan', 'Biasa'][i] ?? `${ang(k)} tusukan/detik`}</option>`).join('')}</select></label><button data-m="ikut" id="m-ikut">Putar mengikuti hakpen</button>` : '<button data-m="cepat" id="m-cepat">Percepat</button>'}<button data-m="cara" id="m-cara">Cara menusuk</button><button data-m="tutup">Tutup animasi</button></div>`;
  const i = Math.floor(main.t), t = hasil.tusukan[i], q = hasil.h.putaran[t.no - 1], A = t.asal.map(x => x + 1);
  const ke = t.op === 'mr' ? 'masuk ke magic ring' : t.op === 'ch' ? 'tidak menusuk apa pun' : !A.every(Number.isInteger) ? 'masuk ke lubang jaring' : t.diri ? 'masuk ke baris tali sebelumnya' : `masuk ke ${t.op === 'turun' ? 'helai depan ' : ''}lubang ${A.join(' dan ')} ${t.no > 1 ? `di putaran ${t.no - (t.op === 'turun' ? 2 : 1)}` : 'di rantai awal'}`;
  $('m-teks').textContent = `Putaran ${t.no}, tusukan ${t.k + 1} dari ${q.n}: ${{ mr: 'sc', turun: 'dc turun' }[t.op] ?? t.op}, ${ke}`;
  $('m-geser').max = hasil.tusukan.length - 1; $('m-geser').value = i; $('m-main').textContent = main.jalan ? 'Jeda' : 'Putar'; $('m-ikut')?.setAttribute('aria-pressed', ikut); $('m-cepat')?.setAttribute('aria-pressed', kec > 1); $('m-cara').hidden = caraBuka;
  if ($('m-no') && document.activeElement !== $('m-no')) $('m-no').value = t.no;
  lukisCara();
}
// Kotak "cara menusuk" di pojok panel 3D. Di kecepatan biasa gerakannya sejalan dengan rajutan 3D.
let caraBuka = true;
function gerakKini() {
  const T = hasil.tusukan, i = Math.floor(main.t), t = T[i], lalu = T[i - 1], lanjut = T[i + 1], kedua = t.op === 'inc' && lalu?.op === 'inc' && lalu.no === t.no && lalu.asal[0] === t.asal[0];
  const j = { turun: 'dc', kelopak: 'ch' }[t.op] ?? (t.op === 'sc' && lanjut && lanjut.hex !== t.hex ? 'ganti' : t.op);
  return { j, judul: { turun: 'dc turun', kelopak: 'Kelopak' }[t.op] ?? GERAK[j][0], bagian: potongan(j, t.op === 'inc' ? +kedua : t.k, t.n), warna: [t.hex, lanjut?.hex ?? t.hex] };
}
const selaras = () => caraBuka && KEC[kec] <= 1;
function lukisCara() {
  $('cara').hidden = !caraBuka; tiga?.geser(!caraBuka ? 0 : innerWidth < 900 ? .2 : .13); if (!caraBuka) return;
  const { j, judul, bagian, warna } = gerakKini(), u = main.jalan && !selaras() ? performance.now() / lama(j, bagian) % 1 : main.t % 1;
  $('cara-g').classList.toggle('kidal', S.kidal); const teks = gambarPada($('cara-g'), j, bagian, u, warna);
  if ($('cara-j').textContent !== judul) $('cara-j').textContent = judul; if ($('cara-t').textContent !== teks) $('cara-t').textContent = teks;
}
function mulaiMain(i = 0) {
  if (!tiga) return; sorot = null; main = { t: Math.max(0, i), jalan: false }; if (S.lengkap) semua = false; tampilPanggung();
  if (!tiga.bisaMain()) { hentiMain(); tampilPanggung(); return pesan('Bagian ini terlalu besar untuk dianimasikan di preview.'); }
  if (!tenang.matches) jalankan(true); if (innerWidth < 900) scrollTo({ top: $('tiga').parentElement.parentElement.offsetTop });
}
function hentiMain() { if (!main) return; main = null; tiga?.main(null); tiga?.geser(0); $('cara').hidden = true; $('tiga').classList.remove('main'); $('pemutar').innerHTML = ''; }
function jalankan(v, sampai = null) { // sampai: berhenti setelah tusukan ini
  main.jalan = v; main.sampai = sampai; tampilPemutar(); if (!v || main.detak) return;
  let lalu = null; const m = main; m.detak = true;
  const detak = w => {
    if (main !== m) return; if (!m.jalan) { m.detak = false; return; }
    const g = gerakKini(), laju = selaras() ? KEC[kec] * 1000 / lama(g.j, g.bagian) : KEC[kec], batas = m.sampai ?? hasil.tusukan.length;
    m.t += Math.min(.1, (w - (lalu ?? w)) / 1000) * laju; lalu = w; if (m.t >= batas - .001) { m.t = batas - .001; m.jalan = false; }
    tiga.main(m.t); tampilPemutar(); requestAnimationFrame(detak);
  };
  requestAnimationFrame(detak);
}
function keTusukan(i, putar) {
  i = Math.max(0, Math.min(hasil.tusukan.length - 1, i)); const jalan = putar && !tenang.matches; main.t = jalan ? i : i + (putar ? .999 : .5); tiga.main(main.t); jalankan(jalan, i + 1);
}
$('pemutar').addEventListener('click', e => {
  const m = e.target.closest('button')?.dataset.m; if (!m) return;
  if (m === 'semua' || m === 'satu') { semua = m === 'semua'; tampilPanggung(); }
  if (m === 'mulai') mulaiMain(sorot ? hasil.tusukan.findIndex(t => t.no === sorot) : 0);
  if (m === 'pas') tiga.pas();
  if (m === 'main') { if (!main.jalan && main.t >= hasil.tusukan.length - .01) main.t = 0; jalankan(!main.jalan); }
  if (m === 'mundur') keTusukan(Math.floor(main.t) - 1, true); if (m === 'maju') keTusukan(Math.floor(main.t) + 1, true);
  if (m === 'cepat') { kec = kec > 1 ? 1 : 2; tampilPemutar(); }
  if (m === 'ikut') { ikut = !ikut; tiga.ikuti(ikut); tampilPemutar(); }
  if (m === 'tutup') { hentiMain(); tampilPanggung(); }
  if (m === 'cara') { caraBuka = true; tampilPemutar(); }
});
$('cara').addEventListener('click', e => { if (e.target.dataset.m === 'cara') { caraBuka = false; tampilPemutar(); $('m-cara').focus(); } });
$('pemutar').addEventListener('input', e => { if (e.target.id === 'm-geser') keTusukan(+e.target.value); if (e.target.id === 'm-kec') kec = +e.target.value; });
$('pemutar').addEventListener('change', e => { if (e.target.id === 'm-no') { const no = Math.max(1, Math.min(hasil.h.putaran.length, Math.round(+e.target.value) || 1)); e.target.value = no; keTusukan(hasil.tusukan.findIndex(t => t.no === no)); } });

// ---------- Chart ----------
const ALAT = { kuas: 'Kuas', isi: 'Isi area', hapus: 'Hapus', geser: 'Geser' };
function tampilAlat() {
  const pakai = S.lengkap && layar === 'atur'; $('alat').hidden = $('palet').hidden = !pakai; $('chart').style.touchAction = !pakai || alat === 'geser' ? 'auto' : 'none'; if (!pakai) return;
  $('alat').innerHTML = Object.entries(ALAT).map(([k, v]) => `<button data-alat="${k}" aria-pressed="${alat === k}">${v}</button>`).join('') + '<button data-c="cermin">Cermin</button><button data-c="kecil">Perkecil</button><button data-c="besar">Perbesar</button>';
  $('palet').innerHTML = item.pal.map((w, i) => `<button class="w" data-w="${i}" style="background:${w}" aria-pressed="${i === tinta}" aria-label="Warna ${i + 1}${i ? '' : ', dasar'}"></button>`).join('') + (item.pal.length < 36 ? '<button data-c="warna">Tambah warna</button>' : '') + `<label class="warna" style="margin:0">Ganti warna ini <input type="color" id="c-warna" value="${item.pal[tinta]}"></label>`;
}
const TEPI = 34; let barisTerlihat = null; let sel = { w: 0, h: 0 };
function lukisChart() {
  const c = $('chart'), ruang = $('gulung').clientWidth || 320, pas = (ruang - TEPI * 2) / item.w, w = (pas >= 5.5 ? pas : 9) * zum, h = w * P.tus / P.bar, r = Math.min(devicePixelRatio || 1, 2);
  const kecil = Math.min(w, 26 * zum); sel = { w: kecil, h: kecil * h / w }; const W = item.w * sel.w + TEPI * 2, H = item.h * sel.h + 24, k = Math.min(r, 8000 / Math.max(W, H));
  c.width = W * k; c.height = H * k; c.style.width = W + 'px'; c.style.height = H + 'px';
  const x = c.getContext('2d'), gaya = getComputedStyle(document.body), tinta = gaya.color, latar = gaya.backgroundColor; x.scale(k, k); x.fillStyle = latar; x.fillRect(0, 0, W, H);
  const pilih = layar === 'rajut' ? sorot ?? Math.min(item.h, kini() + 1) : null;
  for (let j = 0; j < item.h; j++) { x.globalAlpha = pilih && pilih !== item.h - j ? .35 : 1; for (let i = 0; i < item.w; i++) { x.fillStyle = item.pal[parseInt(item.sel[j * item.w + i], 36)]; x.fillRect(TEPI + i * sel.w, j * sel.h, sel.w + .5, sel.h + .5); } }
  x.globalAlpha = 1; x.strokeStyle = '#0006'; const dx = item.w * sel.w, dy = item.h * sel.h;
  for (let i = 0; i <= item.w; i++) { const p = (item.w - i) % 10 === 0; if (!p && sel.w < 5) continue; x.lineWidth = p ? 1.4 : .5; x.beginPath(); x.moveTo(TEPI + i * sel.w, 0); x.lineTo(TEPI + i * sel.w, dy); x.stroke(); }
  for (let j = 0; j <= item.h; j++) { const p = (item.h - j) % 10 === 0; if (!p && sel.h < 5) continue; x.lineWidth = p ? 1.4 : .5; x.beginPath(); x.moveTo(TEPI, j * sel.h); x.lineTo(TEPI + dx, j * sel.h); x.stroke(); }
  x.fillStyle = tinta; x.font = '800 13px Archivo, sans-serif'; x.textBaseline = 'middle';
  const loncat = sel.h >= 13 ? 1 : 5;
  for (let no = 1; no <= item.h; no++) { if (no !== 1 && no % loncat && no !== pilih) continue; const kanan = (item.mode === 'putar' || no % 2 === 1) !== S.kidal; x.textAlign = kanan ? 'left' : 'right'; x.fillText(no, kanan ? TEPI + dx + 6 : TEPI - 6, (item.h - no + .5) * sel.h); }
  x.textAlign = 'center'; for (let i = 5; i <= item.w; i += sel.w * 5 >= 26 ? 5 : 10) x.fillText(i, TEPI + (S.kidal ? i - .5 : item.w - i + .5) * sel.w, dy + 13);
  if (pilih && pilih !== barisTerlihat) $('gulung').scrollTop = (item.h - pilih) * sel.h - $('gulung').clientHeight / 2;
  barisTerlihat = pilih;
  if (pilih) { x.strokeStyle = tinta; x.lineWidth = 2.5; x.strokeRect(TEPI, (item.h - pilih) * sel.h, dx, sel.h); }
}
let lukisan = null;
const kotak = e => { const k = $('chart').getBoundingClientRect(); return [Math.floor((e.clientX - k.left - TEPI) / sel.w), Math.floor((e.clientY - k.top) / sel.h)]; };
function coret(e) {
  const [x, y] = kotak(e), [a, b] = lukisan ?? [x, y], n = Math.max(1, Math.abs(x - a), Math.abs(y - b)), v = alat === 'hapus' ? 0 : tinta;
  for (let i = 0; i <= n; i++) { const p = Math.round(a + (x - a) * i / n), q = Math.round(b + (y - b) * i / n); if (p >= 0 && q >= 0 && p < item.w && q < item.h) K.cat(item, p, q, v); }
  lukisan = [x, y]; minta();
}
let antre = 0; const minta = () => { antre ||= requestAnimationFrame(() => { antre = 0; if (item.jenis === 'gambar' && layar !== 'awal') lukisChart(); }); };
$('chart').addEventListener('pointerdown', e => {
  const [x, y] = kotak(e); if (x < 0 || y < 0 || x >= item.w || y >= item.h || e.button) return;
  if (layar === 'rajut') return void (S.lengkap && pilihPutaran(item.h - y === sorot ? null : item.h - y));
  if (!S.lengkap) return;
  if (alat === 'geser') return;
  catat(); if (alat === 'isi') { K.isiArea(item, x, y, tinta); minta(); simpan(); return; }
  $('chart').setPointerCapture(e.pointerId); coret(e);
});
$('chart').addEventListener('pointermove', e => { if (lukisan) coret(e); });
for (const t of ['pointerup', 'pointercancel']) $('chart').addEventListener(t, () => { if (lukisan) { lukisan = null; simpan(); } });
$('kanvas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const { alat: a, w, c } = b.dataset;
  if (a) alat = a; if (w) { tinta = +w; if (alat === 'hapus' || alat === 'geser') alat = 'kuas'; }
  if (c === 'cermin') { catat(); K.cermin(item); simpan(); }
  if (c === 'besar') zum = Math.min(6, zum * 1.4); if (c === 'kecil') zum = Math.max(.3, zum / 1.4);
  if (c === 'warna') { catat(); item.pal.push('#1fa7a0'); tinta = item.pal.length - 1; simpan(); }
  tampilAlat(); lukisChart();
});
$('palet').addEventListener('input', e => { if (e.target.id !== 'c-warna') return; catat('pal' + tinta); item.pal[tinta] = e.target.value; $('palet').querySelector(`[data-w="${tinta}"]`).style.background = e.target.value; lukisChart(); simpan(); });
new ResizeObserver(() => { if (item?.jenis === 'gambar' && layar !== 'awal') minta(); }).observe($('gulung').parentElement);
// ---------- Arti istilah + tampilan dekat gerakan hakpen ----------
const ISTILAH = {
  mr: 'Lingkaran benang yang bisa ditarik sampai menutup. Dipakai untuk memulai benda bulat tanpa lubang di tengah.',
  sc: 'Single crochet, tusuk tunggal. Tusukan paling dasar, di sini disebut tusuk biasa.',
  inc: 'Increase, menambah. 2 tusukan dimasukkan ke satu lubang supaya rajutan melebar.',
  dec: 'Decrease, mengurangi. 2 lubang digabung jadi 1 tusukan supaya rajutan mengecil.',
  puff: 'Tonjolan empuk dari beberapa lilitan di satu lubang. Ini cara yang umum, jumlah lilitannya bisa beda tiap perajut.',
  ganti: 'Mengganti warna benang tanpa bekas di tempat yang salah.',
  ch: 'Chain, rantai. Lilitkan benang ke hakpen, lalu tarik lewat lingkaran yang ada di hakpen.',
  slst: 'Slip stitch. Tusuk ke lubang, lilitkan benang, lalu tarik langsung lewat semua lingkaran di hakpen.',
  dc: 'Double crochet, tusukan panjang. Tingginya sekitar 2 kali tusuk biasa.',
  turun: 'Tusukan panjang (dc) yang masuk ke rajutan di bawahnya, jadi menutup warna di antaranya. Di tumbler: helai depan, 2 putaran di bawah. Di lembaran: tusukan yang tadi dilewati, di depan rantainya.',
  blo: 'Back loop only. Tiap lubang punya 2 helai, tusuk helai belakangnya saja. Helai depannya dibiarkan untuk dc turun.',
  hdc: 'Half double crochet. Lilit benang dulu, tusuk, lilit, tarik keluar (3 lingkaran), lilit lagi, tarik lewat 3 lingkaran.',
};
const NAMA_ISTILAH = { turun: 'dc turun (tusukan panjang turun)', blo: 'BLO (helai belakang)', slst: 'sl st (tusuk selip)', hdc: 'hdc (setengah ganda)' };
const gerak = buatGerak($('gerak'), i => { [...$('langkah').children].forEach((l, k) => l.toggleAttribute('aria-current', k === i)); });
function bukaIstilah(i) {
  const j = { turun: 'dc', blo: 'sc' }[i] ?? i; gerak.main(false); const ada = Object.hasOwn(GERAK, j); $('jd').textContent = NAMA_ISTILAH[i] ?? GERAK[j][0]; $('arti').textContent = ISTILAH[i]; $('peraga').hidden = !ada;
  $('langkah').innerHTML = ada ? GERAK[j][2].map((l, i) => `<li data-l="${i}">${l[0]}</li>`).join('') : '';
  $('jenis').innerHTML = Object.entries(GERAK).filter(([k]) => k !== j).map(([k, v]) => `<button data-j="${k}">${v[0]}</button>`).join('');
  if (ada) { const u = [...new Set(hasil?.h.putaran.map(q => q.hex) ?? [])], A = u.find(x => x !== '#141414') ?? '#ff9ec4'; gerak.warna(A, u.find(x => x !== A) ?? '#1fa7a0'); $('gerak').classList.toggle('kidal', S.kidal); gerak.pilih(j); mainGerak(!tenang.matches); }
  if (!$('dekat').open) $('dekat').showModal(); $('dekat').scrollTop = 0;
}
const teksGerak = () => { $('g-main').textContent = gerak.jalan ? 'Jeda' : 'Putar'; };
function mainGerak(v) { gerak.main(v); teksGerak(); }
$('jenis').onclick = e => { const j = e.target.closest('button')?.dataset.j; if (j) bukaIstilah(j); };
$('langkah').onclick = e => { const l = e.target.closest('li'); if (l) { gerak.ke(+l.dataset.l); teksGerak(); } };
$('g-main').onclick = () => mainGerak(!gerak.jalan);
$('g-maju').onclick = () => { gerak.ke(gerak.langkah + 1); teksGerak(); }; $('g-mundur').onclick = () => { gerak.ke(gerak.langkah - 1); teksGerak(); };
$('dekat').addEventListener('close', () => gerak.main(false));
$('dekat').addEventListener('click', e => { if (e.target === $('dekat') || 'tutup' in e.target.dataset) $('dekat').close(); });

// ---------- Menu dan cadangan ----------
function dialog(html) { $('dialog').innerHTML = html; if (!$('dialog').open) $('dialog').showModal(); }
const tutup = () => $('dialog').close();
$('menu').onclick = () => dialog(`<h2>Menu</h2>${P ? `<label class="f" style="margin-bottom:12px">Nama proyek<input id="d-nama" maxlength="60" value="${esc(P.nama)}"></label>` : ''}<label class="cek"><input type="checkbox" id="d-kidal" ${S.kidal ? 'checked' : ''}>Saya kidal (arah rajut dan animasi dicerminkan)</label>
  <h3>Pindah perangkat</h3><p class="kecil">Kode ini berisi semua proyek. Kirim ke diri sendiri, lalu tempel di perangkat lain.</p><div class="tombol" style="margin-bottom:14px"><button data-d="ekspor" ${S.proyek.length ? '' : 'disabled'}>Salin kode cadangan</button></div>
  <label class="f">Tempel kode cadangan<textarea id="d-kode" rows="3"></textarea></label><div class="tombol" style="margin-top:10px"><button data-d="impor">Pulihkan</button></div>
  ${P ? `<h3>Hapus</h3><div class="tombol"><button data-d="hapus">Hapus proyek ${esc(P.nama)}</button></div>` : ''}<div class="tombol" style="margin-top:24px"><button data-tutup class="utama">Selesai</button></div>`);
$('dialog').addEventListener('change', e => {
  if (e.target.id === 'd-nama') { P.nama = e.target.value.trim() || 'Proyek'; if (layar === 'awal') tampilAwal(); else tampilPanel(); simpan(); }
  if (e.target.id === 'd-kidal') { S.kidal = e.target.checked; if (layar === 'awal') simpan(); else semuaTampilan(); }
});
$('dialog').addEventListener('click', async e => {
  if (e.target === $('dialog')) return tutup(); const b = e.target.closest('button'); if (!b) return; const { d } = b.dataset;
  if ('tutup' in b.dataset) return tutup();
  if (d === 'ekspor') { const kode = await kemas(S.proyek); tutup(); salin(kode); }
  if (d === 'impor') {
    try { const a = (await bongkar($('d-kode').value)).map(p => ({ ...K.rapikanProyek(p), id: K.idBaru() })); if (!a.length) throw 0; S.proyek.push(...a); tutup(); P = null; item = null; S.aktif = a[0].id; P = a[0]; pindah('awal'); pesan(`${a.length} proyek dipulihkan.`); }
    catch { pesan('Kode itu tidak lengkap atau bukan dari sini.'); }
  }
  if (d === 'hapus') { if (b.dataset.yakin) { S.proyek.splice(S.proyek.indexOf(P), 1); tutup(); P = S.proyek.at(-1) ?? null; S.aktif = P?.id ?? null; item = null; pindah('awal'); } else { b.dataset.yakin = 1; b.classList.add('utama'); b.textContent = 'Tekan sekali lagi. Ini tidak bisa dibatalkan.'; } }
});
const AWALAN = 'JJC1.';
const alir = (data, t) => new Response(new Blob([data]).stream().pipeThrough(t));
async function kemas(d) { const b = new Uint8Array(await alir(JSON.stringify(d), new CompressionStream('gzip')).arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x); return AWALAN + btoa(s); }
async function bongkar(k) { k = k.replace(/\s/g, ''); if (!k.startsWith(AWALAN) || k.length > 4e6) throw 0; const d = JSON.parse(await alir(Uint8Array.from(atob(k.slice(AWALAN.length)), c => c.charCodeAt(0)), new DecompressionStream('gzip')).text()); if (!Array.isArray(d)) throw 0; return d.slice(0, 200); }
// ---------- Mulai ----------
P = S.proyek.find(p => p.id === S.aktif) ?? S.proyek.at(-1) ?? null; tampilAtas(); tampilAwal();
import('./tiga.js').then(m => {
  tiga = m.buatPreview($('tiga'), (id, no) => {
    if (!S.lengkap) return;
    if (id && id !== item.id) pilihItem(P.item.find(i => i.id === id));
    if (no) layar = 'rajut'; tampilAtas(); pilihPutaran(no);
    if (no) $('b-' + no)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { tiga.warnai(); if (item && !hasil) lukisChart(); });
  if (layar === 'rajut') tampilPanel(); tampilPanggung();
}).catch(e => { console.error(e); $('gagal3d').hidden = false; });

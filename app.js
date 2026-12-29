import * as K from './pola.js';
import { CONTOH, buatContoh, gambarMotif } from './contoh.js';
import { GERAK, buatGerak, potongan, lama, gambarPada } from './gerak.js';
import * as M from './mozaik.js';
import * as L from './lembar.js';
import * as G from './kardigan.js';
import { CORAK, muatCorak, polaJaring, ukuranJaring } from './jaring.js';
import { cetak, gambarJala, gambarPetak, gambarDiagram, gambarSimbol, gambarSusunan, gelapkan, pangkas, siapkanHuruf } from './cetak.js';
import { buatRak, rapikanRak, gabungRak, sapu } from './motif.js';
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
let pandang = '3d', tampak = 'jadi', sunting = null, alatKosong = 'kosong', tempelKini = null, tintaKosong = false; // lembaran: tampilan, dan apa yang sedang diubah di gambar ('kosong' atau 'tempel')
let mundur = [], maju = [], catatTerakhir = '', catatWaktu = 0;

function muat() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI));
    const proyek = d.proyek.flatMap(p => { try { return [K.rapikanProyek(p)]; } catch { return []; } });
    return { proyek, aktif: d.aktif, kidal: !!d.kidal, lengkap: !!d.lengkap, motif: rapikanRak(d.motif) };
  } catch { return { proyek: [], aktif: null, kidal: false, lengkap: false, motif: [] }; } // belum ada data, atau rusak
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
function pesan(t, lama = 3200) { const p = $('pesan'); p.hidePopover?.(); p.textContent = t; p.showPopover?.(); clearTimeout(jamPesan); jamPesan = setTimeout(() => { p.textContent = ''; p.hidePopover?.(); }, lama); } // popover: tampil di atas jendela dialog juga

// ---------- Layar: awal, atur, rajut ----------
const daftarRajut = () => { const m = K.chartMotif(P); return P.item.filter(i => !m.has(i.id)); };
const itemUtama = () => daftarRajut()[0] ?? P.item[0];
function buka(p, ke) { P = p; S.aktif = p.id; mundur = []; maju = []; semua = true; hentiMain(); item = null; pindah(ke); }
function pindah(ke) {
  hentiMain(); sorot = null; layar = ke; aturTampilan();
  if (ke === 'awal') { tampilAtas(); tampilAwal(); }
  else {
    if (!item || !P.item.includes(item)) item = itemUtama();
    if (!S.lengkap) { if (ke === 'atur') item = itemUtama(); else if (!daftarRajut().includes(item) || beres(item)) item = daftarRajut().find(i => !beres(i)) ?? itemUtama(); }
    semuaTampilan();
  }
  scrollTo(0, 0); simpan();
}
function pilihItem(i) { hentiMain(); if (i.id !== item?.id) aturTampilan(); item = i; sorot = null; tinta = 1; zum = 1; if (i.tulis) tulisan = { ...i.tulis }; semuaTampilan(); }
const aturTampilan = () => { pandang = layar === 'rajut' ? 'kotak' : '3d'; tampak = layar === 'rajut' ? 'buka' : 'jadi'; sunting = tempelKini = null; };
function semuaTampilan() { tampilAtas(); hitung(); tampilPanel(); tampilPanggung(); simpan(); }

const chartUntuk = p => p.motif && P.item.find(x => x.id === p.motif.id && x.jenis === 'gambar');
const cache = new WeakMap();
function hitungBagian(p) {
  const c = chartUntuk(p), kunci = JSON.stringify([p, c, P.tus, P.bar, S.kidal]), a = cache.get(p);
  if (a?.kunci === kunci) return a;
  const h = K.hitungBentuk(p, P, c, S.kidal), b = { p, h, tusukan: K.urutkanTusukan(h), kunci }; cache.set(p, b); return b;
}
const jejak = new WeakMap(); // hitungan lembaran, dipakai lagi selama isinya sama
function lembaran(c, cara) {
  const kunci = JSON.stringify([c, P.tus, P.bar, S.kidal]); let a = jejak.get(c); if (a?.kunci !== kunci) jejak.set(c, a = { kunci });
  return a[cara] ??= cara === 'jumlah' ? L.jumlahLangkah(c) : cara === 'kupluk' ? L.hitungKupluk(c, P) : cara === 'lepas' ? { ya: L.terlepas(c) } : L.hitungLembar(c, P, S.kidal);
}
const bisa3d = i => i.jenis === 'bentuk' || i.mode === 'datar';
const rajutan = () => hasil ?? (bisa3d(item) ? lembaran(item, 'datar') : null); // yang diputar di animasi
function hitung() { hasil = item.jenis === 'bentuk' ? hitungBagian(item) : null; }
function berubah({ panel = false } = {}) { hitung(); if (panel) tampilPanel(); else tampilInfo(); tampilPanggung(); simpan(); }

function tampilAtas() {
  const kerja = layar !== 'awal'; $('awal').hidden = kerja; $('kerja').hidden = !kerja;
  document.body.className = `${S.lengkap ? 'lengkap' : 'mudah'} ${layar}`;
  for (const b of $('tangga').children) { b.toggleAttribute('aria-current', b.dataset.l === layar); b.disabled = b.dataset.l !== 'awal' && !P; }
  $('urung').hidden = $('ulangi').hidden = layar !== 'atur'; $('ulangi').hidden ||= !S.lengkap; $('urung').disabled = !mundur.length; $('ulangi').disabled = !maju.length;
  $('lengkap').setAttribute('aria-pressed', S.lengkap);
  if (!kerja) return;
  const d = S.lengkap ? P.item : layar === 'rajut' ? daftarRajut() : []; $('bagian').hidden = d.length < 2;
  $('bagian').innerHTML = d.map(i => `<button data-item="${esc(i.id)}" class="${beres(i) ? 'beres' : ''}" aria-pressed="${i === item}">${esc(i.nama)}${i.n > 1 ? ' ×2' : ''}</button>`).join('');
}
const ukurAtas = new ResizeObserver(() => document.documentElement.style.setProperty('--tinggi-atas', `${$('atas').offsetHeight + $('bagian').offsetHeight}px`)); for (const id of ['atas', 'bagian']) ukurAtas.observe($(id));

function kemajuan(p) { const L = P; P = p; const d = daftarRajut(), n = d.reduce((s, i) => s + progres(i), 0), t = d.reduce((s, i) => s + total(i), 0); P = L; return Math.floor(n / t * 100); }
const LATAR = { lembaran: '#ffb27a', tumbler: '#ff9ecb', jaring: '#ffffff', keychain: '#8fd8ff', buaya: '#ffe45c', beruang: '#c9b6ff', dasi: '#9cf0b8', kupluk: '#ffd9b8', kardigan: '#ffffff' };
function tampilAwal() {
  const p = S.proyek.find(x => x.id === S.aktif) ?? S.proyek.at(-1), lain = S.proyek.filter(x => x !== p).reverse();
  const status = x => { const k = kemajuan(x); return k >= 100 ? 'Selesai' : k ? `Sudah ${k}%` : 'Belum mulai dirajut'; };
  $('awal').innerHTML = `<h1>Mau bikin apa?</h1>
  ${p ? `<button class="lanjut" data-buka="${esc(p.id)}">${Object.hasOwn(CONTOH, p.asal ?? '') ? `<img src="gambar/${p.asal}.webp" alt="" width="84" height="84">` : ''}<span><b>Lanjutkan ${esc(p.nama)}</b>${status(p)}</span></button>` : ''}
  <div class="kartu">${Object.entries(CONTOH).map(([k, [n, d]]) => `<button data-contoh="${k}"><span class="gbr" style="background:${LATAR[k]}"><img src="gambar/${k}.webp" alt="" width="400" height="400"></span><span class="ket"><b>${n}</b>${d}</span></button>`).join('')}</div>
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
  const b = e.target.closest('button'); if (b) pilihItem(P.item.find(i => i.id === b.dataset.item));
};
const pilihBagian = () => dialog(`<h2>Tambah bagian</h2><p>Bagian baru masuk ke proyek ini, di samping bagian yang sudah ada.</p><div class="dua"><button data-d="tambah" data-jenis="bentuk"><b>Bentuk 3D</b>Bola, tabung, atau kerucut yang dirajut memutar. Contoh: telinga boneka.</button><button data-d="tambah" data-jenis="gambar"><b>Lembaran</b>Gambar kotak-kotak yang dirajut datar. Contoh: saku atau syal.</button></div><div class="tombol" style="margin-top:20px"><button data-tutup>Batal</button></div>`);
function tambahBagian(jenis) {
  catat(); const baru = jenis === 'bentuk' ? K.rapikanBentuk({ nama: 'Bagian ' + (P.item.length + 1), tipe: 'bola', w: 6, h: 6 }) : K.chartKosong('Gambar ' + (P.item.length + 1), 24, 24, ['#ffffff', '#d61f7c', '#141414']);
  P.item.push(baru); layar = 'atur'; pilihItem(baru); $('bagian').scrollLeft = 1e5; pesan(`${baru.nama} ditambahkan.`);
}

// ---------- Panel ----------
const f = (label, k, v, a = '', ket = '') => `<label class="f">${label}<input type="number" inputmode="decimal" id="f-${k}" data-k="${k}" value="${Math.round(v * 100) / 100}" ${a}>${ket ? `<small>${ket}</small>` : ''}</label>`;
const cek = (label, k, v) => `<label class="cek"><input type="checkbox" id="f-${k}" data-k="${k}" ${v ? 'checked' : ''}>${label}</label>`;
const nama = () => `<label class="f" style="margin-bottom:14px">Nama<input id="f-nama" data-k="nama" maxlength="60" value="${esc(item.nama)}"></label>`;
const sampel = () => `<details><summary>Sampel rajutan: ${ang(P.tus)} tusukan × ${ang(P.bar)} baris per 10 cm</summary><p class="kecil">Rajut kotak kecil pakai benang dan hakpen yang akan dipakai, lalu hitung. Ukuran pola hanya setepat angka ini. Berlaku untuk seluruh proyek.</p><div class="grid">${f('Tusukan per 10 cm', 'P.tus', P.tus, 'min="5" max="80" step=".5"')}${f('Baris per 10 cm', 'P.bar', P.bar, 'min="5" max="80" step=".5"')}</div></details>`;
const aksi = () => `<div class="tombol" style="margin-top:18px"><button data-a="tambah">Tambah bagian</button><button data-a="gandakan">Gandakan bagian ini</button><button data-a="hapus" ${P.item.length < 2 ? 'disabled' : ''}>Hapus bagian ini</button></div>`;
const pilihFont = (data, aktif) => Object.entries(FONT).map(([k, v]) => `<button type="button" data-${data}="${k}" aria-pressed="${k === aktif}" style="${v.keluarga ? `font:${v.css} 19px '${v.keluarga}',Archivo,sans-serif` : ''}">${v.nama}</button>`).join('');

function tampilPanel() {
  $('panel').innerHTML = layar === 'rajut' ? (S.lengkap ? panelRajutLengkap() : panelRajut()) : !S.lengkap ? panelMudah() : kardigan(item) ? nama() + panelKardigan() + `<h3>Warna</h3>${warna2()}<div id="info" class="catatan" style="margin-top:20px"></div>` + sampel() + aksi() : ['tetap', 'jaring', 'daun'].includes(item.tipe) ? panelTetap() : item.jenis === 'bentuk' ? panelBentuk() : panelGambar();
  siapJala(); tampilInfo(); if ($('siluet')) lukisSiluet();
  if ($('tulis')) contohHuruf(); if ($('tulis') || $('mt')) siapkanFont().catch(() => {});
}
const BENANG = { tipis: ['Tipis', 'hakpen 2 mm', 30, 33], sedang: ['Sedang', 'hakpen 3 mm', 24, 26], tebal: ['Tebal', 'hakpen 5 mm', 16, 18], kaos: ['Kaos', 'hakpen 9 mm', 8, 9] };
const LUBANG = { 1: 'Rapat', 2: 'Sedang', 3: 'Renggang' }, UKURAN = ['Kecil', 'Sedang', 'Besar'];
const tekan = (data, pilihan, aktif) => Object.entries(pilihan).map(([k, v]) => `<button type="button" data-${data}="${k}" aria-pressed="${k === String(aktif)}">${v}</button>`).join('');
const panelJaring = i => `<h3>Lubang jaring</h3><div class="tiga" role="group" aria-label="Lubang jaring">${tekan('lubang', LUBANG, i.lubang)}</div><div class="grid" style="margin-top:16px">${f('Panjang tali (cm)', 'tali', i.tali, 'min="0" max="150" step="1"', '0 = tanpa tali')}</div>${panelCorak(i)}`;
// Pola jaring: tiap kotak satu lubang, dilihat dari depan. Putaran genap digambar geser setengah kotak, seperti jaringnya.
let jalaGeser = false;
const polaKini = i => { const { m, J } = ukuranJaring(i, P); return polaJaring(i, m, J); };
function panelCorak(i) {
  const { m, J } = ukuranJaring(i, P), k = i.corak, hex = i.warna[0].hex, pilihan = Object.keys(CORAK).filter(x => muatCorak(x, m, J)), besar = m * J > 2500;
  return `<h3>Pola</h3><div class="pilihan" role="group" aria-label="Pola jaring">${pilihan.map(x => `<button type="button" class="pilihmotif" data-corak="${x}" aria-pressed="${x === k}"><img class="motif halus" alt="" src="${gambarJala(polaJaring({ corak: x }, Math.min(m, 9), Math.min(J, 8)), hex, 0)}">${CORAK[x]}</button>`).join('')}<button type="button" data-corak="sendiri" aria-pressed="${k === 'sendiri'}">Bikin sendiri</button></div>
  ${k !== 'sendiri' ? '' : `<div class="catatan"><p class="kecil">${besar ? `Jaringnya ${m} lubang keliling dan ${J} ke atas, terlalu banyak untuk digambar di sini. Pilih lubang yang lebih renggang atau benang yang lebih tebal.` : `Ketuk lubang yang mau ditutup, ketuk lagi untuk membuka. Jaringnya ${m} lubang keliling dan ${J} ke atas. Mau lebih detail? Rapatkan lubangnya atau pakai benang yang lebih tipis.`}</p>${besar ? '' : `<div class="tombol" id="jala-alat" role="group" aria-label="Alat" hidden><button data-jg="0" aria-pressed="${!jalaGeser}">Gambar</button><button data-jg="1" aria-pressed="${jalaGeser}">Geser</button></div><div class="wadahjala"><div id="jala" class="jala" role="group" aria-label="Lubang jaring" style="--k:${m};--w:${hex}">${kotakJala(i)}</div></div>`}<div class="tombol" style="margin-top:12px"><button data-a="kosongjala">Kosongkan</button></div></div>`}`;
}
const labelJala = (r, v, isi) => `Putaran jaring ${r + 1}, lubang ${v + 1}, ${isi ? 'tertutup' : 'terbuka'}`;
function kotakJala(i) {
  const { w, h, sel } = polaKini(i); let s = '';
  for (let r = h - 1; r >= 0; r--) { s += `<div class="${r % 2 ? 'ganjil' : ''}">`; for (let v = 0; v < w; v++) { const isi = sel[(h - 1 - r) * w + v] === '1'; s += `<button type="button" data-jl="${r},${v}" aria-pressed="${isi}" aria-label="${labelJala(r, v, isi)}"></button>`; } s += '</div>'; }
  return s;
}
function siapJala() { const j = $('jala')?.parentElement; if (!j) return; const muat = j.scrollWidth <= j.clientWidth + 1 && j.scrollHeight <= j.clientHeight + 1; if (muat) jalaGeser = false; $('jala-alat').hidden = muat; $('jala').style.touchAction = jalaGeser ? 'auto' : 'none'; }
let sapuJala = null, ujungJala = null;
function ketukJala(r, v) {
  const u = polaKini(item), q = (u.h - 1 - r) * u.w + v; if (!(r >= 0 && v >= 0 && r < u.h && v < u.w)) return; sapuJala ??= u.sel[q] === '1' ? '0' : '1'; if (u.sel[q] === sapuJala) return;
  item.pola = { ...u, sel: u.sel.slice(0, q) + sapuJala + u.sel.slice(q + 1) }; const b = $('jala').querySelector(`[data-jl="${r},${v}"]`), isi = sapuJala === '1'; b.setAttribute('aria-pressed', isi); b.setAttribute('aria-label', labelJala(r, v, isi)); berubah();
}
$('panel').addEventListener('pointerdown', e => { const u = e.target.dataset?.jl; if (!u || e.button || jalaGeser) return; e.preventDefault(); catat(); sapuJala = null; $('jala').setPointerCapture(e.pointerId); ujungJala = u.split(',').map(Number); ketukJala(...ujungJala); });
$('panel').addEventListener('pointermove', e => { if (sapuJala === null) return; const k = $('jala').getBoundingClientRect(), { w, h } = polaKini(item), s = k.width / (w + .5), r = h - 1 - Math.floor((e.clientY - k.top) / k.height * h), ke = [r, Math.floor((e.clientX - k.left) / s - (r % 2 ? .5 : 0))]; sapu(ujungJala, ke, ketukJala); ujungJala = ke; });
for (const t of ['pointerup', 'pointercancel']) $('panel').addEventListener(t, () => { sapuJala = null; });
const warna2 = () => `<div class="warna2">${K.kelompokWarna(P).map((w, k) => `<label><input type="color" id="mw${k}" data-mw="${k}" value="${w.hex}">${esc(w.nama)}</label>`).join('')}</div>`;
function panelMudah() {
  const ukur = P.item.filter(i => i.jenis === 'bentuk' && i.tipe !== 'tetap'), i = item, c = i.jenis === 'bentuk' && chartUntuk(i), a = 'min="1" max="60" step=".5"';
  const ukuran = i.jenis === 'gambar' ? f(kupluk(i) ? 'Lingkar kepala (cm)' : 'Lebar (cm)', 'S.cw', Math.round(i.w * 100 / P.tus) / 10, `min="3" max="${Math.floor(2000 / P.tus)}" step=".5"`) + f(kupluk(i) ? 'Tinggi (cm)' : 'Panjang (cm)', 'S.ch', Math.round(i.h * 100 / P.bar) / 10, `min="3" max="${Math.floor(4000 / P.bar)}" step=".5"`)
    : ukur.length === 1 ? f('Lebar (cm)', 'S.w', i.w, a) + f('Tinggi (cm)', 'S.h', i.h, a) : ukur.length ? f('Tinggi (cm)', 'S.t', K.tinggiProyek(P), 'min="3" max="60" step=".5"') : '';
  if (kardigan(i)) return `<h2>${esc(P.nama)}</h2>${panelKardigan()}<h3>Warna</h3>${warna2()}<div id="info" class="catatan" style="margin-top:20px"></div><div class="aksi"><button class="utama besar" data-l="rajut">Mulai merajut</button></div>`;
  return `<h2>${esc(P.nama)}</h2>${ukuran ? `<h3>Ukuran</h3><div class="grid">${ukuran}</div>` : ''}
  ${i.tipe === 'jaring' ? panelJaring(i) : ''}${i.asli === 'garis' ? '' : panelLembar()}${panelHias()}${panelTempel()}
  <h3>Warna</h3>${warna2()}
  <h3>Tebal benang</h3><div class="tiga empat" role="group" aria-label="Tebal benang">${Object.entries(BENANG).map(([k, [n, h, t, b]]) => `<button data-benang="${k}" aria-pressed="${P.tus === t && P.bar === b}">${n}<small>${h}</small></button>`).join('')}</div><p class="kecil">Ini perkiraan. Kalau ukurannya harus pas, isi sampel rajutan di Mode lengkap.</p>
  <div id="info" class="catatan"></div><div class="aksi"><button class="utama besar" data-l="rajut">Mulai merajut</button></div>`;
}
// ---------- Lembaran: bagian yang tidak dirajut, dan motif tempelan ----------
const kupluk = i => i.bentuk === 'kupluk' && L.adaKosong(i);
function panelLembar() {
  const i = item; if (i.jenis !== 'gambar' || i.mode !== 'datar') return '';
  if (!L.bisaKosong(i)) return '<h3>Bagian yang tidak dirajut</h3><p class="kecil">Motif mozaik selalu kotak penuh. Pilih motif lain kalau mau ada bagian yang tidak dirajut.</p>';
  return `<h3>Bagian yang tidak dirajut</h3><div class="tombol"><button data-a="kosongi" aria-pressed="${sunting === 'kosong'}">Pilih kotak yang tidak dirajut</button></div>`;
}
function panelTempel() {
  const i = item; if (i.jenis !== 'gambar' || !L.bisaKosong(i)) return '';
  return `<h3>Motif tempelan</h3>${(i.tempel ?? []).map(t => `<div class="tempelan"><b>${esc(t.nama)}</b><label class="cek"><input type="checkbox" data-tp-ulang="${esc(t.id)}" ${t.ulang ? 'checked' : ''}>Ulangi ke samping</label>${t.ulang ? `<label class="cek">Jarak paling sedikit <input type="number" id="f-tp-${esc(t.id)}" data-tp-jarak="${esc(t.id)}" min="0" max="60" value="${t.jarak}"> kotak</label>` : ''}<div class="tombol"><button data-tp-geser="${esc(t.id)}" aria-pressed="${tempelKini === t.id}">Pindahkan</button><button data-tp-hapus="${esc(t.id)}">Hapus</button></div></div>`).join('')}<div class="tombol"><button data-a="tempel">Tempel motif</button>${S.motif.length ? '<button data-a="rak">Atur Motif Saya</button>' : ''}</div>`;
}
const tempelAktif = () => item?.tempel?.find(t => t.id === tempelKini);
function mulaiSunting(apa, id = null) { hentiMain(); sunting = apa; tempelKini = id; if (apa) { pandang = 'kotak'; zum = 1; } else pandang = '3d'; tampilPanel(); tampilPanggung(); if (apa && innerWidth < 900) scrollTo({ top: 0 }); }
function pasangMotif(m) {
  catat(); const c = item, sel = L.samakanWarna(c, m), t = { id: K.idBaru(), nama: m.nama, w: m.w, h: m.h, sel, x: Math.floor((c.w - m.w) / 2), y: Math.floor((c.h - m.h) / 2), ulang: false, jarak: 4 };
  (c.tempel ??= []).push(t); mulaiSunting('tempel', t.id); simpan(); pesan('Ketuk gambar untuk memindahkan motifnya.');
}
function pindahTempel(x, y) { const t = tempelAktif(); if (!t) return; t.x = x; t.y = y; L.batasi(item, t); minta(); }
// ---------- Hiasan tumbler, motif dasi dan lembaran ----------
let ubinBuka = false;
const HIAS = { tulisan: 'Tulisan', mozaik: 'Mozaik', polos: 'Polos' }, ASLI = { garis: 'Garis', hati: 'Hati' };
const punyaHias = i => i.jenis === 'bentuk' ? !!(i.hias && i.mozaik) : i.mode === 'datar';
const teknik = i => i.jenis === 'bentuk' ? i.hias : i.dasar;
const ubinKini = i => i.jenis === 'bentuk' ? i.mozaik : i.ubin?.[i.dasar];
const palUbin = i => { if (i.jenis === 'gambar') return i.pal; const b = hitungBagian(i).h.putaran.find(q => q.tusuk); return [b?.hex ?? i.warna[0].hex, i.mozaik.hex]; }; // warna 1 = putaran mozaik pertama
function panelHias() {
  const i = item; if (!punyaHias(i)) return ''; const t = teknik(i), c = i.jenis === 'bentuk' && chartUntuk(i), u = ubinKini(i), bentuk = i.jenis === 'bentuk';
  const kepala = bentuk ? `<h3>Hiasan</h3><div class="tiga" role="group" aria-label="Hiasan">${tekan('hias', HIAS, t)}</div>` : `<h3>Motif</h3><div class="pilihan" role="group" aria-label="Motif">${tekan('dasar', { ...(i.asli && { [i.asli]: ASLI[i.asli] }), ...(i.bentuk !== 'kupluk' && { mozaik: 'Mozaik' }), sendiri: 'Bikin sendiri', polos: 'Polos' }, t)}</div>`;
  if (t === 'tulisan' && c?.tulis) {
    const U = FONT[c.tulis.font]?.ukuran ?? [7, 14, 21], k = U.reduce((a, v, j) => Math.abs(v - c.tulis.tinggi) < Math.abs(U[a] - c.tulis.tinggi) ? j : a, 0);
    return kepala + `<label class="f" style="margin:14px 0 12px">Tulisan<input id="mt" maxlength="20" autocomplete="off" placeholder="Tanpa tulisan" value="${esc(c.tulis.teks)}"></label><div class="pilihan geser" id="mfont" role="group" aria-label="Font">${pilihFont('mfont', c.tulis.font)}</div><div class="tiga" id="mukur" role="group" aria-label="Ukuran tulisan">${tekan('mukur', { ...UKURAN }, k)}</div>`;
  }
  if (t !== 'mozaik' && t !== 'sendiri') return kepala;
  const moz = t === 'mozaik', siap = moz && Object.keys(M.UBIN).find(k => { const b = M.UBIN[k][1]; return b.w === u.w && b.h === u.h && b.sel === u.sel; }), buka = !moz || ubinBuka || !siap;
  return kepala + (moz ? `<div class="pilihan" role="group" aria-label="Motif mozaik" style="margin-top:14px">${tekan('ubin', Object.fromEntries(Object.entries(M.UBIN).map(([k, [n]]) => [k, n])), buka ? '' : siap)}${S.motif.filter(m => m.jenis === 'mozaik').map(m => rak.tombol(m, 'ms')).join('')}<button data-a="ubin" aria-pressed="${buka}">Bikin motif</button></div>` : S.motif.some(m => m.jenis === 'bebas') ? `<div class="pilihan" role="group" aria-label="Motif Saya" style="margin-top:14px">${S.motif.filter(m => m.jenis === 'bebas').map(m => rak.tombol(m, 'ms')).join('')}</div>` : '')
    + (buka ? `<div class="catatan"><p class="kecil">Ketuk kotaknya. Motif ini diulang otomatis.${moz ? ' Kotak bergaris tidak bisa diketuk, karena kotak di atas atau bawahnya sudah dibalik.' : ''}</p>${moz ? '' : `<div class="tombol tinta" id="tinta" role="group" aria-label="Warna">${i.pal.map((w, k) => `<button type="button" class="w" data-tinta="${k}" style="background:${w}" aria-pressed="${k === tinta}" aria-label="Warna ${k + 1}"></button>`).join('')}${i.pal.length < 8 ? '<button data-a="tinta">+ Warna</button>' : ''}</div>`}<div id="ubin" class="ubin" role="group" aria-label="Kotak motif" style="--k:${u.w}">${kotakUbin()}</div>
    <div class="grid" style="margin:12px 0">${f('Lebar (kotak)', 'U.w', u.w, 'min="2" max="24" step="1"')}${f('Tinggi (kotak)', 'U.h', u.h, `min="2" max="24" step="${moz ? 2 : 1}"`)}</div><div class="tombol"><button data-a="simpanmotif">Simpan motif</button><button data-a="kosong">Kosongkan</button></div></div>` : '') + (S.motif.length && (bentuk || moz) ? '<div class="tombol"><button data-a="rak">Atur Motif Saya</button></div>' : '');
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
let sapuan = null, ujung = null; // nilai yang sedang disapukan jari atau mouse
function ketukKotak(r, x) {
  const u = ubinKini(item), moz = teknik(item) === 'mozaik'; if (!(r >= 0 && x >= 0 && r < u.h && x < u.w) || (moz && !M.bolehBalik(u, r, x))) return;
  const lamaNya = u.sel[(u.h - 1 - r) * u.w + x]; sapuan ??= moz ? (lamaNya === '1' ? '0' : '1') : tinta.toString(36); if (lamaNya === sapuan) return;
  M.ketukUbin(u, r, x, sapuan); pakaiUbin();
}
$('panel').addEventListener('pointerdown', e => { const u = e.target.dataset?.u; if (!u || e.button) return; e.preventDefault(); catat(); sapuan = null; $('ubin').setPointerCapture(e.pointerId); ujung = u.split(',').map(Number); ketukKotak(...ujung); if (sapuan === null) mundur.pop(), tampilAtas(); });
$('panel').addEventListener('pointermove', e => { if (sapuan === null) return; const k = $('ubin').getBoundingClientRect(), u = ubinKini(item); const ke = [u.h - 1 - Math.floor((e.clientY - k.top) / k.height * u.h), Math.floor((e.clientX - k.left) / k.width * u.w)]; sapu(ujung, ke, ketukKotak); ujung = ke; });
for (const t of ['pointerup', 'pointercancel']) $('panel').addEventListener(t, () => { sapuan = null; });
function gantiDasar(d) {
  catat(); const c = item; tinta = Math.min(1, c.pal.length - 1); c.ubin ??= {};
  if (d === 'mozaik') c.ubin.mozaik ??= { ...M.UBIN.zigzag[1] }; if (d === 'sendiri') c.ubin.sendiri ??= { ...M.UBIN_BEBAS };
  while (ASLI[d] && c.pal.length < 3) c.pal.push('#ffffff');
  c.dasar = d; K.ukuranDasar(c, c.w, c.h, gambarMotif); berubah({ panel: true });
}
// ---------- Kardigan ----------
const kardigan = i => i?.tipe === 'granny' || i?.tipe === 'rakit';
let kotakPilih = null, belakang = false; // kotak yang motifnya sedang dipilih: [id bagian, nomor kotak]
const gambarKotak = {};
function gambarMotifKotak(m, warna, leher = null, besar = 0, kecil = false, U = 128) { // gambar kecil satu kotak, dari hitungan tusukan yang sama dengan polanya
  const hex = warna.map(w => w.hex), T = Math.max(G.MOTIF_KOTAK[m].mulai, G.kelompokSisi(besar, kecil)), kunci = [m, leher, T, U, ...hex].join(); if (gambarKotak[kunci]) return gambarKotak[kunci];
  const c = Object.assign(document.createElement('canvas'), { width: U, height: U }), x = c.getContext('2d'), B = G.susunKotak(m, T, U, { leher }); x.translate(U / 2, U / 2); x.scale(1, -1); x.lineCap = 'round';
  for (const b of B) if (b.luar) { x.fillStyle = hex[b.w]; x.beginPath(); b.luar.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); [...b.dalam].reverse().forEach(q => x.lineTo(...q)); x.fill(); }
  for (const b of B) for (const t of b.isi) if (t.op !== 'ch') { for (const [w, l] of [['#0004', t.lb * .72], [hex[t.w], t.lb * .5]]) { x.strokeStyle = w; x.lineWidth = l; x.beginPath(); x.moveTo(...t.b); x.lineTo(...t.a); x.stroke(); } }
  return gambarKotak[kunci] = c.toDataURL();
}
function panelKardigan() {
  const B = P.item.filter(i => i.tipe === 'granny'), W = i => (P.item.find(x => x.tipe === 'granny') ?? i).warna, sk = item.besar, pilih = kotakPilih && B.find(i => i.id === kotakPilih[0]), k = kotakPilih?.[1];
  const petak = B.map(i => `<div class="petak"><b>${esc(i.nama)}</b><div class="susun" style="--k:${i.kotak.length > 2 ? 2 : 1}">${i.kotak.map((m, j) => `<button type="button" data-kt="${esc(i.id)}" data-kn="${j}" aria-pressed="${pilih === i && k === j}" aria-label="${esc(i.nama)}, ${G.namaLetak(i.letak, j)}: ${G.MOTIF_KOTAK[m].nama}"><img alt="" src="${gambarMotifKotak(m, i.warna, !j && i.letak === 'kanan' ? 45 : !j && i.letak === 'kiri' ? 135 : null, i.besar, i.letak[0] === 'l' && j > 1)}"></button>`).join('')}</div></div>`).join('');
  const pilihan = pilih ? `<div class="catatan" id="pilihkotak"><b>${esc(pilih.nama)}, ${G.namaLetak(pilih.letak, k)}</b><div class="pilihan" role="group" aria-label="Motif kotak" style="margin:12px 0 0">${Object.keys(G.MOTIF_KOTAK).filter(m => G.bolehDi(m, pilih.letak, k, pilih.besar)).map(m => `<button type="button" class="pilihmotif" data-km="${m}" aria-pressed="${pilih.kotak[k] === m}"><img class="motif" alt="" src="${gambarMotifKotak(m, pilih.warna)}">${G.MOTIF_KOTAK[m].nama}</button>`).join('')}</div></div>` : '<p class="kecil">Ketuk satu kotak untuk mengganti motifnya.</p>';
  return `<h3>Ukuran</h3><div class="tiga" role="group" aria-label="Ukuran">${G.UKURAN_KARDIGAN.map((u, i) => `<button type="button" data-kb="${i}" aria-pressed="${sk === i}">${u}<small>dada ${Math.round(4 * G.sisiKotak(G.kelompokSisi(i, false)) * 10 / P.tus + 3)} cm</small></button>`).join('')}</div><h3>Motif tiap kotak</h3><div class="petakan">${petak}</div>${pilihan}`;
}
function infoKardigan() {
  const B = P.item.filter(kardigan).map(i => hitungBagian(i).h), r = B.find(h => h.dada); if (!r) return `<b>${ang(hasil.h.jadi.w)} × ${ang(hasil.h.jadi.h)} cm</b>`;
  const m = G.meterBenang(B), nm = K.namaWarna([...m.keys()]), s = ang(r.sisi[0]);
  return `<b>Lingkar dada ${ang(r.dada, 0)} cm, panjang ${ang(r.jadi.h, 0)} cm, lengan ${ang(r.lengan, 0)} cm.</b><br>Benang katun tebal sedang (aran), hakpen 5 mm, 5 kancing 22 sampai 25 mm.<br>Perkiraan benang: ${[...m].map(([h, v]) => `<span class="benang"><i class="titik" style="background:${h}"></i>${esc(nm.get(h))} ${ang(Math.ceil(v / 10) * 10)} m</span>`).join(' ')}<br>Coba 1 kotak dulu. Harusnya jadi ${s} × ${s} cm. Kalau kekecilan pakai hakpen 5,5 mm, kalau kebesaran 4,5 mm.`;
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
  ${panelLembar()}${panelHias()}${panelTempel()}
  <h3>Tulis nama atau inisial</h3><form id="tulis"><div class="grid"><label class="f">Teks<input id="f-tulis" maxlength="30" autocomplete="off" value="${esc(tulisan.teks)}"></label><label class="f">Tinggi (baris)<input type="number" id="f-tinggi" min="5" max="80" value="${tulisan.tinggi}"></label></div>
  <div class="pilihan" id="font" role="group" aria-label="Font">${pilihFont('font', tulisan.font)}</div>
  <div class="catatan"><canvas id="contoh-huruf" role="img" aria-label="Contoh tulisan"></canvas><p id="ket-huruf" class="kecil" style="margin:0"></p></div><button class="utama">Tulis ke gambar</button></form><p class="kecil" style="margin-top:8px">Ketik &lt;3 untuk ♥. Ditulis di tengah pakai warna yang sedang dipilih. Kalau hurufnya terlalu padat, naikkan tingginya. Menulis lagi akan mengganti tulisan terakhir.</p>
  <h3>Ambil dari foto</h3><div class="grid"><label class="f">Jumlah warna<input type="number" id="f-jw" min="2" max="12" value="5"></label><label class="f">Foto<input type="file" id="f-foto" accept="image/*"></label></div><p class="kecil">Lebar tetap ${c.w} tusukan, tinggi mengikuti foto. Foto diproses di perangkat ini, tidak diunggah.</p>
  ${sampel()}${aksi()}`;
}
function tampilInfo() {
  if ($('kw')) { $('kw').textContent = `${item.w} tusukan`; $('kh').textContent = `${item.h} baris`; }
  if (!$('info')) return;
  if (!hasil) { $('info').innerHTML = `<b>${ang(item.w * 10 / P.tus)} × ${ang(item.h * 10 / P.bar)} cm</b><br>${item.w} tusukan, ${item.h} baris.${kupluk(item) ? ` Setelah dijahit, tingginya sekitar ${ang(lembaran(item, 'kupluk').h.jadi.h)} cm.` : ''}${L.adaKosong(item) && lembaran(item, 'lepas').ya ? '<br><b>Ada potongan yang terlepas dari lembarannya.</b> Isi lagi kotak di antaranya, atau rajut terpisah.' : ''}`; return; }
  if (hasil.h.peta) { $('info').innerHTML = infoKardigan(); return; }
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
  const { mw, tpUlang, tpJarak } = el.dataset;
  if (tpUlang || tpJarak) {
    if (!selesai) return; const t = item.tempel.find(x => x.id === (tpUlang ?? tpJarak)); catat();
    if (tpUlang) t.ulang = el.checked; else { const v = Math.round(+el.value); t.jarak = Number.isFinite(v) ? Math.min(60, Math.max(0, v)) : t.jarak; }
    if (t.ulang && !L.letakTempel(item, t).length) pesan('Tidak ada tempat yang cukup di baris itu. Geser motifnya, atau kurangi jaraknya.', 5000);
    return berubah({ panel: true });
  }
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
  if (d.kt) { kotakPilih = kotakPilih?.[0] === d.kt && kotakPilih[1] === +d.kn ? null : [d.kt, +d.kn]; if (kotakPilih) { const { letak } = P.item.find(i => i.id === d.kt); belakang = /belakang/.test(letak + G.namaLetak(letak, +d.kn)); tampilPandang(); tiga?.sisi(belakang); } if (S.lengkap && kotakPilih && item.id !== d.kt) pilihItem(P.item.find(i => i.id === d.kt)); else tampilPanel(); return void $('pilihkotak')?.scrollIntoView({ block: 'nearest' }); }
  if (d.km) { const i = P.item.find(x => x.id === kotakPilih[0]); if (i.kotak[kotakPilih[1]] === d.km) return; catat(); i.kotak[kotakPilih[1]] = d.km; return berubah({ panel: true }); }
  if (d.kb) { if (+d.kb === item.besar) return; catat(); for (const i of P.item.filter(kardigan)) { i.besar = +d.kb; Object.assign(i, G.rapikanKardigan(i, i.tipe)); } return berubah({ panel: true }); }
  if (d.ms) { const m = S.motif.find(x => x.id === d.ms), u = ubinKini(item); catat(); Object.assign(u, { w: m.w, h: m.h, sel: m.jenis === 'mozaik' ? m.sel : L.samakanWarna(item, m) }); if (m.jenis === 'mozaik') ubinBuka = false; if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); return berubah({ panel: true }); }
  if (d.tpGeser) return mulaiSunting(tempelKini === d.tpGeser ? null : 'tempel', tempelKini === d.tpGeser ? null : d.tpGeser);
  if (d.tpHapus) { catat(); item.tempel = item.tempel.filter(t => t.id !== d.tpHapus); if (tempelKini === d.tpHapus) { sunting = tempelKini = null; pandang = '3d'; } return berubah({ panel: true }); }
  if (d.a === 'kosongi') { alatKosong = 'kosong'; return mulaiSunting(sunting === 'kosong' ? null : 'kosong'); }
  if (d.a === 'tempel') return rak.pilih(pasangMotif);
  if (d.a === 'rak') return rak.kelola();
  if (d.a === 'simpanmotif') { const u = ubinKini(item), moz = teknik(item) === 'mozaik'; return rak.namai({ jenis: moz ? 'mozaik' : 'bebas', w: u.w, h: u.h, sel: u.sel, ...(!moz && { pal: [...item.pal] }) }, tampilPanel); }
  if (d.a === 'tambah') return pilihBagian();
  if (d.ubin) { catat(); ubinBuka = false; Object.assign(ubinKini(item), M.UBIN[d.ubin][1]); if (item.jenis === 'gambar') K.ukuranDasar(item, item.w, item.h, gambarMotif); return berubah({ panel: true }); }
  if (d.tinta) { tinta = +d.tinta; return tampilPanel(); }
  if (d.corak) { if (d.corak === item.corak) return; catat(); if (d.corak === 'sendiri' && (item.corak !== 'polos' || !item.pola)) item.pola = polaKini(item); item.corak = d.corak; return berubah({ panel: true }); }
  if (d.jl) { if (!e.detail && !jalaGeser) { catat(); sapuJala = null; ketukJala(...d.jl.split(',').map(Number)); sapuJala = null; } return; } // lewat keyboard
  if (d.jg) { jalaGeser = d.jg === '1'; for (const x of $('jala-alat').children) x.setAttribute('aria-pressed', x === b); return siapJala(); }
  if (d.a === 'kosongjala') { catat(); const u = polaKini(item); item.pola = { ...u, sel: '0'.repeat(u.sel.length) }; return berubah({ panel: true }); }
  if (d.a === 'pdf') return simpanPdf();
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
  if (d.a === 'animasi') { const no = Math.min(jml(), kini() + 1); mulaiMain(rajutan().tusukan.findIndex(t => t.no === no)); }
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
const jml = (i = item) => i.jenis === 'bentuk' ? hitungBagian(i).h.putaran.length : L.adaKosong(i) ? lembaran(i, 'jumlah') : i.h;
const total = i => jml(i) * (i.n || 1);
const progres = (i = item) => Math.min(total(i), P.prog[i.id] || 0);
const beres = i => progres(i) >= total(i);
const salinan = () => Math.min(item.n || 1, Math.floor(progres() / jml()) + 1);
const kini = () => beres(item) ? jml() : progres() % jml(); // putaran yang sudah jadi di salinan ini

function barisPola() {
  if (!hasil) { const nm = K.namaWarna(item.pal); return K.barisChart(item, S.kidal).map(b => ({ no: b.no, baris: b.baris, bagian: b.bagian, isi: b.isi, n: b.n, ket: b.kanan ? '←' : '→', arah: b.arah, urutan: b.urutan, hex: b.hex, warna: b.warna, catatan: b.catatan, deret: b.deret && { isi: b.deret.map(x => ({ ...x, nama: nm.get(x.hex) })), ulang: 1 } })); }
  const nm = K.namaWarna(K.warnaBentuk(hasil.h));
  return hasil.h.putaran.map(q => {
    const w = q.sel && K.deretWarna(q.sel);
    return { no: q.no, judul: q.judul, kepala: q.kepala, ke: q.ke, label: q.label, langkah: q.langkah, isi: K.teksPutaran(q, nm), kalimat: K.kalimatPutaran(q), urutan: K.urutanPutaran(q), n: q.n, hex: q.hex, warna: nm.get(q.hex), dakron: q.no === hasil.h.isi, catatan: q.catatan, sesuai: q.sesuai, cara: hasil.h.cara?.no.includes(q.no) && hasil.h.cara, deret: w?.isi.length > 1 ? { isi: w.isi.map(x => ({ ...x, nama: nm.get(x.hex) })), ulang: w.ulang } : null };
  });
}
const SINGKATAN = { 'dc turun': 'turun', dc: 'dc', BLO: 'blo', sc: 'sc', inc: 'inc', dec: 'dec', puff: 'puff', hdc: 'hdc', ch: 'ch', 'magic ring': 'mr', 'sl st': 'slst', tr: 'tr', dc2tog: 'dc2', dc3tog: 'dc3' };
const ISTILAH_POLA = /\b(dc turun|magic ring|sl st|dc2tog|dc3tog|tr|sc|inc|dec|puff|hdc|dc|ch|BLO)\b/g;
const istilah = t => esc(t).replace(ISTILAH_POLA, m => `<button class="ist" data-ist="${SINGKATAN[m]}">${m}</button>`);
const awalan = () => hasil ? (hasil.h.rantai ? `Awal: rantai ${hasil.h.rantai}, sambung jadi lingkaran.` : '') : K.pembuka(item);
const akhiran = () => hasil ? K.penutup(item, hasil.h) : K.penutupChart(item);
const tempelan = k => (k.dakron ? '<div class="tempel">Mulai isi dakron sekarang, tambah sedikit demi sedikit.</div>' : '') + (k.catatan ? `<div class="tempel">${istilah(k.catatan)}</div>` : '') + (k.cara ? `<div class="tempel">${k.cara.judul}:<ol>${k.cara.langkah.map(x => `<li>${istilah(x)}</li>`).join('')}</ol></div>` : '') + (k.sesuai ? `<p class="kecil">${esc(K.CATATAN_SESUAI)}</p>` : '');
function kartuKini(B) {
  const k = B[kini()], kata = hasil ? 'Putaran' : 'Baris', dua = item.n > 1 ? `, buah ke-${salinan()} dari 2` : '';
  if (!k) {
    const lanjut = daftarRajut().find(i => !beres(i));
    return `<div class="kini"><p class="nomor">${esc(item.nama)} selesai</p><p class="${akhiran().length > 90 ? 'tempel' : 'kalimat'}">${istilah(akhiran())}</p>${lanjut ? `<div class="aksi"><button class="utama besar" data-ke="${esc(lanjut.id)}">Lanjut ke ${esc(lanjut.nama)}</button></div>` : `<div class="tempel">${daftarRajut().length > 1 && item.tipe !== 'rakit' ? 'Semua bagian sudah jadi. Tinggal dijahit, letaknya lihat di preview.' : 'Selamat, sudah jadi!'}</div>`}<div class="baris"><button data-a="mundur">Mundur</button><button data-a="ulang">Rajut lagi dari awal</button></div></div>`;
  }
  return `<div class="kini"><p class="nomor">${k.kepala ? `${esc(k.kepala)}<br>${esc(k.ke)}` : `${kata} ${k.baris ?? k.no} dari ${hasil ? B.length : item.h}${B.at(-1).bagian > 1 ? `, bagian ${k.bagian} dari ${B.at(-1).bagian}` : ''}${dua}${k.arah ? `, dari ${k.arah}` : ''}`}</p><div class="meter"><i style="width:${kini() / B.length * 100}%"></i></div>
  ${k.no === 1 && awalan() ? `<div class="tempel">${istilah(awalan())}</div>` : ''}${k.no === 1 && salinan() > 1 ? '<div class="tempel">Buah pertama selesai. Sekarang buat satu lagi yang sama persis.</div>' : ''}
  ${k.deret ? `<p class="kalimat">${k.deret.isi.some(x => x.op) ? 'Ikuti urutan ini. Angka saja berarti tusuk biasa' : 'Tusuk biasa, ikuti warnanya'}${k.deret.ulang > 1 ? `, ulangi ${k.deret.ulang} kali` : ''}:</p><ol class="deret">${k.deret.isi.map(x => `<li style="${x.hex ? `background:${x.hex};color:${terang(x.hex) ? '#000' : '#fff'}` : ''}">${x.op === 'ch' ? `ch ${x.n}` : x.jadi ? `${x.jadi} di 1 lubang` : x.op ?? x.n}<small>${esc(x.nama ?? 'rantai')}</small></li>`).join('')}</ol>` : k.urutan ? `<ol class="urutan">${k.urutan.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p class="kalimat${k.kepala ? ' panjang' : ''}">${k.kepala ? istilah(k.kalimat) : esc(k.kalimat ?? `Tusuk biasa, ${k.n} tusukan.`)}</p>`}
  ${k.langkah ? tempelan(k) : `<p class="singkat">${k.hex ? `<i class="titik" style="background:${k.hex}"></i>Benang ${esc(k.warna)}. ` : ''}${k.deret ? '' : `Singkatnya: ${istilah(k.isi)}. `}Total ${k.n} tusukan.</p>${tempelan(k)}`}
  <div class="aksi"><button class="utama besar" data-a="maju">Selesai, lanjut</button></div><div class="baris"><button data-a="mundur" ${progres() ? '' : 'disabled'}>Mundur</button>${bisa3d(item) && tiga && !k.langkah ? '<button data-a="animasi">Lihat animasinya</button>' : ''}</div></div>`;
}
const terang = h => parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5, 7), 16) * .11 > 140;
function daftarPola(B) {
  const n = kini(), H = hasil ? 'R' : 'B';
  return `<ol id="pola">${B.map((b, i) => `${b.judul ? `<li class="tanda"><b>${esc(b.judul)}</b></li>` : ''}${b.hex && !b.langkah && b.hex !== B[i - 1]?.hex ? `<li class="tanda"><span><i class="titik" style="background:${b.hex}"></i>Benang ${esc(b.warna)}</span></li>` : ''}${b.dakron ? '<li class="tanda">Mulai isi dakron</li>' : ''}${B.at(-1).bagian > 1 && b.bagian !== B[i - 1]?.bagian ? `<li class="tanda">Bagian ${b.bagian} dari ${B.at(-1).bagian}</li>` : ''}<li class="${b.no <= n ? 'sudah' : ''} ${b.no === sorot ? 'pilih' : ''}" id="b-${b.no}"><button class="kotak" data-cek="${b.no}" aria-pressed="${b.no <= n}" aria-label="${b.kepala && !b.langkah ? `${esc(b.kepala)}, ` : ''}${b.label ?? `${H}${b.baris ?? b.no}`}${b.bagian > 1 ? ` bagian ${b.bagian}` : ''} selesai"><i>${b.no <= n ? '✓' : ''}</i></button><button class="isi" data-no="${b.no}"><b>${b.label ?? `${H}${b.baris ?? b.no}`}${b.ket ? ` ${b.ket}` : ''}</b>${b.langkah ? `${esc(b.ke)}: ` : ''}${esc(b.isi)}${b.langkah ? '' : ` [${b.n}]`}${b.sesuai ? ' *' : ''}</button></li>`).join('')}</ol><p>${esc(akhiran())}</p>${B.some(b => b.sesuai) ? `<p class="kecil">${esc(K.CATATAN_SESUAI)}</p>` : ''}<div class="tombol"><button data-a="salin">Salin pola ini</button><button data-a="pdf">Simpan PDF</button>${daftarRajut().length > 1 ? '<button data-a="salinsemua">Salin semua bagian</button>' : ''}<button data-a="ulang" ${progres() ? '' : 'disabled'}>Ulang dari awal</button></div>`;
}
let daftarBuka = false;
function panelRajut() { const B = barisPola(); return `${kartuKini(B)}<details id="d-semua" style="margin-top:26px" ${daftarBuka ? 'open' : ''}><summary>Lihat semua ${item.tipe === 'rakit' ? 'langkah' : hasil ? 'putaran' : 'baris'}</summary>${daftarPola(B)}</details>`; }
const panelRajutLengkap = () => { const B = barisPola(); return kartuKini(B) + `<h3>Semua ${hasil ? 'putaran' : 'baris'}</h3>` + daftarPola(B); };
$('panel').addEventListener('toggle', e => { if (e.target.id === 'd-semua') daftarBuka = e.target.open; }, true);
function selesaikan(n) { P.prog[item.id] = Math.max(0, Math.min(total(item), n)); sorot = null; hentiMain(); tampilAtas(); tampilPanel(); tampilPanggung(); simpan(); }
function pilihPutaran(no) { sorot = no; hentiMain(); tampilPanel(); if (hasil || lihat3d()) { tiga?.sorot(no); tampilPemutar(); } else lukisChart(); }

async function salin(t) {
  try { await navigator.clipboard.writeText(t); pesan('Tersalin.'); }
  catch { dialog(`<h2>Salin manual</h2><p>Browser menolak menyalin otomatis. Pilih semua teks ini lalu salin.</p><textarea id="teks" rows="12" readonly>${esc(t)}</textarea><div class="tombol" style="margin-top:14px"><button data-tutup class="utama">Tutup</button></div>`); $('teks').select(); }
}

// ---------- PDF: lewat menu cetak bawaan ----------
let menyiapkan = false;
async function simpanPdf() {
  if (typeof print !== 'function') return pesan('Browser ini tidak punya menu cetak. Buka webnya di Chrome atau Safari.');
  if (menyiapkan) return; menyiapkan = true;
  try { await siapkanHuruf(); await cetak(await isiPdf(), esc); } finally { menyiapkan = false; }
}
function barisPdf(B, h) { // isi tabel putaran
  const potong = B.at(-1).bagian > 1, baris = B.map((b, n) => ({ kepala: potong && b.bagian !== B[n - 1]?.bagian ? `Bagian ${b.bagian} dari ${B.at(-1).bagian}` : '', hex: b.langkah ? [] : b.deret ? [...new Set(b.deret.isi.map(x => x.hex))] : b.hex ? [b.hex] : [],
    no: b.label ?? `${h ? 'R' : 'B'}${b.baris ?? b.no}${b.ket ? ` ${b.ket}` : ''}`, ke: b.langkah && b.ke, isi: b.langkah ? b.kalimat : b.isi, n: b.langkah ? 0 : b.n,
    catatan: [b.catatan?.replace(G.CATATAN_KOTAK, '').trim(), b.sesuai && K.CATATAN_SESUAI, b.dakron && 'Mulai isi dakron.'].filter(Boolean) })), semua = new Map();
  // Catatan yang sama di beberapa baris ditulis sekali di atas tabel.
  baris.forEach((q, n) => q.catatan.forEach(t => semua.set(t, [...(semua.get(t) ?? []), n]))); const umum = potong ? [] : [...semua].filter(([, n]) => n.length > 1); // di lembaran berbagian, catatannya menempel ke barisnya
  for (const [t] of umum) for (const q of baris) q.catatan = q.catatan.filter(x => x !== t);
  baris.forEach(q => { q.catatan = q.catatan.join(' '); });
  const rentang = n => { const o = []; for (const i of n) o.at(-1)?.[1] === i - 1 ? o.at(-1)[1] = i : o.push([i, i]); return o.map(([a, z]) => a === z ? baris[a].no : `${baris[a].no}${z === a + 1 ? ', ' : ' sampai '}${baris[z].no}`).join(', '); };
  return { baris, umum: umum.map(([t, n]) => [rentang(n), t]) };
}
function motifPdf(B) { // kotak kardigan yang sama persis cukup ditulis sekali. B: bagian yang berisi kotak
  const nomor = new Map(), motif = new Map(), letak = {};
  for (const i of B) {
    item = i; hitung(); const baris = barisPola(), judul = [...new Set(baris.map(b => b.kepala))], hex = i.warna.map(w => w.hex); letak[i.letak] = { gambar: [], nomor: [] };
    i.kotak.forEach((m, j) => {
      const kecil = i.letak[0] === 'l' && j > 1, leher = j ? null : { kanan: 45, kiri: 135 }[i.letak] ?? null, T = G.kelompokSisi(i.besar, kecil), dasar = [m, T, ...hex].join(), kunci = [dasar, leher].join();
      if (!nomor.has(dasar)) nomor.set(dasar, { no: nomor.size + 1, bentuk: [] }); const N = nomor.get(dasar);
      if (!motif.has(kunci)) { N.bentuk.push(kunci); motif.set(kunci, { urut: N.no + N.bentuk.length / 100, no: `${N.no}${' bcd'[N.bentuk.length - 1].trim()}`, nama: G.MOTIF_KOTAK[m].nama, tempat: [], ...barisPdf(baris.filter(b => b.kepala === judul[j]), true), gambar: [{ isi: gambarDiagram(G.susunKotak(m, T, 100, { leher, arah: S.kidal ? -1 : 1 }), hex) }] }); }
      const M = motif.get(kunci); M.tempat.push(`${i.nama.toLowerCase()} ${G.namaLetak(i.letak, j)}`); letak[i.letak].nomor.push(M.no); letak[i.letak].gambar.push(gambarMotifKotak(m, i.warna, leher, i.besar, kecil, 320));
    });
  }
  return { letak, bagian: [...motif.values()].sort((a, b) => a.urut - b.urut).map(m => ({ ...m, kali: m.tempat.length, ket: `× ${m.tempat.length} (${m.tempat.join(', ')})` })) };
}
async function isiPdf() {
  hentiMain(); const semula = [item, hasil], daftar = daftarRajut(), bentuk = P.item.filter(i => i.jenis === 'bentuk'), kotak = P.item.filter(i => i.tipe === 'granny'), rakit = P.item.find(i => i.tipe === 'rakit');
  const rasio = P.tus / P.bar, img = u => `<img src="${u}" alt="">`, chart = c => { const s = L.selJadi(c), k = L.adaKosong(c) && c.kosong; return img(gambarPetak(c.w, c.h, (i, j) => k && k[j * c.w + i] === '1' ? null : c.pal[parseInt(s[j * c.w + i], 36)], { rasio, kidal: S.kidal })); };
  const kardus = kotak.length && motifPdf(kotak);
  const bagian = [...(kardus ? kardus.bagian : []), ...daftar.filter(i => i.tipe !== 'granny').map(i => {
    item = i; hitung(); const h = hasil?.h, c = chartUntuk(i), gambar = [];
    if (!h) gambar.push({ isi: chart(i), ket: `${i.w} tusukan × ${i.h} baris. Baris 1 di bawah.`, lebar: i.w > 30 });
    if (h?.pola) gambar.push({ isi: img(gambarJala(h.pola, i.warna[0].hex, h.kulit + 1)), ket: 'Kotak berwarna: lubang ditutup. Dilihat dari depan, angkanya nomor putaran.', lebar: h.pola.w > 18 });
    if (h && c && i.hias !== 'mozaik' && i.hias !== 'polos' && /[^0]/.test(c.sel)) gambar.push({ isi: chart(c), ket: 'Motif, dilihat dari depan.', lebar: c.w > 30 });
    if (h && i.hias === 'mozaik') { const W = palUbin(i), u = i.mozaik; gambar.push({ isi: img(gambarPetak(u.w, u.h, (x, j) => W[M.warnaUbin(u, u.h - 1 - j, x)], { angka: false })), ket: 'Motif mozaik, diulang sampai keliling.' }); }
    return { id: i.id, no: daftar.length > 1 && !kotak.length ? `${daftar.indexOf(i) + 1}` : '', nama: daftar.length > 1 && i !== rakit ? i.nama : '', ket: i.n > 1 ? '× 2' : '', kali: i.n, gambar, awal: awalan(), cara: h?.cara, ...barisPdf(barisPola(), h), akhir: [akhiran(), h?.arti && !h.peta ? h.arti : ''].filter(Boolean).join(' ') };
  })];
  const pakai = new Set(); for (const b of bagian) for (const t of [b.awal, b.akhir, ...b.cara?.langkah ?? [], ...b.umum.map(u => u[1]), ...b.baris.flatMap(q => [q.isi, q.catatan])]) for (const [m] of (t ?? '').matchAll(ISTILAH_POLA)) pakai.add(SINGKATAN[m]);
  if (kotak.length) { bagian[0].judul = 'Motif'; const r = bagian.find(b => b.id === rakit?.id); if (r) r.judul = 'Menjahit dan pinggiran'; }
  else bagian[0].judul = daftar.length > 1 ? 'Bagian' : daftar[0].jenis === 'bentuk' ? 'Putaran' : 'Baris';
  let foto = []; const semua = b => tiga.set({ proyek: P.id + 'pdf', bagian: b, fokus: b[0].p.id, semua: true, sorot: null, maju: null, kidal: S.kidal });
  try {
    if (tiga && bentuk.length) {
      semua(bentuk.map(hitungBagian)); foto = [[tiga.foto(1400, 1000), '']]; if (kotak.length) { foto[0][1] = 'depan'; tiga.sisi(true); foto.push([tiga.foto(1400, 1000), 'belakang']); }
      if (!kotak.length && daftar.length > 1) for (const b of bagian) { const i = daftar.find(x => x.id === b.id); if (b.gambar.length || i.jenis !== 'bentuk') continue; tiga.set({ proyek: P.id + 'pdf', bagian: [hitungBagian(i)], fokus: i.id, semua: false, sorot: null, maju: null, kidal: S.kidal }); b.gambar.push({ isi: tiga.foto(700, 700) }); }
    } else if (tiga && bisa3d(daftar[0])) { const c = daftar[0]; tiga.set({ proyek: P.id + 'pdf', bagian: [lembaran(c, kupluk(c) ? 'kupluk' : 'datar')], fokus: c.id, semua: false, sorot: null, maju: null, kidal: S.kidal }); foto = [[tiga.foto(1400, 1000), '']]; }
  } catch (e) { console.error(e); }
  [item, hasil] = semula; tampilPanggung();
  for (const f of foto) f[0] = await pangkas(f[0]); for (const b of bagian) for (const g of b.gambar) if (g.isi.startsWith('data:')) { g.isi = img(await pangkas(g.isi)); g.kecil = true; }
  // Warna utama = yang paling banyak tusukannya.
  const banyak = new Map(), tambah = (h, n) => banyak.set(h, (banyak.get(h) ?? 0) + n);
  for (const i of daftar) if (i.jenis === 'bentuk') hitungBagian(i).h.putaran.forEach(q => q.sel ? q.sel.forEach(h => tambah(h, 1)) : tambah(q.hex, q.n)); else [...L.selJadi(i)].forEach(k => tambah(i.pal[parseInt(k, 36)], 1));
  const aksen = gelapkan([...banyak].sort((a, b) => b[1] - a[1])[0][0]);
  const arti = [...pakai].map(k => [Object.keys(SINGKATAN).find(s => SINGKATAN[s] === k), ISTILAH[k], ...(kotak.length ? [gambarSimbol(k)] : [])]);
  if (kotak.length && rakit) {
    const H = [...kotak, rakit].map(i => hitungBagian(i).h), r = H.at(-1), [sB, sK] = r.sisi, m = G.meterBenang(H), nm = K.namaWarna([...m.keys()]), n = kotak.reduce((s, i) => s + i.kotak.length, 0);
    return { nama: P.nama, ket: `Pola crochet · ukuran ${G.UKURAN_KARDIGAN[rakit.besar]} · ${n} kotak · 5 kancing`, aksen, foto: [[foto[0]?.[0], 'depan'], [foto[1]?.[0], 'belakang']].filter(f => f[0]), bagian,
      ukuran: [['Kotak badan dan lengan atas', `${ang(sB)} cm`], ['Kotak lengan bawah', `${ang(sK)} cm`], ['Lingkar dada', `${ang(r.dada, 0)} cm`], ['Panjang', `${ang(r.jadi.h, 0)} cm`], ['Lengan', `${ang(r.lengan, 0)} cm`]],
      bahan: ['Benang katun tebal sedang (aran), hakpen 5 mm, 5 kancing 22 sampai 25 mm.'], warna: [...m].map(([h, v]) => [h, nm.get(h), `sekitar ${ang(Math.ceil(v / 10) * 10)} m`]),
      arti: { judul: 'Arti simbol', isi: arti, catatan: [`Coba 1 kotak dulu. Harusnya jadi ${ang(sB)} × ${ang(sB)} cm. Kalau kekecilan pakai hakpen 5,5 mm, kalau kebesaran 4,5 mm.`, G.CATATAN_KOTAK, 'Angka di kanan tabel adalah jumlah tusukan satu putaran, rantai tidak dihitung. Sisakan benang yang panjang di tiap kotak untuk menjahit.'] },
      susunan: gambarSusunan(kardus.letak, sB, sK, ang) };
  }
  const benang = Object.values(BENANG).find(b => b[2] === P.tus && b[3] === P.bar), tebal = benang ? `${benang[0]}, ${benang[1]}` : '', jadi = i => { const h = i.jenis === 'bentuk' && hitungBagian(i).h.jadi; return h ? `${ang(h.w)} × ${ang(h.h)} cm` : `${ang(i.w * 10 / P.tus)} × ${ang(i.h * 10 / P.bar)} cm`; };
  const pal = K.namaWarna([...new Set(daftar.flatMap(i => i.jenis === 'bentuk' ? K.warnaBentuk(hitungBagian(i).h) : i.pal.filter((_, k) => L.selJadi(i).includes(k.toString(36)))))]);
  return { nama: P.nama, ket: ['Pola crochet', daftar.length > 1 ? `${daftar.length} bagian` : jadi(daftar[0]), tebal && `benang ${tebal.toLowerCase()}`].filter(Boolean).join(' · '), aksen, foto, bagian, ukuran: daftar.map(i => [daftar.length > 1 ? i.nama : 'Ukuran jadi', jadi(i)]),
    bahan: [`${tebal ? `Benang ${tebal.toLowerCase()}. ` : ''}${ang(P.tus)} tusukan × ${ang(P.bar)} baris per 10 cm.`], warna: [...pal].map(([h, n]) => [h, n]), arti: { judul: 'Arti singkatan', isi: arti } };
}

// ---------- Panggung ----------
let terlihat = null; // tulisan yang terakhir ditengok
const lihatSemua = () => S.lengkap ? semua : layar === 'atur' || daftarRajut().every(beres);
function tampilPanggung() {
  if (layar === 'awal') return;
  const b = item.jenis === 'bentuk', ada3d = b || lihat3d(); $('tiga').hidden = !ada3d; $('kanvas').hidden = ada3d; $('pemutar').hidden = !ada3d; tampilPandang();
  if (!ada3d) { tampilAlat(); lukisChart(); return; }
  if (main) main.t = Math.min(main.t, rajutan().tusukan.length - 1);
  if (!b) {
    const jadi = kupluk(item) && tampak === 'jadi' && !main;
    tiga.set({ proyek: P.id + (jadi ? 'jadi' : ''), bagian: [jadi ? lembaran(item, 'kupluk') : rajutan()], fokus: item.id, semua: false, sorot: jadi ? null : sorot, maju: layar === 'rajut' && !beres(item) && !jadi ? kini() : null, kidal: S.kidal });
    if (main) tiga.main(main.t); tampilPemutar(); return;
  }
  tiga?.set({ proyek: P.id, bagian: P.item.filter(x => x.jenis === 'bentuk').map(hitungBagian), fokus: item.id, semua: lihatSemua() || item.tipe === 'rakit', belakang: belakang && kardigan(item) && (lihatSemua() || item.tipe === 'rakit'), sorot, maju: layar === 'rajut' && !beres(item) ? kini() : null, kidal: S.kidal });
  if (main) tiga?.main(main.t);
  const lihat = layar === 'atur' && !S.lengkap && item.hias === 'tulisan' && P.id + chartUntuk(item)?.sel; if (lihat && lihat !== terlihat && !tenang.matches) tiga?.tengok(); terlihat = lihat;
  tampilPemutar();
}
const lihat3d = () => !!tiga && item.jenis === 'gambar' && item.mode === 'datar' && pandang === '3d';
function tampilPandang() {
  const susun = !!tiga && kardigan(item) && !main && (lihatSemua() || item.tipe === 'rakit'); if (susun) { $('pandang').hidden = false; $('pandang').innerHTML = `<button data-sisi="depan" aria-pressed="${!belakang}">Depan</button><button data-sisi="belakang" aria-pressed="${belakang}">Belakang</button>`; return; }
  const ada = !!tiga && item.jenis === 'gambar' && item.mode === 'datar' && !main; $('pandang').hidden = !ada; if (!ada) return;
  const t = (d, v, l, a) => `<button data-${d}="${v}" aria-pressed="${a}">${l}</button>`;
  $('pandang').innerHTML = t('pandang', '3d', '3D', pandang === '3d') + t('pandang', 'kotak', 'Kotak-kotak', pandang === 'kotak') + (kupluk(item) && pandang === '3d' ? `<span></span>${t('tampak', 'jadi', 'Jadi', tampak === 'jadi')}${t('tampak', 'buka', 'Dibuka', tampak === 'buka')}` : '');
}
$('pandang').onclick = e => { const { pandang: p, tampak: t, sisi } = e.target.dataset; if (sisi) { belakang = sisi === 'belakang'; tampilPandang(); return tiga.sisi(belakang); } if (p) { pandang = p; if (sunting) { sunting = tempelKini = null; tampilPanel(); } } if (t) tampak = t; if (p || t) tampilPanggung(); };
let main = null, KEC = [.5, 1, 3, 12, 60]; let kec = 1, ikut = true;
function tampilPemutar() {
  const R = rajutan(); if (!R) return; const banyak = hasil && (P.item.filter(x => x.jenis === 'bentuk').length > 1 || item.n > 1), w = $('pemutar'), L = S.lengkap;
  $('tiga').classList.toggle('main', !!main);
  if (!main) {
    $('cara').hidden = true; tiga?.geser(0);
    w.innerHTML = !L ? '' : `<div class="baris">${banyak ? `<button data-m="semua" aria-pressed="${semua}">Semua bagian</button><button data-m="satu" aria-pressed="${!semua}">${esc(item.nama)} saja</button>` : ''}<button data-m="mulai" ${tiga && item.tipe !== 'rakit' ? '' : 'disabled'}>Animasi tusukan</button><button data-m="pas" ${tiga ? '' : 'disabled'}>Paskan</button></div><p>${sorot ? `${hasil ? `Putaran ${sorot}` : 'Baris itu'} menyala. Ketuk di luar benda untuk melepas.` : `Ketuk satu tusukan untuk melihat ${hasil ? 'putarannya' : 'barisnya'}.`}</p>`;
    return;
  }
  if (!$('m-geser')) w.innerHTML = `<p id="m-teks"></p><input type="range" id="m-geser" min="0" max="${R.tusukan.length - 1}" step="1" aria-label="Posisi tusukan"><div class="baris"><button data-m="mundur">Mundur 1</button><button class="utama" data-m="main" id="m-main"></button><button data-m="maju">Maju 1</button>${L ? `<label>${hasil ? 'Putaran' : 'Langkah'} <input type="number" class="angka" id="m-no" min="1" max="${R.h.putaran.length}"></label><label>Cepat <select id="m-kec">${KEC.map((k, i) => `<option value="${i}" ${i === kec ? 'selected' : ''}>${['Pelan', 'Biasa'][i] ?? `${ang(k)} tusukan/detik`}</option>`).join('')}</select></label><button data-m="ikut" id="m-ikut">Putar mengikuti hakpen</button>` : '<button data-m="cepat" id="m-cepat">Percepat</button>'}<button data-m="cara" id="m-cara">Cara menusuk</button><button data-m="tutup">Tutup animasi</button></div>`;
  const i = Math.floor(main.t), t = R.tusukan[i], q = R.h.putaran[t.no - 1], A = t.asal.map(x => x + 1);
  const ke = t.ke ? t.ke : !hasil ? (t.op === 'ch' ? 'tidak menusuk apa pun' : t.br < 0 ? 'masuk ke rantai awal' : `masuk ke ${t.asal.length > 1 ? 'kolom' : 'lubang di kolom'} ${t.asal.map(x => S.kidal ? x + 1 : item.w - x).join(' dan ')} baris ${t.br + 1}`) : t.op === 'mr' ? 'masuk ke magic ring' : t.op === 'ch' ? 'tidak menusuk apa pun' : !A.every(Number.isInteger) ? 'masuk ke lubang jaring' : t.diri ? 'masuk ke baris tali sebelumnya' : `masuk ke ${t.op === 'turun' ? 'helai depan ' : ''}lubang ${A.join(' dan ')} ${t.no > 1 ? `di putaran ${t.no - (t.op === 'turun' ? 2 : 1)}` : 'di rantai awal'}`;
  $('m-teks').textContent = `${q.kepala ? `${q.kepala}. ${q.ke}` : hasil ? `Putaran ${t.no}` : `Baris ${t.r + 1}`}, tusukan ${t.k + 1} dari ${q.kepala ? t.n : q.n}: ${{ mr: 'sc', turun: 'dc turun', dc2: 'kelopak 2 dc', dc3: 'kelopak 3 dc', slst: 'sl st' }[t.op] ?? t.op}, ${ke}`;
  $('m-geser').max = R.tusukan.length - 1; $('m-geser').value = i; $('m-main').textContent = main.jalan ? 'Jeda' : 'Putar'; $('m-ikut')?.setAttribute('aria-pressed', ikut); $('m-cepat')?.setAttribute('aria-pressed', kec > 1); $('m-cara').hidden = caraBuka;
  if ($('m-no') && document.activeElement !== $('m-no')) $('m-no').value = t.no;
  lukisCara();
}
// Kotak "cara menusuk" di pojok panel 3D. Di kecepatan biasa gerakannya sejalan dengan rajutan 3D.
let caraBuka = true;
function gerakKini() {
  const T = rajutan().tusukan, i = Math.floor(main.t), t = T[i], lalu = T[i - 1], lanjut = T[i + 1], kedua = t.op === 'inc' && lalu?.op === 'inc' && lalu.no === t.no && lalu.asal[0] === t.asal[0];
  const j = { turun: 'dc', kelopak: 'ch' }[t.op] ?? (t.op === 'sc' && lanjut && lanjut.hex !== t.hex ? 'ganti' : t.op);
  return { j, judul: { turun: 'dc turun', kelopak: 'Kelopak' }[t.op] ?? GERAK[j][0], bagian: potongan(j, t.op === 'inc' ? +kedua : t.k, t.n), warna: [t.hex, lanjut?.hex ?? t.hex] };
}
const selaras = () => caraBuka && KEC[kec] <= 1;
function lukisCara() {
  $('cara').hidden = !caraBuka; tiga?.geser(!caraBuka ? 0 : ($('cara').offsetLeft + $('cara').offsetWidth + 8) / ($('tiga').clientWidth || 1) / 2); if (!caraBuka) return;
  const { j, judul, bagian, warna } = gerakKini(), u = main.jalan && !selaras() ? performance.now() / lama(j, bagian) % 1 : main.t % 1;
  $('cara-g').classList.toggle('kidal', S.kidal); const teks = gambarPada($('cara-g'), j, bagian, u, warna);
  if ($('cara-j').textContent !== judul) $('cara-j').textContent = judul; if ($('cara-t').textContent !== teks) $('cara-t').textContent = teks;
}
function mulaiMain(i = 0) {
  if (!tiga) return; sorot = null; main = { t: Math.max(0, i), jalan: false, balik: pandang }; pandang = '3d'; if (S.lengkap) semua = false; tampilPanggung();
  if (!tiga.bisaMain()) { hentiMain(); tampilPanggung(); return pesan('Bagian ini terlalu besar untuk dianimasikan di preview.'); }
  if (!tenang.matches) jalankan(true); if (innerWidth < 900) scrollTo({ top: $('tiga').parentElement.parentElement.offsetTop });
}
function hentiMain() { if (!main) return; pandang = main.balik; main = null; tiga?.main(null); tiga?.geser(0); $('cara').hidden = true; $('tiga').classList.remove('main'); $('pemutar').innerHTML = ''; }
function jalankan(v, sampai = null) { // sampai: berhenti setelah tusukan ini
  main.jalan = v; main.sampai = sampai; tampilPemutar(); if (!v || main.detak) return;
  let lalu = null; const m = main; m.detak = true;
  const detak = w => {
    if (main !== m) return; if (!m.jalan) { m.detak = false; return; }
    const g = gerakKini(), laju = selaras() ? KEC[kec] * 1000 / lama(g.j, g.bagian) : KEC[kec], batas = m.sampai ?? rajutan().tusukan.length;
    m.t += Math.min(.1, (w - (lalu ?? w)) / 1000) * laju; lalu = w; if (m.t >= batas - .001) { m.t = batas - .001; m.jalan = false; }
    tiga.main(m.t); tampilPemutar(); requestAnimationFrame(detak);
  };
  requestAnimationFrame(detak);
}
function keTusukan(i, putar) {
  tiga.hadap(); i = Math.max(0, Math.min(rajutan().tusukan.length - 1, i)); const jalan = putar && !tenang.matches; main.t = jalan ? i : i + (putar ? .999 : .5); tiga.main(main.t); jalankan(jalan, i + 1);
}
$('pemutar').addEventListener('click', e => {
  const m = e.target.closest('button')?.dataset.m; if (!m) return;
  if (m === 'semua' || m === 'satu') { semua = m === 'semua'; tampilPanggung(); }
  if (m === 'mulai') mulaiMain(sorot ? rajutan().tusukan.findIndex(t => t.no === sorot) : 0);
  if (m === 'pas') tiga.pas();
  if (m === 'main') { if (!main.jalan) { tiga.hadap(); if (main.t >= rajutan().tusukan.length - .01) main.t = 0; } jalankan(!main.jalan); }
  if (m === 'mundur') keTusukan(Math.floor(main.t) - 1, true); if (m === 'maju') keTusukan(Math.floor(main.t) + 1, true);
  if (m === 'cepat') { kec = kec > 1 ? 1 : 2; tampilPemutar(); }
  if (m === 'ikut') { ikut = !ikut; tiga.ikuti(ikut); tampilPemutar(); }
  if (m === 'tutup') { hentiMain(); tampilPanggung(); }
  if (m === 'cara') { caraBuka = true; tampilPemutar(); }
});
$('cara').addEventListener('click', e => { if (e.target.dataset.m === 'cara') { caraBuka = false; tampilPemutar(); $('m-cara').focus(); } });
$('pemutar').addEventListener('input', e => { if (e.target.id === 'm-geser') keTusukan(+e.target.value); if (e.target.id === 'm-kec') kec = +e.target.value; });
$('pemutar').addEventListener('change', e => { if (e.target.id === 'm-no') { const no = Math.max(1, Math.min(rajutan().h.putaran.length, Math.round(+e.target.value) || 1)); e.target.value = no; keTusukan(rajutan().tusukan.findIndex(t => t.no === no)); } });

// ---------- Chart ----------
const ALAT = { kuas: 'Kuas', isi: 'Isi area', hapus: 'Hapus', geser: 'Geser' };
function tampilAlat() {
  if (sunting && layar === 'atur') {
    $('alat').hidden = false; $('palet').hidden = true; $('chart').style.touchAction = sunting === 'kosong' && alatKosong === 'geser' ? 'auto' : 'none';
    const zumnya = '<button data-c="besar">Perbesar</button><button data-c="kecil">Perkecil</button><button class="utama" data-c="selesai">Selesai</button>';
    $('alat').innerHTML = sunting === 'kosong' ? Object.entries({ kosong: 'Kosongkan', isi: 'Isi lagi', geser: 'Geser' }).map(([k, v]) => `<button data-ak="${k}" aria-pressed="${alatKosong === k}">${v}</button>`).join('') + zumnya
      : [['kiri', '←', 'kiri'], ['kanan', '→', 'kanan'], ['naik', '↑', 'atas'], ['turun', '↓', 'bawah']].map(([k, v, l]) => `<button data-c="${k}" aria-label="Geser ke ${l}">${v}</button>`).join('') + zumnya;
    return;
  }
  const pakai = S.lengkap && layar === 'atur'; $('alat').hidden = $('palet').hidden = !pakai; $('chart').style.touchAction = !pakai || alat === 'geser' ? 'auto' : 'none'; if (!pakai) return;
  $('alat').innerHTML = Object.entries(ALAT).map(([k, v]) => `<button data-alat="${k}" aria-pressed="${alat === k}">${v}</button>`).join('') + '<button data-c="cermin">Cermin</button><button data-c="kecil">Perkecil</button><button data-c="besar">Perbesar</button>';
  $('palet').innerHTML = item.pal.map((w, i) => `<button class="w" data-w="${i}" style="background:${w}" aria-pressed="${i === tinta && !tintaKosong}" aria-label="Warna ${i + 1}${i ? '' : ', dasar'}"></button>`).join('') + (L.bisaKosong(item) ? `<button data-w="kosong" aria-pressed="${tintaKosong}">Tidak dirajut</button>` : '') + (item.pal.length < 36 ? '<button data-c="warna">Tambah warna</button>' : '') + `<label class="warna" style="margin:0">Ganti warna ini <input type="color" id="c-warna" value="${item.pal[tinta]}"></label>`;
}
const TEPI = 34; let barisTerlihat = null; let sel = { w: 0, h: 0 };
function lukisChart() {
  const c = $('chart'), ruang = $('gulung').clientWidth || 320, pas = (ruang - TEPI * 2) / item.w, w = (pas >= 5.5 || sunting === 'tempel' ? Math.max(2, pas) : 9) * zum, h = w * P.tus / P.bar, r = Math.min(devicePixelRatio || 1, 2);
  const kecil = Math.min(w, 26 * zum); sel = { w: kecil, h: kecil * h / w }; const W = item.w * sel.w + TEPI * 2, H = item.h * sel.h + 24, k = Math.min(r, 8000 / Math.max(W, H));
  c.width = W * k; c.height = H * k; c.style.width = W + 'px'; c.style.height = H + 'px';
  const x = c.getContext('2d'), gaya = getComputedStyle(document.body), tinta = gaya.color, latar = gaya.backgroundColor; x.scale(k, k); x.fillStyle = latar; x.fillRect(0, 0, W, H);
  const pilih = layar === 'rajut' ? sorot ?? Math.min(jml(), kini() + 1) : null; // langkah yang disorot, lalu letaknya di gambar
  const langkah = pilih && L.adaKosong(item) ? lembaran(item, 'datar').langkah[pilih - 1] : null, baris = langkah ? langkah.r + 1 : pilih, kiri = langkah?.a ?? 0, kananB = langkah?.b ?? item.w;
  const s = L.selJadi(item), kosong = L.adaKosong(item) && item.kosong;
  for (let j = 0; j < item.h; j++) for (let i = 0; i < item.w; i++) {
    const k = kosong && kosong[j * item.w + i] === '1'; x.globalAlpha = pilih && (baris !== item.h - j || i < kiri || i >= kananB) ? .35 : 1;
    x.fillStyle = k ? '#a3a3a3' : item.pal[parseInt(s[j * item.w + i], 36)]; x.fillRect(TEPI + i * sel.w, j * sel.h, sel.w + .5, sel.h + .5);
    if (k && sel.w >= 5) { x.strokeStyle = '#6b6b6b'; x.lineWidth = 1; x.beginPath(); x.moveTo(TEPI + i * sel.w, (j + 1) * sel.h); x.lineTo(TEPI + (i + 1) * sel.w, j * sel.h); x.stroke(); }
  }
  x.globalAlpha = 1; x.strokeStyle = '#0006'; const dx = item.w * sel.w, dy = item.h * sel.h;
  for (let i = 0; i <= item.w; i++) { const p = (item.w - i) % 10 === 0; if (!p && sel.w < 5) continue; x.lineWidth = p ? 1.4 : .5; x.beginPath(); x.moveTo(TEPI + i * sel.w, 0); x.lineTo(TEPI + i * sel.w, dy); x.stroke(); }
  for (let j = 0; j <= item.h; j++) { const p = (item.h - j) % 10 === 0; if (!p && sel.h < 5) continue; x.lineWidth = p ? 1.4 : .5; x.beginPath(); x.moveTo(TEPI, j * sel.h); x.lineTo(TEPI + dx, j * sel.h); x.stroke(); }
  x.fillStyle = tinta; x.font = '800 13px Archivo, sans-serif'; x.textBaseline = 'middle';
  const loncat = [1, 5, 10, 20].find(n => sel.h * n >= 13) ?? 50, lompatan = [5, 10, 20].find(n => sel.w * n >= 26) ?? 50;
  for (let no = 1; no <= item.h; no++) { if (no !== 1 && no % loncat && no !== baris) continue; const kanan = (item.mode === 'putar' || no % 2 === 1) !== S.kidal; x.textAlign = kanan ? 'left' : 'right'; x.fillText(no, kanan ? TEPI + dx + 6 : TEPI - 6, (item.h - no + .5) * sel.h); }
  x.textAlign = 'center'; for (let i = lompatan; i <= item.w; i += lompatan) x.fillText(i, TEPI + (S.kidal ? i - .5 : item.w - i + .5) * sel.w, dy + 13);
  if (pilih && pilih !== barisTerlihat) $('gulung').scrollTop = (item.h - baris) * sel.h - $('gulung').clientHeight / 2;
  if (langkah && pilih !== barisTerlihat) $('gulung').scrollLeft = TEPI + (kiri + kananB) / 2 * sel.w - $('gulung').clientWidth / 2;
  barisTerlihat = pilih;
  if (pilih) { x.strokeStyle = tinta; x.lineWidth = 2.5; x.strokeRect(TEPI + kiri * sel.w, (item.h - baris) * sel.h, (kananB - kiri) * sel.w, sel.h); }
  const t = sunting === 'tempel' && tempelAktif(); if (t) for (const [w, g] of [[5, '#fff'], [2.5, '#000']]) { x.strokeStyle = g; x.lineWidth = w; for (const a of L.letakTempel(item, t)) x.strokeRect(TEPI + a * sel.w, (item.h - t.y - t.h) * sel.h, t.w * sel.w, t.h * sel.h); }
}
let lukisan = null;
const kotak = e => { const k = $('chart').getBoundingClientRect(); return [Math.floor((e.clientX - k.left - TEPI) / sel.w), Math.floor((e.clientY - k.top) / sel.h)]; };
function coret(e) {
  const [x, y] = kotak(e); if (sunting === 'tempel') return pindahTempel(x - lukisan.dx, item.h - 1 - y - lukisan.dy);
  const kosongi = sunting === 'kosong' ? alatKosong === 'kosong' : tintaKosong && alat === 'kuas', [a, b] = lukisan ?? [x, y], n = Math.max(1, Math.abs(x - a), Math.abs(y - b)), v = alat === 'hapus' ? 0 : tinta;
  for (let i = 0; i <= n; i++) { const p = Math.round(a + (x - a) * i / n), q = Math.round(b + (y - b) * i / n); if (p < 0 || q < 0 || p >= item.w || q >= item.h) continue; if (item.kosong || kosongi) L.kosongkan(item, p, item.h - 1 - q, kosongi); if (!sunting && !kosongi) K.cat(item, p, q, v); }
  lukisan = [x, y]; minta();
}
let antre = 0; const minta = () => { antre ||= requestAnimationFrame(() => { antre = 0; if (item.jenis === 'gambar' && layar !== 'awal') lukisChart(); }); };
$('chart').addEventListener('pointerdown', e => {
  const [x, y] = kotak(e); if (x < 0 || y < 0 || x >= item.w || y >= item.h || e.button) return;
  if (layar === 'rajut') { const r = item.h - 1 - y, no = L.adaKosong(item) ? lembaran(item, 'datar').langkah.find(s => s.r === r && x >= s.a && x < s.b)?.no : r + 1; return void (S.lengkap && no && pilihPutaran(no === sorot ? null : no)); }
  if (sunting) {
    if (sunting === 'kosong' && alatKosong === 'geser') return; catat(); $('chart').setPointerCapture(e.pointerId); lukisan = null;
    if (sunting === 'tempel') { const t = tempelAktif(), r = item.h - 1 - y, kena = t && L.letakTempel(item, t).find(a => x >= a && x < a + t.w); if (!t) return; const di = kena !== undefined && r >= t.y && r < t.y + t.h; lukisan = { dx: di ? x - (t.ulang ? kena : t.x) : Math.floor(t.w / 2), dy: di ? r - t.y : Math.floor(t.h / 2) }; }
    return coret(e);
  }
  if (!S.lengkap) return;
  if (alat === 'geser') return;
  catat(); if (item.tempel?.length) { L.satukan(item); tampilPanel(); pesan('Motif tempelan disatukan dengan gambarnya.'); } if (alat === 'isi') { K.isiArea(item, x, y, tinta); minta(); simpan(); return; }
  $('chart').setPointerCapture(e.pointerId); coret(e);
});
$('chart').addEventListener('pointermove', e => { if (lukisan) coret(e); });
for (const t of ['pointerup', 'pointercancel']) $('chart').addEventListener(t, () => { if (lukisan) { lukisan = null; if (sunting) berubah({ panel: true }); else { tampilInfo(); simpan(); } } });
$('kanvas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const { alat: a, w, c, ak } = b.dataset;
  if (ak) alatKosong = ak; if (c === 'selesai') return mulaiSunting(null);
  if (sunting === 'tempel' && ['kiri', 'kanan', 'naik', 'turun'].includes(c)) { const t = tempelAktif(); if (!t) return; catat('tp' + t.id); pindahTempel(t.x + (c === 'kanan') - (c === 'kiri'), t.y + (c === 'naik') - (c === 'turun')); return simpan(); }
  if (a) { alat = a; if (a !== 'kuas') tintaKosong = false; } if (w === 'kosong') { tintaKosong = true; alat = 'kuas'; } else if (w) { tinta = +w; tintaKosong = false; if (alat === 'hapus' || alat === 'geser') alat = 'kuas'; }
  if (c === 'cermin') { catat(); K.cermin(item); simpan(); }
  if (c === 'besar') zum = Math.min(6, zum * 1.4); if (c === 'kecil') zum = Math.max(.3, zum / 1.4);
  if (c === 'warna') { catat(); item.pal.push('#1fa7a0'); tinta = item.pal.length - 1; simpan(); }
  tampilAlat(); lukisChart(); const t = sunting === 'tempel' && tempelAktif(); if (t) { $('gulung').scrollLeft = TEPI + (t.x + t.w / 2) * sel.w - $('gulung').clientWidth / 2; $('gulung').scrollTop = (item.h - t.y - t.h / 2) * sel.h - $('gulung').clientHeight / 2; }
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
  tr: 'Treble crochet. Lebih panjang dari dc, tingginya sekitar 3 kali tusuk biasa.',
  dc2: 'Kelopak dari 2 dc di lubang yang sama, digabung jadi satu di atasnya.',
  dc3: 'Kelopak dari 3 dc di lubang yang sama, digabung jadi satu di atasnya.',
  hdc: 'Half double crochet. Lilit benang dulu, tusuk, lilit, tarik keluar (3 lingkaran), lilit lagi, tarik lewat 3 lingkaran.',
};
const NAMA_ISTILAH = { turun: 'dc turun (tusukan panjang turun)', blo: 'BLO (helai belakang)', slst: 'sl st (tusuk selip)' };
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
const rak = buatRak({ rak: () => S.motif, kotak: $('dialog'), dialog, simpan, pesan, esc });
$('dialog').addEventListener('close', () => { if (layar === 'atur' && P) tampilPanel(); }); // daftar Motif Saya bisa berubah
$('menu').onclick = () => dialog(`<h2>Menu</h2>${P ? `<label class="f" style="margin-bottom:12px">Nama proyek<input id="d-nama" maxlength="60" value="${esc(P.nama)}"></label>` : ''}<label class="cek"><input type="checkbox" id="d-kidal" ${S.kidal ? 'checked' : ''}>Saya kidal (arah rajut dan animasi dicerminkan)</label>
  <h3>Pindah perangkat</h3><p class="kecil">Kode ini berisi semua proyek dan Motif Saya. Kirim ke diri sendiri, lalu tempel di perangkat lain.</p><div class="tombol" style="margin-bottom:14px"><button data-d="ekspor" ${S.proyek.length || S.motif.length ? '' : 'disabled'}>Salin kode cadangan</button></div>
  <label class="f">Tempel kode cadangan<textarea id="d-kode" rows="3"></textarea></label><div class="tombol" style="margin-top:10px"><button data-d="impor">Pulihkan</button></div>
  ${P ? `<h3>Hapus</h3><div class="tombol"><button data-d="hapus">Hapus proyek ${esc(P.nama)}</button></div>` : ''}<div class="tombol" style="margin-top:24px"><button data-tutup class="utama">Selesai</button></div>`);
$('dialog').addEventListener('change', e => {
  if (e.target.id === 'd-nama') { P.nama = e.target.value.trim() || 'Proyek'; if (layar === 'awal') tampilAwal(); else tampilPanel(); simpan(); }
  if (e.target.id === 'd-kidal') { S.kidal = e.target.checked; if (layar === 'awal') simpan(); else semuaTampilan(); }
});
$('dialog').addEventListener('click', async e => {
  if (e.target === $('dialog')) return tutup(); const b = e.target.closest('button'); if (!b) return; const { d } = b.dataset;
  if ('tutup' in b.dataset) return tutup();
  if (d === 'tambah') { tutup(); return tambahBagian(b.dataset.jenis); }
  if (d === 'ekspor') { const kode = await kemas({ proyek: S.proyek, motif: S.motif }); tutup(); salin(kode); }
  if (d === 'impor') {
    try { const d = await bongkar($('d-kode').value), a = d.proyek.map(p => ({ ...K.rapikanProyek(p), id: K.idBaru() })), m = gabungRak(S.motif, d.motif).map(x => ({ ...x, id: K.idBaru() })); if (!a.length && !d.motif.length) throw 0; S.proyek.push(...a); S.motif.push(...m); tutup(); if (a.length) { item = null; S.aktif = a[0].id; P = a[0]; } pindah('awal'); pesan(`${a.length} proyek${m.length ? ` dan ${m.length} motif` : ''} dipulihkan.`); }
    catch { pesan('Kode itu tidak lengkap atau bukan dari sini.'); }
  }
  if (d === 'hapus') { if (b.dataset.yakin) { S.proyek.splice(S.proyek.indexOf(P), 1); tutup(); P = S.proyek.at(-1) ?? null; S.aktif = P?.id ?? null; item = null; pindah('awal'); } else { b.dataset.yakin = 1; b.classList.add('utama'); b.textContent = 'Tekan sekali lagi. Ini tidak bisa dibatalkan.'; } }
});
const AWALAN = 'JJC1.';
const alir = (data, t) => new Response(new Blob([data]).stream().pipeThrough(t));
async function kemas(d) { const b = new Uint8Array(await alir(JSON.stringify(d), new CompressionStream('gzip')).arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x); return AWALAN + btoa(s); }
async function bongkar(k) { k = k.replace(/\s/g, ''); if (!k.startsWith(AWALAN) || k.length > 4e6) throw 0; const d = JSON.parse(await alir(Uint8Array.from(atob(k.slice(AWALAN.length)), c => c.charCodeAt(0)), new DecompressionStream('gzip')).text()); const proyek = Array.isArray(d) ? d : d?.proyek; if (!Array.isArray(proyek)) throw 0; return { proyek: proyek.slice(0, 200), motif: rapikanRak(d.motif) }; } // kode lama: langsung daftar proyek
// ---------- Mulai ----------
P = S.proyek.find(p => p.id === S.aktif) ?? S.proyek.at(-1) ?? null; tampilAtas(); tampilAwal();
import('./tiga.js').then(m => {
  tiga = m.buatPreview($('tiga'), (id, no) => {
    if (!S.lengkap) return;
    if (id && id !== item.id) pilihItem(P.item.find(i => i.id === id));
    if (no) layar = 'rajut'; tampilAtas(); pilihPutaran(no);
    if (no) $('b-' + no)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { tiga.warnai(); if (item && !hasil && !lihat3d()) lukisChart(); });
  if (layar === 'rajut') tampilPanel(); tampilPanggung();
}).catch(e => { console.error(e); $('gagal3d').hidden = false; });

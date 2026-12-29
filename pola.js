// Semua hitungan pola. Tidak menyentuh DOM, jadi bisa dites langsung dengan Node.

import { RESEP } from './resep.js';
import { hitungJaring, hitungDaun, rapikanPola, CORAK } from './jaring.js';
import { hitungGranny, hitungRakit, rapikanKardigan, teksGranny, BENANG_KARDIGAN } from './kardigan.js';
import { balik, rapikanUbin, tulisLangkah, barisMozaik } from './mozaik.js';
import { UJUNG, adaKosong, bisaKosong, satukan, sesuaikan, langkahLembar, rapikanLembar } from './lembar.js';

export const TIPE = { bola: 'Bola', tabung: 'Tabung', kerucut: 'Kerucut', siluet: 'Siluet bebas' };
export const JML_TITIK = 7;
const MAKS_LEBAR = 200, MAKS_SISI = 400, MAKS_PUTARAN = 400, MAKS_TUSUKAN = 600;

const batas = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const lerp = (a, b, t) => a + (b - a) * t;
export const idBaru = () => Math.random().toString(36).slice(2, 9);

// ---------- Bentuk 3D ----------

// Siluet dari titik mulai sampai selesai merajut: [jari-jari, tinggi] dalam cm.
export function siluet(p) {
  const R = p.w / 2, H = p.h, t = [];
  if (p.tipe === 'bola') for (let i = 0; i <= 96; i++) { const a = Math.PI * i / 96; t.push([R * Math.sin(a), H / 2 * (1 - Math.cos(a))]); }
  else if (p.tipe === 'tabung') t.push([R, 0], [R, H]);
  else if (p.tipe === 'kerucut') t.push([R, 0], [p.w2 / 2, H]);
  else {
    const q = p.titik, n = q.length - 1;
    for (let i = 0; i <= 96; i++) {
      const u = i / 96 * n, k = Math.min(n - 1, Math.floor(u)), f = u - k;
      const [a, b, c, d] = [q[Math.max(0, k - 1)], q[k], q[k + 1], q[Math.min(n, k + 2)]];
      const v = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
      t.push([Math.max(0, R * v), H * i / 96]);
    }
  }
  if (p.dari === 'atas') t.reverse().forEach(x => { x[1] = H - x[1]; });
  if (!p.rantai && t[0][0] > .01) t.unshift([0, t[0][1]]);
  const ujung = p.buka / 2;
  // Berhenti saat bentuk mengecil sampai selebar bukaan.
  let puncak = 0; t.forEach((x, i) => { if (x[0] > t[puncak][0]) puncak = i; });
  while (t.length > puncak + 2 && t.at(-2)[0] < ujung) t.pop();
  if (t.at(-1)[0] < ujung && t.at(-2)[0] > ujung) {
    const [a, b] = t.slice(-2), f = (a[0] - ujung) / (a[0] - b[0]);
    t[t.length - 1] = [ujung, lerp(a[1], b[1], f)];
  } else if (t.at(-1)[0] > ujung + .01) t.push([ujung, t.at(-1)[1]]);
  return t;
}

// Sebar inc/dec serata mungkin: (base sc, inc) x d, lalu sisa sc.
export function sebar(a, b) {
  const d = Math.abs(b - a), polos = b >= a ? a - d : a - 2 * d;
  if (!d) return { jenis: null, d: 0, base: 0, sisa: a };
  const base = Math.floor(polos / d);
  return { jenis: b > a ? 'inc' : 'dec', d, base, sisa: polos - base * d };
}

// '3 sc, puff+sc, dec' -> langkah. masuk = lubang yang dipakai, keluar = tusukan yang jadi.
const LANGKAH = { mr: [0, 1], sc: [1, 1], inc: [1, 2], dec: [2, 1], puff: [1, 1], kaki: [0, 0], 'puff+sc': [1, 2], 'sc+puff': [1, 2] };
export const uraikan = s => s.split(', ').map(x => { const [, n, op] = x.match(/^(?:(\d+) )?(\S+)$/); return { op, n: +(n || 1) }; });

export function hitungBentuk(p, ukur, chart, kidal = false) {
  return p.tipe === 'tetap' ? hitungTetap(p, ukur) : p.tipe === 'jaring' ? hitungJaring(p, ukur, kidal) : p.tipe === 'daun' ? hitungDaun(p, ukur) : p.tipe === 'granny' ? hitungGranny(p, ukur, kidal) : p.tipe === 'rakit' ? hitungRakit(p, ukur, kidal) : hitungUkuran(p, ukur, chart, kidal);
}
function hitungTetap(p, ukur) {
  const R = RESEP[p.resep], lt = 10 / ukur.tus, tb = 10 / ukur.bar, putaran = [], kaki = [], tengah = { ...R.punggung };
  R.baris.forEach((s, i) => {
    const ops = uraikan(s), no = i + 1; let n = 0; const puff = [];
    for (const { op, n: kali } of ops) for (let j = 0; j < kali; j++) {
      if (op === 'kaki') kaki.push({ no, k: n });
      if (op.includes('puff')) puff.push(n + (op === 'sc+puff' ? 1 : 0));
      n += LANGKAH[op][1];
    }
    const polos = ops.length === 1 && ops[0].op === 'sc';
    if (puff.length) tengah[no] ??= (puff[0] + puff.at(-1) + 1) / 2 / n;
    putaran.push({ no, n, dari: i ? putaran[i - 1].n : 0, jenis: i ? polos ? null : 'ops' : 'mr', d: 0, base: 0, sisa: n, ops: i && !polos ? ops : undefined, hex: warnaPutaran(p.warna, no), catatan: R.catatan[no], sesuai: R.sesuai(no) });
  });
  const tahu = Object.keys(tengah).map(Number).sort((a, b) => a - b); // sisanya disisipkan supaya punggung lurus
  const punggung = Array.from({ length: putaran.length + 1 }, (_, no) => {
    const b = tahu.find(x => x >= no) ?? tahu.at(-1), a = tahu.findLast(x => x <= no) ?? tahu[0];
    return a === b ? tengah[a] : lerp(tengah[a], tengah[b], (no - a) / (b - a));
  });
  return { ...bentukJadi(putaran, 0, lt, tb, 1), putaran, rantai: 0, tutup: true, isi: R.isi, catatan: [], punggung, kaki, mata: R.mata, rebah: R.rebah, cara: { judul: 'Cara membuat 1 kaki', no: kaki.map(x => x.no), langkah: R.kaki } };
}

function hitungUkuran(p, ukur, chart, kidal) {
  const lt = 10 / ukur.tus, tb = 10 / ukur.bar; // lebar tusukan & tinggi baris (cm)
  const t = siluet(p), panjang = [0];
  for (let i = 1; i < t.length; i++) panjang.push(panjang[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]));
  const ubin = p.hias === 'mozaik' && p.mozaik, L = panjang.at(-1), tutup = p.buka < .05;
  const N = Math.min(MAKS_PUTARAN, Math.max(2, Math.round(L / tb) - (tutup ? 1 : 0)));
  const langkah = L / (N + (tutup ? 1 : 0));
  const jumlah = s => {
    let k = 1; while (k < t.length - 1 && panjang[k] < s - 1e-6) k++;
    const seg = panjang[k] - panjang[k - 1] || 1, r = lerp(t[k - 1][0], t[k][0], (s - panjang[k - 1]) / seg);
    const c = 2 * Math.PI * r / lt, tegak = Math.abs(t[k][0] - t[k - 1][0]) / seg < .02 && p.tipe !== 'bola' && p.tipe !== 'siluet';
    if (tegak && ubin) return Math.max(1, Math.round(c / ubin.w)) * ubin.w; // supaya motif nyambung
    return Math.min(MAKS_TUSUKAN, Math.max(6, p.pas && tegak ? Math.round(c) : 6 * Math.round(c / 6)));
  };
  const rantai = p.rantai ? jumlah(0) : 0, putaran = [];
  let lalu = rantai;
  for (let i = 1; i <= N; i++) {
    let n = jumlah(i * langkah);
    if (i === 1 && !rantai) n = Math.min(n, 12);
    else n = Math.min(2 * lalu, Math.max(Math.ceil(lalu / 2), n)); // batas fisik: inc penuh / dec penuh
    putaran.push({ no: i, n, dari: lalu, ...(lalu ? sebar(lalu, n) : { jenis: 'mr', d: 0, base: 0, sisa: n }), hex: warnaPutaran(p.warna, i) });
    lalu = n;
  }
  const catatan = [];
  if (ubin) pasangMozaik(p, putaran, kidal, catatan);
  else if (chart && p.motif && p.hias !== 'polos') lilit(p, putaran, chart, kidal, catatan);

  const maks = Math.max(...putaran.map(x => x.n));
  let isi = 0;
  if (p.isi) { const iMaks = putaran.findLastIndex(x => x.n === maks); isi = (putaran.find((x, i) => i > iMaks && x.n <= maks * .6) || putaran.at(-1)).no; }

  return { ...bentukJadi(putaran, rantai, lt, tb, Math.min(6, Math.round(N / 5))), putaran, rantai, tutup, isi, catatan, ...(p.biji && taburBiji(p, putaran)), ...(ubin && { arti: 'BLO = tusuk di helai belakang saja, dc turun = tusukan panjang ke helai depan, 2 putaran di bawah.' }) };
}

// Bentuk jadi, dihitung balik dari jumlah tusukan (bukan dari ukuran yang diminta).
function bentukJadi(putaran, rantai, lt, tb, halus) {
  let r = [rantai || 0, ...putaran.map(x => x.n)].map(n => n * lt / (2 * Math.PI));
  for (let u = halus; u > 0; u--) r = r.map((v, i) => i && i < r.length - 1 ? (r[i - 1] + 2 * v + r[i + 1]) / 4 : v);
  const y = [0];
  for (let i = 1; i < r.length; i++) y.push(y[i - 1] + Math.sqrt(Math.max(0, tb * tb - (r[i] - r[i - 1]) ** 2)));
  return { lt, tb, r, y, total: putaran.reduce((s, x) => s + x.n, 0), jadi: { w: Math.max(...putaran.map(x => x.n)) * lt / Math.PI, h: y.at(-1) } };
}

export function warnaPutaran(warna, no) {
  let hex = warna[0].hex;
  for (const w of warna) if (w.dari <= no) hex = w.hex;
  return hex;
}

// Arah kerja dilihat dari depan: +1 = kanan ke kiri (tangan kanan, mulai dari bawah).
export const arahKerja = (p, kidal) => (p.dari === 'atas' ? -1 : 1) * (kidal ? -1 : 1);

// Deretan putaran terpanjang yang jumlah tusukannya tetap.
function dinding(putaran) {
  let a = 0, b = -1;
  for (let i = 1, awal = 1; i <= putaran.length; i++) {
    if (i === putaran.length || putaran[i].jenis !== null) { if (i - 1 - awal > b - a) { a = awal; b = i - 1; } awal = i + 1; }
  }
  return [a, b];
}

// Mozaik keliling: dipasang di bagian dinding yang warnanya paling banyak, tepi atas dan bawah tetap polos.
function pasangMozaik(p, putaran, kidal, catatan) {
  const [a, b] = dinding(putaran), D = putaran.slice(a, b + 1), jml = {}; for (const q of D) jml[q.hex] = (jml[q.hex] || 0) + 1;
  const hex = Object.keys(jml).sort((x, y) => jml[y] - jml[x])[0], zona = D.filter(q => q.hex === hex), u = p.mozaik, kanan = arahKerja(p, kidal) > 0;
  if (zona.length < 4) return void catatan.push('Mozaik butuh dinding lurus minimal 4 putaran.');
  zona.forEach((q, j) => {
    if (j % 2) q.hex = u.hex;
    const langkah = Array.from({ length: q.n }, (_, k) => j > 1 && balik(u, j - 1, kanan ? q.n - 1 - k : k) ? 'turun' : 'sc');
    Object.assign(q, { tusuk: langkah.map((op, k) => ({ op, asal: [k] })), ...tulisLangkah(langkah, { blo: j > 0 }) });
    if (j === 1) q.catatan = 'Mozaik mulai di sini. Ganti warna tiap putaran, benang yang tidak dipakai dibawa naik di dalam. Semua tusuk biasa masuk di helai belakang saja (BLO).';
    if (j === 2) q.catatan = 'dc turun masuk ke helai depan yang masih kosong, 2 putaran di bawah. Helai belakang di bawahnya dilewati.';
  });
}

// Biji: jahitan pendek yang disulam setelah buahnya jadi, berselang-seling.
function taburBiji(p, putaran) {
  const biji = []; let baris = 0;
  for (let i = 3; i < putaran.length - 5; i += 3, baris++) {
    const { no, n } = putaran[i], m = Math.max(3, Math.round(n / 5)); for (let j = 0; j < m; j++) biji.push({ no, k: Math.floor((j + (baris % 2 ? .75 : .25)) * n / m) });
  }
  const per = {}; for (const x of biji) (per[x.no] ??= []).push(x);
  return { biji, penutup: `${penutup(p, { tutup: p.buka < .05, putaran })} Lalu sulam biji ${namaWarna([p.biji.hex]).get(p.biji.hex)}, satu jahitan pendek per biji: ${Object.entries(per).map(([no, b]) => `R${no} di tusukan ${b.map(x => x.k + 1).join(', ')}`).join('; ')}.` };
}

// Tempelkan chart ke putaran yang jumlah tusukannya tetap; warna 0 = warna dasar bagian.
function lilit(p, putaran, c, kidal, catatan) {
  const [a, b] = dinding(putaran);
  if (b < a) return void catatan.push('Motif butuh dinding lurus. Bagian ini tidak punya putaran dengan jumlah tusukan tetap.');
  const naik = p.dari === 'atas' ? -p.motif.naik : p.motif.naik;
  const mulai = Math.round((a + b + 1 - c.h) / 2) + naik;
  let hilang = 0;
  for (let i = 0; i < c.h; i++) {
    const q = putaran[mulai + i];
    if (!q || q.jenis !== null) { hilang++; continue; }
    const br = p.dari === 'atas' ? i : c.h - 1 - i, x0 = Math.floor((q.n - c.w) / 2) + p.motif.geser;
    const kanan = arahKerja(p, kidal) > 0;
    q.sel = Array.from({ length: q.n }, (_, k) => {
      let kol = (kanan ? q.n - 1 - k : k) - x0;
      kol = p.motif.ulang ? ((kol % c.w) + c.w) % c.w : ((kol % q.n) + q.n) % q.n;
      const v = kol < c.w ? parseInt(c.sel[br * c.w + kol], 36) : 0;
      return v ? c.pal[v] : q.hex;
    });
  }
  const n = putaran[a].n, tinta = Array.from({ length: c.w }, (_, x) => x).filter(x => Array.from({ length: c.h }, (_, y) => c.sel[y * c.w + x]).some(v => v !== '0')), lebar = tinta.length ? tinta.at(-1) - tinta[0] + 1 : 0;
  if (hilang) catatan.push(`${hilang} baris motif terpotong karena keluar dari dinding lurus.`);
  if (lebar > n) catatan.push(`${c.tulis ? 'Tulisan' : 'Motif'} (${lebar} tusukan) lebih lebar dari keliling (${n} tusukan), ujungnya terpotong.${c.tulis ? ' Pendekkan teksnya atau kecilkan ukurannya.' : ''}`);
  else if (p.motif.ulang && n % c.w) catatan.push(`Motif berulang tidak pas: ${n} tusukan tidak habis dibagi ${c.w}. Sambungannya akan terlihat di belakang.`);
}

// Tiap tusukan hasil, urut pengerjaan, beserta lubang asalnya di putaran sebelumnya.
export function urutkanTusukan(h) {
  if (h.tusukan) return h.tusukan;
  const hasil = [];
  for (const q of h.putaran) {
    let k = 0, lubang = 0;
    const taruh = (op, asal, diri, ke, penuh) => hasil.push({ no: q.no, k: k++, n: q.n, op, asal, diri, ke, penuh, hex: q.sel ? q.sel[k - 1] : q.hex }); // diri: lubangnya di putaran yang sama
    const sc = () => taruh('sc', [lubang++]);
    if (q.jenis === 'mr') { while (k < q.n) taruh('mr', []); continue; }
    if (q.tusuk) { for (const t of q.tusuk) taruh(t.op, t.asal, t.diri, t.ke, t.penuh); continue; }
    if (q.ops) {
      for (const { op, n } of q.ops) for (let i = 0; i < n; i++) {
        if (op === 'dec') { taruh('dec', [lubang, lubang + 1]); lubang += 2; }
        else if (op !== 'kaki') { for (const o of op === 'inc' ? ['inc', 'inc'] : op.split('+')) taruh(o, [lubang]); lubang++; }
      }
      continue;
    }
    for (let g = 0; g < q.d; g++) {
      for (let i = 0; i < q.base; i++) sc();
      if (q.jenis === 'inc') { taruh('inc', [lubang]); taruh('inc', [lubang++]); }
      else { taruh('dec', [lubang, lubang + 1]); lubang += 2; }
    }
    for (let i = 0; i < q.sisa; i++) sc();
  }
  return hasil;
}

// ---------- Instruksi tertulis ----------

const NAMA = { putih: '#ffffff', krem: '#f3e3c3', kuning: '#ffd02e', oranye: '#ff8a1f', merah: '#e0282e', marun: '#7d1128', 'merah muda': '#ff9ec4', fuchsia: '#e5338f', ungu: '#7a3fb5', lilac: '#c6a5e8', 'biru muda': '#8fcdf2', biru: '#2467d1', 'biru tua': '#17285c', toska: '#1fa7a0', 'hijau muda': '#a6e02b', hijau: '#2c9447', 'hijau tua': '#12452a', 'cokelat muda': '#c69467', cokelat: '#6e3b1f', 'abu-abu': '#9a9a9a', 'abu tua': '#4c4c50', hitam: '#141414' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const jarak = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;

export function namaWarna(daftar) {
  const peta = new Map(), pakai = {};
  for (const hex of daftar) {
    if (peta.has(hex)) continue;
    const x = rgb(hex), nama = Object.keys(NAMA).reduce((a, b) => jarak(rgb(NAMA[b]), x) < jarak(rgb(NAMA[a]), x) ? b : a);
    pakai[nama] = (pakai[nama] || 0) + 1;
    peta.set(hex, pakai[nama] > 1 ? `${nama} ${pakai[nama]}` : nama);
  }
  return peta;
}

const deret = a => { const o = []; for (const v of a) o.at(-1)?.v === v ? o.at(-1).n++ : o.push({ v, n: 1 }); return o; };

export function teksPutaran(q, nama) {
  if (q.teks) return q.teks;
  if (q.jenis === 'mr') return `${q.n} sc di magic ring`;
  if (q.sel) {
    const { isi, ulang } = deretWarna(q.sel), s = isi.map(x => `${x.n} sc ${nama.get(x.hex)}`).join(', ');
    return isi.length === 1 ? `${q.n} sc` : ulang > 1 ? `(${s}) x ${ulang}` : s;
  }
  if (!q.jenis) return `${q.n} sc`;
  if (q.ops) return q.ops.map(({ op, n }) => op.includes('+') ? `(${op.replace('+', ', ')}) di 1 lubang` : n > 1 ? `${n} ${op}` : op).join(', ');
  const inti = q.base ? `${q.base} sc, ${q.jenis}` : q.jenis;
  return (q.d === 1 ? inti : q.base ? `(${inti}) x ${q.d}` : `${inti} x ${q.d}`) + (q.sisa ? `, ${q.sisa} sc` : '');
}

// Kalimat biasa untuk yang belum hafal singkatan.
const TUSUK = n => `${n} tusuk biasa`, INC = '2 tusukan di satu lubang', DEC = 'gabungkan 2 lubang jadi 1 tusukan';
const besar = s => s[0].toUpperCase() + s.slice(1);
export const urutanPutaran = q => q.urutan ?? q.ops?.map(({ op, n }) => besar({ sc: TUSUK(n), inc: INC, dec: DEC, puff: '1 puff', kaki: 'buat 1 kaki', 'puff+sc': '1 puff dan 1 tusuk biasa di lubang yang sama', 'sc+puff': '1 tusuk biasa dan 1 puff di lubang yang sama' }[op] + (n > 1 && op !== 'sc' ? `, ${n} kali` : ''))) ?? null;
export function kalimatPutaran(q) {
  if (q.kalimat) return q.kalimat;
  if (q.urutan) return q.urutan.join('. ') + '.';
  if (q.jenis === 'mr') return `Buat magic ring, lalu ${TUSUK(q.n)} di dalamnya.`;
  if (!q.jenis) return `Tusuk biasa sampai keliling, ${q.n} tusukan.`;
  if (q.ops) return urutanPutaran(q).join('. ') + '.';
  const X = q.jenis === 'inc' ? INC : DEC;
  return besar(q.base ? `${TUSUK(q.base)}, lalu ${X}` : X) + '.' + (q.d > 1 ? ` Ulangi sampai ${q.d} kali.` : '') + (q.sisa ? ` Terakhir, ${TUSUK(q.sisa)}.` : '');
}
// Urutan warna satu putaran bermotif: [{ n, hex }], diulang berapa kali.
export function deretWarna(sel) {
  let p = 1; while (sel.length % p || !sel.every((v, i) => v === sel[i % p])) p++;
  return { isi: deret(sel.slice(0, p)).map(x => ({ n: x.n, hex: x.v })), ulang: sel.length / p };
}

export const warnaBentuk = h => h.warna ?? [...new Set(h.putaran.flatMap(q => q.sel || [q.hex]))];

export const CATATAN_SESUAI = '* Disesuaikan, bukan dari catatan pola aslinya.';
export function teksBentuk(p, h) {
  if (h.peta) return teksGranny(p, h);
  const nama = namaWarna(warnaBentuk(h)), out = [`${p.nama}${p.n > 1 ? ` (buat ${p.n})` : ''}`];
  out.push(`Mulai dari ${p.dari}. Warna: ${[...nama.values()].join(', ')}.`);
  if (h.rantai) out.push(`Awal: rantai ${h.rantai}, sambung jadi lingkaran.`);
  let hex = null;
  for (let i = 0; i < h.putaran.length;) {
    const q = h.putaran[i], isi = teksPutaran(q, nama);
    let j = i + 1;
    while (j < h.putaran.length && !h.putaran[j].jenis && !q.jenis && teksPutaran(h.putaran[j], nama) === isi && h.putaran[j].hex === q.hex && h.putaran[j].no !== h.isi && h.putaran[j].sesuai === q.sesuai) j++;
    if (q.hex !== hex) { out.push(`Pakai benang ${nama.get(q.hex)}:`); hex = q.hex; }
    if (q.no === h.isi) out.push('Mulai isi dakron.');
    out.push(`R${q.no}${j - i > 1 ? `-${h.putaran[j - 1].no}` : ''}: ${isi} [${q.n}]${q.sesuai ? ' *' : ''}`);
    if (q.catatan) out.push(`  ${q.catatan}`);
    i = j;
  }
  out.push(penutup(p, h));
  if (h.cara) out.push(`${h.cara.judul}: ${h.cara.langkah.join('. ')}.`);
  if (h.arti) out.push(h.arti);
  if (h.putaran.some(q => q.sesuai)) out.push(CATATAN_SESUAI);
  return out.join('\n');
}
export const penutup = (p, h) => h.penutup ?? (h.tutup
  ? `Gunting benang, tarik lewat ${h.putaran.at(-1).n} tusukan terakhir, kencangkan sampai tertutup.`
  : 'Selesaikan dengan sl st, gunting benang. Sisakan panjang kalau mau dijahit.');

// Baris 1 di bawah. Bolak-balik: ganjil kanan ke kiri, genap sebaliknya. Memutar: selalu kanan ke kiri.
// Kalau ada bagian yang tidak dirajut, satu baris bisa jadi beberapa langkah (no = langkah, baris = baris di gambar).
export function barisChart(c, kidal = false) {
  const nama = namaWarna(c.pal);
  if (c.mode !== 'putar' && c.dasar !== 'mozaik') return langkahLembar(c, kidal).map(s => {
    const o = [];
    for (let i = 0; i < s.kotak.length; i++) {
      const t = s.kotak[i], hex = c.pal[t.v], l = o.at(-1), op = t.op === 'sc' ? undefined : t.op;
      if (op === 'inc' && l?.op === 'inc' && l.di === t.asal[0]) { l.jadi++; continue; }
      if ((!op || op === 'ch') && l && l.op === op && (op || l.hex === hex)) l.n++; else o.push({ n: 1, hex: op === 'ch' ? undefined : hex, ...(op && { op }), ...(op === 'inc' && { di: t.asal[0], jadi: 1 }) });
    }
    const kata = x => x.op === 'ch' ? `ch ${x.n}` : `${x.op ? x.jadi > 2 ? `${x.jadi} sc di satu lubang` : x.op : `${x.n} sc`} ${nama.get(x.hex)}`;
    return { no: s.no, baris: s.r + 1, bagian: s.bagian, n: s.kotak.length, arah: s.kanan ? 'kanan ke kiri' : 'kiri ke kanan', kanan: s.kanan, deret: o.map(({ di, jadi, ...x }) => jadi > 2 ? { ...x, jadi } : x), isi: o.map(kata).join(', '), catatan: [...s.catatan, ...(s.putus ? ['Setelah baris ini, gunting benang.'] : [])].join(' ') || undefined };
  });
  return Array.from({ length: c.h }, (_, i) => {
    const kanan = (c.mode === 'putar' || i % 2 === 0) !== kidal, umum = { no: i + 1, baris: i + 1, bagian: 1, n: c.w, arah: kanan ? 'kanan ke kiri' : 'kiri ke kanan', kanan };
    if (c.dasar === 'mozaik') {
      const hex = c.pal[(i >> 1) % 2], { teks: isi, urutan } = tulisLangkah(barisMozaik(c.ubin.mozaik, c.w, c.h, i, kanan), { balikan: i % 2 === 1 });
      return { ...umum, isi, urutan, hex, warna: nama.get(hex), catatan: i === 2 ? 'Rantai dibiarkan menggantung di depan tusukan yang dilewati.' : i === 4 ? 'dc turun masuk ke tusukan yang tadi dilewati, di depan rantainya.' : i ? undefined : 'Mozaik: tiap warna dipakai 2 baris, lalu ganti. Benang yang tidak dipakai dibawa naik di pinggir, tidak perlu digunting.' };
    }
    const sel = [...c.sel.slice((c.h - 1 - i) * c.w, (c.h - i) * c.w)]; if (kanan) sel.reverse();
    return { ...umum, deret: deret(sel).map(x => ({ n: x.n, hex: c.pal[parseInt(x.v, 36)] })), isi: deret(sel).map(x => `${x.n} sc ${nama.get(c.pal[parseInt(x.v, 36)])}`).join(', ') };
  });
}
const awalChart = c => adaKosong(c) ? (s => s.b - s.a)(langkahLembar(c)[0]) : c.w;
export const pembuka = c => c.mode === 'putar' ? `Awal: rantai ${c.w}, sambung jadi lingkaran.` : `Awal: rantai ${awalChart(c) + 1}, mulai dari rantai ke-2 dari hakpen. Tiap akhir baris ch 1, lalu balik.`;
export const penutupChart = c => adaKosong(c) && c.bentuk === 'kupluk' ? `Gunting benang, sisakan yang panjang. Jahit pinggir tiap ujung ke ujung di sebelahnya sampai ${UJUNG} sela tertutup, lalu jahit sisi kiri ke sisi kanan. Terakhir, tarik benang lewat puncaknya, kencangkan, dan ikat di dalam.` : 'Gunting benang, rapikan ujungnya.';
export function teksChart(c, kidal) {
  const B = barisChart(c, kidal), bagian = B.at(-1).bagian;
  return [c.nama, `${c.w} tusukan x ${c.h} baris.`, pembuka(c), ...B.flatMap((b, i) => [...(bagian > 1 && b.bagian !== B[i - 1]?.bagian ? [`Bagian ${b.bagian} dari ${bagian}:`] : []), `B${b.baris} (${b.arah})${b.warna ? `, benang ${b.warna}` : ''}: ${b.isi} [${b.n}]`, ...(b.catatan && c.dasar !== 'mozaik' ? [`  ${b.catatan}`] : [])]), penutupChart(c), ...(c.dasar === 'mozaik' ? ['Tiap warna dipakai 2 baris. dc turun = tusukan panjang ke tusukan yang tadi dilewati, di depan rantai.'] : [])].join('\n');
}

// ---------- Alat gambar ----------

const huruf = v => v.toString(36);
export const chartKosong = (nama, w, h, pal, mode = 'datar') => ({ id: idBaru(), jenis: 'gambar', nama, w, h, pal, mode, sel: '0'.repeat(w * h) });
export const cat = (c, x, y, v) => { delete c.dasar; const i = y * c.w + x; c.sel = c.sel.slice(0, i) + huruf(v) + c.sel.slice(i + 1); };
export function isiArea(c, x, y, v) {
  const s = [...c.sel], lama = s[y * c.w + x], baru = huruf(v), antre = [[x, y]];
  if (lama === baru) return;
  delete c.dasar;
  while (antre.length) {
    const [a, b] = antre.pop();
    if (a < 0 || b < 0 || a >= c.w || b >= c.h || s[b * c.w + a] !== lama) continue;
    s[b * c.w + a] = baru;
    antre.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  c.sel = s.join('');
}
const petakan = (c, w, h, f) => { delete c.dasar; let s = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = f(x, y); s += a >= 0 && b >= 0 && a < c.w && b < c.h ? c.sel[b * c.w + a] : '0'; } c.sel = s; c.w = w; c.h = h; };
export const cermin = c => { satukan(c); petakan(c, c.w, c.h, (x, y) => [c.w - 1 - x, y]); if (c.kosong) { c.kosong = c.kosong.match(new RegExp(`.{${c.w}}`, 'g')).map(b => [...b].reverse().join('')).join(''); c.tangan = true; } };
export function ubahUkuran(c, w, h) { // gambar tetap di tengah
  w = batas(Math.round(w), 1, MAKS_LEBAR, c.w); h = batas(Math.round(h), 1, MAKS_SISI, c.h);
  const dx = Math.floor((w - c.w) / 2), dy = Math.floor((h - c.h) / 2);
  const lama = { w: c.w, h: c.h }; petakan(c, w, h, (x, y) => [x - dx, y - dy]); sesuaikan(c, lama, [dx, dy]);
}

// Huruf 5x7, satu karakter base32 per baris.
const FONT = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '♥': 'avvve40', '-': '000e000', '.': '00000cc', '!': '4444404', '&': 'cik8lid' };
export function hurufKotak(teks) {
  const t = [...teks.toUpperCase().replaceAll('<3', '♥')].filter(x => x === ' ' || FONT[x]);
  if (!t.some(x => x !== ' ')) return null;
  return Array.from({ length: 7 }, (_, r) => t.map(k => k === ' ' ? '00' : parseInt(FONT[k][r], 32).toString(2).padStart(5, '0')).join('0'));
}
// Font piksel hanya bagus di kelipatan bulat, jadi pilih kelipatan yang terdekat dengan tinggi yang diminta.
export function perbesar(b, tinggi) {
  if (!b) return null; const k = Math.max(1, Math.round(tinggi / b.length));
  return b.flatMap(s => Array(k).fill([...s].map(x => x.repeat(k)).join('')));
}
// Piksel (0-255) jadi kotak: dipotong pas, lalu kotak terisi kalau cukup banyak tertutup tinta.
export function kotakkan(alfa, W, { sel, baris, banding = 1 }) {
  const H = alfa.length / W; let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alfa[y * W + x] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return null;
  const th = sel || (y1 - y0 + 1) / baris, lb = sel || th * banding, n = Math.max(1, Math.round((y1 - y0 + 1) / th)), m = Math.max(1, Math.round((x1 - x0 + 1) / lb));
  return Array.from({ length: n }, (_, r) => Array.from({ length: m }, (_, k) => {
    let s = 0, j = 0;
    for (let y = Math.floor(y0 + r * th); y < y0 + (r + 1) * th && y < H; y++) for (let x = Math.floor(x0 + k * lb); x < x0 + (k + 1) * lb && x < W; x++) { s += alfa[y * W + x]; j++; }
    return j && s / j > 108 ? '1' : '0';
  }).join(''));
}
export function tempel(c, b, v) { // di tengah; kanvas dilebarkan kalau kurang
  const w = b?.[0].length, h = b?.length;
  if (!b || w + 2 > MAKS_LEBAR || h + 2 > MAKS_LEBAR) return false;
  if (w + 2 > c.w || h + 2 > c.h) ubahUkuran(c, Math.max(c.w, w + 2), Math.max(c.h, h + 2));
  const s = [...c.sel], x = Math.floor((c.w - w) / 2), y = Math.floor((c.h - h) / 2);
  b.forEach((r, j) => [...r].forEach((q, i) => { if (q === '1') s[(y + j) * c.w + x + i] = huruf(v); }));
  c.sel = s.join(''); delete c.dasar; return true;
}
// Menulis lagi mengganti tulisan terakhir, kecuali gambarnya sudah diubah sejak itu.
export function gantiTulisan(c, b, v) {
  const l = c.bekas, d = l?.hasil === c.sel ? { ...c, w: l.w, h: l.h, sel: l.sel } : { ...c }, { w, h, sel } = d;
  if (!tempel(d, b, v)) return false;
  Object.assign(c, { w: d.w, h: d.h, sel: d.sel, bekas: { w, h, sel, hasil: d.sel } }); return true;
}
export const tulis = (c, teks, v) => gantiTulisan(c, hurufKotak(teks), v);

// Ringkas piksel foto jadi k warna (k-means). Warna terbanyak jadi warna 0.
export function ringkasWarna(px, k) {
  const titik = []; for (let i = 0; i < px.length; i += 4) { const a = px[i + 3] / 255; titik.push([0, 1, 2].map(j => px[i + j] * a + 255 * (1 - a))); }
  const pusat = [titik[0]]; // titik terjauh berikutnya jadi awal: hasilnya selalu sama
  while (pusat.length < k) {
    let jauh = 0, pilih = null;
    for (const t of titik) { const d = Math.min(...pusat.map(p => jarak(p, t))); if (d > jauh) { jauh = d; pilih = t; } }
    if (!pilih) break;
    pusat.push(pilih);
  }
  let idx = [];
  for (let u = 0; u < 12; u++) {
    idx = titik.map(t => pusat.reduce((b, p, i) => jarak(p, t) < jarak(pusat[b], t) ? i : b, 0));
    const jml = pusat.map(() => [0, 0, 0, 0]);
    titik.forEach((t, i) => { const j = jml[idx[i]]; j[0] += t[0]; j[1] += t[1]; j[2] += t[2]; j[3]++; });
    jml.forEach((j, i) => { if (j[3]) pusat[i] = [j[0] / j[3], j[1] / j[3], j[2] / j[3]]; });
  }
  const isi = pusat.map((_, i) => idx.filter(x => x === i).length), urut = pusat.map((_, i) => i).filter(i => isi[i]).sort((a, b) => isi[b] - isi[a]);
  return { pal: urut.map(i => '#' + pusat[i].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')), sel: idx.map(i => huruf(urut.indexOf(i))).join('') };
}

// ---------- Data tersimpan / kode cadangan: jangan percaya isinya ----------

const teks = (v, d) => typeof v === 'string' && v.trim() ? v.slice(0, 60) : d;
const hexOk = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
const pilih = (v, d, ...a) => a.includes(v) ? v : d;
const daftar = v => Array.isArray(v) ? v : [];

const DASAR = ['garis', 'hati', 'polos', 'mozaik', 'sendiri'];
export function rapikanBentuk(p = {}) {
  const w = batas(p.w, .5, 60, 8);
  const warna = daftar(p.warna).slice(0, 60).map(x => ({ dari: Math.round(batas(x?.dari, 1, MAKS_PUTARAN, 1)), hex: hexOk(x?.hex, '#ff9ec4'), s: teks(x?.s, undefined) })).sort((a, b) => a.dari - b.dari);
  if (!warna.length) warna.push({ dari: 1, hex: '#ff9ec4' });
  const kardigan = p.tipe === 'granny' || p.tipe === 'rakit'; if (kardigan) { BENANG_KARDIGAN.slice(0, p.tipe === 'rakit' ? 1 : 5).forEach(([hex, s], i) => { warna[i] = { dari: 1, hex: daftar(p.warna)[i] ? warna[i].hex : hex, s }; }); warna.length = p.tipe === 'rakit' ? 1 : 5; }
  warna[0].dari = 1;
  const pola = p.tipe === 'jaring' ? rapikanPola(p.pola) : undefined, m = p.motif, tetap = p.tipe === 'tetap' && Object.hasOwn(RESEP, p.resep);
  return {
    id: teks(p.id, idBaru()), jenis: 'bentuk', nama: teks(p.nama, 'Bagian'), tipe: tetap ? 'tetap' : pilih(p.tipe, 'bola', ...Object.keys(TIPE), 'jaring', 'daun', 'granny', 'rakit'), resep: tetap ? p.resep : undefined,
    w, w2: batas(p.w2, 0, 60, w / 2), h: batas(p.h, .5, 80, 8), buka: batas(p.buka, 0, 60, 0), rantai: !!p.rantai, dari: pilih(p.dari, 'bawah', 'atas'), pas: !!p.pas, isi: p.isi !== false,
    n: p.n === 2 ? 2 : 1, warna, titik: Array.from({ length: JML_TITIK }, (_, i) => batas(p.titik?.[i], 0, 1, .7)),
    x: batas(p.x, -60, 60, 0), y: batas(p.y, -60, 100, 0), z: batas(p.z, -60, 60, 0), miring: batas(p.miring, -180, 180, 0),
    motif: m && typeof m === 'object' ? { id: teks(m.id, ''), naik: Math.round(batas(m.naik, -200, 200, 0)), geser: Math.round(batas(m.geser, -300, 300, 0)), ulang: !!m.ulang } : null,
    hias: pilih(p.hias, undefined, 'tulisan', 'mozaik', 'polos'), mozaik: p.hias && p.mozaik ? { ...rapikanUbin(p.mozaik, true), hex: hexOk(p.mozaik.hex, '#7d1128') } : undefined, biji: p.biji ? { hex: hexOk(p.biji.hex, '#141414') } : undefined,
    ...(p.tipe === 'jaring' && { lubang: Math.round(batas(p.lubang, 1, 3, 2)), tali: batas(p.tali, 0, 150, 35), pola, corak: pilih(p.corak, 'polos', ...Object.keys(CORAK), ...(pola ? ['sendiri'] : [])) }), ...(kardigan && rapikanKardigan(p, p.tipe)),
  };
}
export function rapikanGambar(c = {}) {
  const w = Math.round(batas(c.w, 1, MAKS_LEBAR, 20)), h = Math.round(batas(c.h, 1, MAKS_SISI, 20));
  const pal = daftar(c.pal).slice(0, 36).map(x => hexOk(x, '#ffffff')); while (pal.length < 2) pal.push(pal.length ? '#141414' : '#ffffff');
  const s = typeof c.sel === 'string' ? c.sel : '';
  const sel = Array.from({ length: w * h }, (_, i) => { const v = parseInt(s[i], 36); return v < pal.length ? huruf(v) : '0'; }).join('');
  const g = { id: teks(c.id, idBaru()), jenis: 'gambar', nama: teks(c.nama, 'Gambar'), w, h, pal, mode: pilih(c.mode, 'datar', 'putar'), sel };
  g.ubin = {}; for (const k of ['mozaik', 'sendiri']) if (c.ubin?.[k]) g.ubin[k] = rapikanUbin(c.ubin[k], k === 'mozaik');
  if (DASAR.includes(c.dasar) && (!['mozaik', 'sendiri'].includes(c.dasar) || g.ubin[c.dasar])) g.dasar = c.dasar;
  if (c.asli === 'garis' || c.asli === 'hati') g.asli = c.asli; else if (g.dasar === 'garis' || g.dasar === 'hati') g.asli = g.dasar;
  if (Array.isArray(c.palS)) g.palS = pal.map((_, i) => teks(c.palS[i], null));
  if (c.tulis && typeof c.tulis === 'object') g.tulis = { teks: typeof c.tulis.teks === 'string' ? c.tulis.teks.slice(0, 30) : '', font: teks(c.tulis.font, 'kotak'), tinggi: Math.round(batas(c.tulis.tinggi, 5, 80, 7)) };
  rapikanLembar(c, g);
  if (c.bekas?.hasil === sel) { const l = rapikanGambar({ w: c.bekas.w, h: c.bekas.h, sel: c.bekas.sel, pal }); g.bekas = { w: l.w, h: l.h, sel: l.sel, hasil: sel }; }
  return g;
}
export function rapikanProyek(p) {
  if (!p || !Array.isArray(p.item) || !p.item.length) throw new Error('Isinya bukan proyek pola.');
  const item = p.item.slice(0, 60).map(x => x?.jenis === 'gambar' ? rapikanGambar(x) : rapikanBentuk(x ?? {}));
  const prog = {}; for (const i of item) prog[i.id] = Math.round(batas(p.prog?.[i.id], 0, 2000, 0));
  return { id: teks(p.id, idBaru()), nama: teks(p.nama, 'Proyek'), asal: teks(p.asal, undefined), tus: batas(p.tus, 5, 80, 24), bar: batas(p.bar, 5, 80, 26), item, prog };
}

// ---------- Pengaturan mudah: satu proyek sekaligus ----------

const bentukUkur = P => P.item.filter(i => i.jenis === 'bentuk' && !['tetap', 'granny', 'rakit'].includes(i.tipe));
export const chartMotif = P => new Set(P.item.map(i => i.motif?.id).filter(Boolean));
export function tinggiProyek(P) {
  const b = bentukUkur(P); return b.length ? Math.max(...b.map(i => i.y + i.h)) - Math.min(...b.map(i => i.y)) : 0;
}
const geserWarna = (i, f) => i.warna.forEach(w => { w.dari = 1 + Math.round((w.dari - 1) * f); });
export function skalaProyek(P, f) {
  for (const i of bentukUkur(P)) { for (const k of ['w', 'w2', 'h', 'buka', 'x', 'y', 'z']) i[k] = Math.round(i[k] * f * 100) / 100; geserWarna(i, f); }
}
// Ganti tebal benang tanpa mengubah ukuran jadi. gambarUlang(jenis, w, h) membuat lagi motif dasar chart.
export function gantiBenang(P, tus, bar, gambarUlang) {
  const fx = tus / P.tus, fy = bar / P.bar; P.tus = tus; P.bar = bar;
  for (const i of P.item) {
    if (i.jenis === 'bentuk') { if (i.tipe !== 'tetap') geserWarna(i, fy); }
    else if (i.dasar) ukuranDasar(i, i.w * fx, i.h * fy, gambarUlang);
  }
}
export function ukuranDasar(c, w, h, gambarUlang) {
  const lama = { w: c.w, h: c.h }; c.w = batas(Math.round(w), 6, MAKS_LEBAR, c.w); if (c.bentuk === 'kupluk' && !c.tangan && bisaKosong(c)) c.w = Math.min(MAKS_LEBAR - MAKS_LEBAR % UJUNG, Math.max(4 * UJUNG, Math.round(c.w / UJUNG) * UJUNG)); c.h = batas(Math.round(h), 6, MAKS_SISI, c.h); c.sel = gambarUlang(c.dasar, c.w, c.h, c.ubin?.[c.dasar]);
  if (lama.w !== c.w || lama.h !== c.h) sesuaikan(c, lama);
}
// Warna yang dipakai bersama jadi satu tombol: [{ nama, hex, ubah(hex) }].
export function kelompokWarna(P) {
  const m = new Map(), motif = chartMotif(P), padam = new Set(P.item.filter(i => i.motif && (i.hias === 'mozaik' || i.hias === 'polos')).map(i => i.motif.id));
  const tambah = (s, hex, ubah) => { const k = s ? 's' + s : hex; if (!m.has(k)) m.set(k, { nama: s, hex, pakai: [] }); m.get(k).pakai.push(ubah); };
  for (const i of P.item) {
    if (i.jenis === 'bentuk') {
      i.warna.forEach(w => tambah(w.s, w.hex, v => { w.hex = v; }));
      if (i.hias === 'mozaik') tambah('Mozaik', i.mozaik.hex, v => { i.mozaik.hex = v; });
      if (i.biji) tambah('Biji', i.biji.hex, v => { i.biji.hex = v; });
    } else if (!padam.has(i.id)) {
      const dipakai = i.tempel?.length && bisaKosong(i) ? new Set(i.tempel.flatMap(t => [...t.sel].map(v => parseInt(v, 36)))) : new Set(), n = { mozaik: 2, polos: 1 }[i.dasar] ?? i.pal.length, umum = i.asli && i.dasar !== i.asli; // nama warna hanya cocok untuk motif aslinya
      i.pal.forEach((h, k) => { if (k >= n && !dipakai.has(k)) return; if (k || !motif.has(i.id)) tambah(umum ? `Warna ${k + 1}` : i.palS?.[k], h, v => { i.pal[k] = v; }); });
    }
  }
  return [...m.values()].map((x, i) => ({ nama: x.nama || `Warna ${i + 1}`, hex: x.hex, ubah: v => x.pakai.forEach(f => f(v)) }));
}

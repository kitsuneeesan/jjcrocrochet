// Template siap pakai. Ukuran dalam cm. s = nama warna yang muncul di langkah Atur.
import { rapikanProyek, chartKosong, gantiTulisan } from './pola.js';
import { buatKupluk } from './lembar.js';
import { ISI_AWAL, BENANG_KARDIGAN } from './kardigan.js';
import { UBIN, gambarMozaik, ulangUbin } from './mozaik.js';

const w = (hex, s, dari = 1) => ({ dari, hex, s });
const b = (nama, tipe, lebar, h, warna, lain = {}) => ({ jenis: 'bentuk', nama, tipe, w: lebar, h, warna: [warna].flat(), ...lain });

// "Halo" dengan font Sambung, sudah jadi kotak supaya template bisa dibuka tanpa internet.
const HALO = ['000000000000000000000000011000000', '000000000000110000000000111100000', '001111000001111000000000101100000', '011111000001101000000001101100000', '110011000011001000000001101100000', '100011000011011000000001101100000', '000011000111010000000011001000000', '000011000111110000000011011000000', '000111111111100001110011011011110', '001111111110000011111011110011111', '001111000110000110011011110110011', '000111000110000110110011100110011', '000110000110001110110011000110011', '000110000111001110110111001110011', '000110000011111111111111111111110', '000100000001110111011101111011100'];

// Motif yang bisa digambar ulang di ukuran berapa pun.
const HATI = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const MOTIF = {
  polos: () => () => 0,
  garis: () => (x, y) => ((x + y) % 14 < 3 ? 1 : (x + y) % 14 === 5 ? 2 : 0),
  hati: (W, H) => {
    const nx = Math.floor(W / 12), ny = Math.floor((H - 8) / 12), ox = Math.floor((W - nx * 12) / 2), oy = 4 + Math.floor((H - 8 - ny * 12) / 2);
    return (x, y) => {
      if (y < 4 || y >= H - 4) return (y < 4 ? y : H - 1 - y) % 4 < 2 ? 2 : 0;
      const kx = Math.floor((x - ox) / 12), ky = Math.floor((y - oy) / 12);
      if (kx < 0 || ky < 0 || kx >= nx || ky >= ny) return 0;
      return HATI[(y - oy) % 12 - 3]?.[(x - ox) % 12 - 2] === '1' ? ((kx + ky) % 2 ? 2 : 1) : 0;
    };
  },
};
export function gambarMotif(jenis, W, H, ubin) {
  if (jenis === 'mozaik') return gambarMozaik(ubin, W, H);
  if (jenis === 'sendiri') return ulangUbin(ubin, W, H);
  const f = MOTIF[jenis](W, H); let s = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s += f(x, y);
  return s;
}
const gambar = (nama, W, H, warna, dasar) => ({ ...chartKosong(nama, W, H, warna.map(x => x.hex)), palS: warna.map(x => x.s), sel: gambarMotif(dasar, W, H), dasar, asli: dasar });

export const CONTOH = {
  lembaran: ['Lembaran', 'Bentuk dan motif bebas', () => ({ item: [gambar('Lembaran', 96, 104, [w('#f3e3c3', 'Dasar'), w('#e0282e', 'Hati 1'), w('#1fa7a0', 'Hati 2 dan tepi')], 'hati')] })],
  kardigan: ['Kardigan', 'Kotak granny, 5 bagian', () => {
    const warna = BENANG_KARDIGAN.map(([hex, s]) => w(hex, s)), g = (nama, letak) => b(nama, 'granny', 48, 48, warna, { letak, kotak: ISI_AWAL[letak], isi: false });
    return { tus: 12.08, bar: 16, item: [g('Belakang', 'belakang'), g('Depan kanan', 'kanan'), g('Depan kiri', 'kiri'), g('Lengan kanan', 'lkanan'), g('Lengan kiri', 'lkiri'), b('Jahit dan pinggiran', 'rakit', 48, 48, warna.slice(0, 1), { isi: false })] };
  }],
  tumbler: ['Case tumbler', 'Tulis nama atau motif mozaik', () => {
    const c = chartKosong('Motif nama', 25, 11, ['#ff9ec4', '#7d1128'], 'putar'); gantiTulisan(c, HALO, 1);
    Object.assign(c, { palS: [null, 'Tulisan'], tulis: { teks: 'Halo', font: 'sambung', tinggi: 16 } });
    return { item: [b('Case', 'tabung', 7.6, 13, [w('#7d1128', 'Tepi'), w('#ff9ec4', 'Badan', 11), w('#7d1128', 'Tepi', 40)], { buka: 7.6, pas: true, isi: false, motif: { id: c.id, naik: 0, geser: 0, ulang: false }, hias: 'tulisan', mozaik: { ...UBIN.zigzag[1], hex: '#7d1128' } }), c] };
  }],
  jaring: ['Jaring tumbler', 'Bertali, pakai benang kaos', () => ({ tus: 8, bar: 9, item: [b('Jaring', 'jaring', 7.5, 20, w('#5f7f97', 'Benang'), { lubang: 2, tali: 35 })] })],
  keychain: ['Keychain stroberi', 'Paling cepat jadi', () => ({ item: [
    b('Buah', 'siluet', 4.6, 5, w('#e0282e', 'Buah'), { titik: [.18, .56, .8, .95, 1, .84, .3], biji: { hex: '#141414' } }),
    b('Daun', 'daun', 3.8, 1.35, w('#2c9447', 'Daun'), { dari: 'atas', isi: false, y: 4.65 }),
  ] })],
  buaya: ['Buaya', 'Punggung bertonjolan', () => ({ item: [b('Buaya', 'tetap', 2.6, 15, w('#ff86b8', 'Badan'), { resep: 'buaya' })] })],
  kupluk: ['Kupluk', 'Dirajut datar, lalu dijahit', () => ({ item: [{ ...gambar('Kupluk', 132, 57, [w('#f3e3c3', 'Dasar'), w('#e0282e', 'Hati 1'), w('#1fa7a0', 'Hati 2 dan tepi')], 'hati'), bentuk: 'kupluk', kosong: buatKupluk(132, 57) }] })],
  beruang: ['Boneka beruang', '7 bagian yang dijahit', () => {
    const bulu = (d = 1) => w('#c69467', 'Bulu', d), baju = d => w('#a6e02b', 'Baju', d), krem = () => w('#f3e3c3', 'Moncong dan telapak');
    return { item: [
      b('Kepala', 'bola', 8, 7, bulu(), { dari: 'atas', y: 8.6 }),
      b('Badan', 'siluet', 6.4, 7.4, [bulu(), baju(8)], { titik: [.55, .92, 1, .96, .84, .7, .55], buka: 3.2, y: 2 }),
      b('Kaki', 'siluet', 2.9, 4.4, [krem(), bulu(4)], { titik: [.7, 1, 1, .92, .86, .82, .7], n: 2, x: 1.75, buka: 1.8, z: .3 }),
      b('Tangan', 'siluet', 2.3, 5, [bulu(), baju(10)], { titik: [.6, 1, .95, .86, .8, .8, .7], n: 2, x: 3.6, y: 4, miring: 28, buka: 1.4 }),
      b('Telinga', 'bola', 2.7, 2.7, bulu(), { n: 2, x: 2.7, y: 13.6, isi: false }),
      b('Moncong', 'bola', 2.9, 2.2, krem(), { y: 9.9, z: 3.2 }),
      b('Mata', 'bola', 1.2, 1.2, w('#141414', 'Mata'), { n: 2, x: 1.6, y: 11.7, z: 3.75 }),
    ] };
  }],
  dasi: ['Dasi garis miring', 'Lembaran, bolak-balik', () => ({ item: [gambar('Dasi', 15, 130, [w('#17285c', 'Dasar'), w('#ffd02e', 'Garis tebal'), w('#ffffff', 'Garis tipis')], 'garis')] })],
};
export const buatContoh = k => rapikanProyek({ nama: CONTOH[k][0], asal: k, ...CONTOH[k][2]() });

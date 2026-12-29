// Ubah teks jadi kotak tusukan memakai macam-macam font.
import { hurufKotak, perbesar, kotakkan } from './pola.js';

// asli: ukuran piksel asli font piksel (digambar tepat di kisinya). tinggi: tinggi awal di Mode lengkap. ukuran: Kecil (paling kecil yang masih terbaca), Sedang, Besar.
export const FONT = {
  kotak: { nama: 'Kotak', tinggi: 7, ukuran: [7, 14, 21] },
  mini: { nama: 'Mini', css: '400', keluarga: 'Silkscreen', asli: 8, tinggi: 5, ukuran: [5, 10, 15] },
  game: { nama: 'Game', css: '400', keluarga: 'Press Start 2P', asli: 8, tinggi: 7, ukuran: [7, 14, 21] },
  ketik: { nama: 'Ketik', css: '400', keluarga: 'VT323', asli: 16, tinggi: 10, ukuran: [10, 20, 30] },
  bulat: { nama: 'Bulat', css: '600', keluarga: 'Fredoka', jarak: .06, tinggi: 13, ukuran: [11, 15, 20] },
  tebal: { nama: 'Tebal', css: '400', keluarga: 'Lilita One', jarak: .1, tinggi: 17, ukuran: [13, 17, 22] },
  komik: { nama: 'Komik', css: '400', keluarga: 'Bangers', jarak: .1, tinggi: 16, ukuran: [13, 17, 22] },
  klasik: { nama: 'Klasik', css: '700', keluarga: 'Zilla Slab', jarak: .06, tinggi: 16, ukuran: [13, 17, 22] },
  sambung: { nama: 'Sambung', css: '400', keluarga: 'Pacifico', tinggi: 18, ukuran: [16, 20, 24] },
  tangan: { nama: 'Tulisan tangan', css: '700', keluarga: 'Caveat', tinggi: 16, ukuran: [14, 18, 23] },
  gotik: { nama: 'Gotik', css: '700', keluarga: 'UnifrakturCook', tinggi: 18, ukuran: [15, 19, 24] },
};

let tautan = null;
export function siapkanFont() { // diunduh hanya saat panel gambar dibuka
  if (tautan) return tautan;
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?' + Object.values(FONT).filter(f => f.keluarga).map(f => `family=${f.keluarga.replaceAll(' ', '+')}${f.css === '400' ? '' : ':wght@' + f.css}`).join('&') + '&display=swap';
  tautan = new Promise((ya, tidak) => { l.onload = ya; l.onerror = () => { tautan = null; l.remove(); tidak(new Error('font')); }; });
  document.head.append(l); return tautan;
}

// Hasil: baris-baris '0101', atau null kalau tidak ada yang bisa ditulis. Error kalau font gagal diunduh.
export async function teksKeKotak(teks, kunci, tinggi, ukur) {
  const f = FONT[kunci]; teks = teks.trim().replaceAll('<3', '♥');
  if (!teks) return null;
  if (!f.keluarga) return perbesar(hurufKotak(teks), tinggi);
  await siapkanFont();
  const px = f.asli ? f.asli * 8 : 160, font = `${f.css} ${px}px "${f.keluarga}"`;
  if (!(await document.fonts.load(font, teks.replaceAll('♥', '') || 'a')).length) throw new Error('font');
  const jarak = px * (f.jarak || 0) + 'px'; // supaya huruf tebal tidak menempel
  const c = document.createElement('canvas'); let x = c.getContext('2d'); x.font = font; x.letterSpacing = jarak;
  const m = x.measureText(teks), kiri = Math.ceil(m.actualBoundingBoxLeft / px + 1) * px;
  c.width = Math.min(12000, Math.ceil(kiri + Math.max(m.width, m.actualBoundingBoxRight) + px)); c.height = px * 3;
  x = c.getContext('2d', { willReadFrequently: true }); x.font = font; x.letterSpacing = jarak; x.fillText(teks.replaceAll('♥', '♥\uFE0E'), kiri, px * 2);
  const d = x.getImageData(0, 0, c.width, c.height).data, alfa = new Uint8Array(c.width * c.height);
  for (let i = 0; i < alfa.length; i++) alfa[i] = d[i * 4 + 3];
  return f.asli ? perbesar(kotakkan(alfa, c.width, { sel: 8 }), tinggi) : kotakkan(alfa, c.width, { baris: tinggi, banding: ukur.bar / ukur.tus });
}

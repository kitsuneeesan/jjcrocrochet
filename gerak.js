// Tampilan dekat: contoh gerakan hakpen per jenis tusukan. Skema, bukan simulasi benang.
// Bawah layar = depan rajutan (sisi kamu), atas = belakang. Digambar untuk tangan kanan; kidal dicerminkan.

const AWAL = { hx: 200, tip: 188, yo: 0, y1: 226, a1: 1, y2: 212, a2: 0, y3: 200, a3: 0, l1: 0, tg: 0, r: 0, x2: 200, s1: 0, s2: 0, sd: 0, kx: 234, ky: 104, ax: 236, ay: 98, cr: 0, n: 0, atas: 0, c: 0, c1: 0, lama: 0, p: 0, sp: 0 };
const LOMPAT = ['tg', 'atas', 'c', 'c1', 'x2']; // berganti seketika, tidak dihaluskan

const tarik = [{ tip: 206 }, { tip: 186, yo: 0, a2: 1, y2: 212, y1: 240, ax: 200, ay: 128 }];
const sc = (jadi, kx, teks1 = 'Tusuk hakpen ke bawah dua helai V.') => [
  [teks1, [{ tip: 84, x2: 200, hx: 200 }]],
  ['Lilitkan benang ke hakpen (yarn over).', [{ yo: 1 }]],
  ['Tarik benang keluar. Sekarang ada 2 lingkaran di hakpen.', tarik],
  ['Lilitkan benang lagi.', [{ yo: 1, atas: 1, tip: 180 }]],
  ['Tarik lewat 2 lingkaran sekaligus. Satu sc jadi.', [{ tip: 268 }, { a2: 0, yo: 0, atas: 0, y1: 226, tip: 188, [jadi]: 1, kx, ky: 104, ax: kx + 2, ay: 98 }]],
];

export const GERAK = {
  mr: ['Magic ring', { cr: 55, s1: 0, a1: 0, kx: 200, ky: 150, ax: 200, ay: 146 }, [
    ['Lingkarkan benang jadi cincin. Ekor benang menggantung di bawah.', [{}]],
    ['Masukkan hakpen ke dalam cincin.', [{ tip: 84 }]],
    ['Lilitkan benang.', [{ yo: 1 }]],
    ['Tarik benang keluar dari cincin.', [{ tip: 206 }, { tip: 188, yo: 0, a1: 1, y1: 226, ax: 200, ay: 130 }]],
    ['Lilitkan benang, tarik lewat lingkaran. Ini rantai pengunci, tidak dihitung.', [{ yo: 1, atas: 1, tip: 184 }, { tip: 262 }, { tip: 188, yo: 0, atas: 0 }]],
    ['Buat sc pertama ke dalam cincin: tusuk, lilit, tarik, lilit, tarik lewat 2.', [{ tip: 84 }, { yo: 1 }, ...tarik, { yo: 1, atas: 1, tip: 180 }, { tip: 268 }, { a2: 0, yo: 0, atas: 0, y1: 226, tip: 188, n: 1 }]],
    ['Ulangi sampai ada 6 sc di dalam cincin.', [2, 3, 4, 5, 6].flatMap(n => [{ tip: 84, yo: 1 }, { tip: 188, yo: 0, n }])],
    ['Tarik ekor benang. Lubangnya menutup, putaran 1 selesai.', [{ tip: 188 }, { cr: 14 }]],
  ]],
  sc: ['sc (tusuk tunggal)', {}, sc('s1', 174)],
  inc: ['inc (tambah)', {}, [
    ['Buat satu sc seperti biasa.', sc('s1', 174).flatMap(x => x[1])],
    ...sc('s2', 114, 'Tusuk lagi ke lubang yang sama.').map((x, i) => i === 4 ? ['Tarik lewat 2 lingkaran. Dua sc di satu lubang: satu inc jadi.', x[1]] : x),
  ]],
  dec: ['dec (kurang)', {}, [
    ['Tusuk ke lubang pertama.', [{ tip: 84 }]],
    ['Lilit dan tarik keluar: 2 lingkaran. Jangan diselesaikan dulu.', [{ yo: 1 }, ...tarik]],
    ['Langsung tusuk ke lubang berikutnya.', [{ hx: 140, tip: 188 }, { tip: 84 }]],
    ['Lilit dan tarik keluar: 3 lingkaran di hakpen.', [{ yo: 1 }, { tip: 206 }, { tip: 176, yo: 0, a3: 1, y3: 200, y2: 218, y1: 242, ax: 140, ay: 128 }]],
    ['Lilitkan benang.', [{ yo: 1, atas: 1, tip: 170 }]],
    ['Tarik lewat 3 lingkaran. Dua lubang jadi satu tusukan: satu dec jadi.', [{ tip: 270 }, { a2: 0, a3: 0, yo: 0, atas: 0, y1: 226, tip: 188, sd: 1, kx: 144, ax: 146, ay: 98 }]],
  ]],
  puff: ['puff (tonjolan)', {}, [
    ['Lilitkan benang ke hakpen dulu, sebelum menusuk.', [{ yo: 1, atas: 1, tip: 176, y1: 262 }]],
    ['Tusuk ke lubang, lilit, tarik keluar benangnya sampai agak panjang. Ada 3 lingkaran.', [{ atas: 0, tip: 84, p: 1 }, { tip: 206 }, { tip: 172, yo: 0, p: 2, ax: 200, ay: 128 }]],
    ['Ulangi 2 kali lagi di lubang yang sama, sampai ada 7 lingkaran.', [{ yo: 1, tip: 84, p: 3 }, { tip: 172, yo: 0, p: 4 }, { yo: 1, tip: 84, p: 5 }, { tip: 172, yo: 0, p: 6 }]],
    ['Lilitkan benang, tarik lewat semua lingkaran sekaligus.', [{ yo: 1, atas: 1, tip: 166 }, { tip: 290 }, { p: 0, yo: 0, atas: 0, y1: 226, tip: 188, sp: 1, kx: 174, ax: 176, ay: 98 }]],
    ['Buat 1 rantai (ch 1) untuk mengunci. Puff-nya menonjol ke depan dan dihitung 1 tusukan.', [{ yo: 1, atas: 1, tip: 184 }, { tip: 262 }, { tip: 188, yo: 0, atas: 0 }]],
  ]],
  dc: ['dc (tusukan panjang)', { tg: 40, ky: 64, ay: 58 }, [
    ['Lilitkan benang ke hakpen dulu, sebelum menusuk.', [{ yo: 1, atas: 1, tip: 176, y1: 244 }, { yo: 0, atas: 0, l1: 1 }]],
    ['Tusuk ke lubang.', [{ tip: 84 }]],
    ['Lilit, tarik keluar. Sekarang ada 3 lingkaran di hakpen.', [{ yo: 1 }, { tip: 206 }, { tip: 180, yo: 0, a2: 1, y2: 210, ax: 200, ay: 128 }]],
    ['Lilit, tarik lewat 2 lingkaran. Sisa 2 lingkaran.', [{ yo: 1, atas: 1, tip: 172 }, { tip: 236 }, { l1: 0, yo: 0, atas: 0, tip: 182, y1: 234 }]],
    ['Lilit lagi, tarik lewat 2 lingkaran terakhir. Satu dc jadi.', [{ yo: 1, atas: 1, tip: 174 }, { tip: 268 }, { a2: 0, yo: 0, atas: 0, y1: 226, tip: 188, s1: 1, kx: 174, ky: 64, ax: 176, ay: 58 }]],
  ]],
  hdc: ['hdc (setengah panjang)', { tg: 20, ky: 84, ay: 78 }, [
    ['Lilitkan benang ke hakpen dulu, sebelum menusuk.', [{ yo: 1, atas: 1, tip: 176, y1: 244 }, { yo: 0, atas: 0, l1: 1 }]],
    ['Tusuk ke lubang.', [{ tip: 84 }]],
    ['Lilit, tarik keluar. Sekarang ada 3 lingkaran di hakpen.', [{ yo: 1 }, { tip: 206 }, { tip: 180, yo: 0, a2: 1, y2: 210, ax: 200, ay: 128 }]],
    ['Lilit lagi, tarik lewat 3 lingkaran sekaligus. Satu hdc jadi.', [{ yo: 1, atas: 1, tip: 172 }, { tip: 268 }, { a2: 0, l1: 0, yo: 0, atas: 0, y1: 226, tip: 188, s1: 1, kx: 174, ky: 84, ax: 176, ay: 78 }]],
  ]],
  tr: ['tr (tusukan ekstra panjang)', { tg: 56, ky: 48, ay: 42 }, [
    ['Lilitkan benang ke hakpen 2 kali, sebelum menusuk.', [{ yo: 1, atas: 1, tip: 176, y1: 250 }, { yo: 0, atas: 0, l1: 1 }, { yo: 1, atas: 1 }, { yo: 0, atas: 0, l1: 2 }]],
    ['Tusuk ke lubang.', [{ tip: 84 }]],
    ['Lilit, tarik keluar. Sekarang ada 4 lingkaran di hakpen.', [{ yo: 1 }, { tip: 206 }, { tip: 180, yo: 0, a2: 1, y2: 208, ax: 200, ay: 128 }]],
    ['Lilit, tarik lewat 2 lingkaran. Sisa 3 lingkaran.', [{ yo: 1, atas: 1, tip: 172 }, { tip: 232 }, { l1: 1, yo: 0, atas: 0, tip: 182, y1: 244 }]],
    ['Lilit, tarik lewat 2 lingkaran lagi. Sisa 2 lingkaran.', [{ yo: 1, atas: 1, tip: 172 }, { tip: 236 }, { l1: 0, yo: 0, atas: 0, tip: 182, y1: 234 }]],
    ['Lilit, tarik lewat 2 lingkaran terakhir. Satu tr jadi.', [{ yo: 1, atas: 1, tip: 174 }, { tip: 268 }, { a2: 0, yo: 0, atas: 0, y1: 226, tip: 188, s1: 1, kx: 174, ky: 48, ax: 176, ay: 42 }]],
  ]],
  ...Object.fromEntries([[2, 'kelopak 2 dc (dc2tog)'], [3, 'kelopak 3 dc (dc3tog)']].map(([n, nama]) => ['dc' + n, [nama, {}, [
    ...Array.from({ length: n }, (_, i) => [i ? `Buat dc ke-${i + 1} di lubang yang sama, berhenti di tempat yang sama. Ada ${i + 2} lingkaran.` : 'Lilit, tusuk, tarik keluar, lalu tarik lewat 2 lingkaran. Berhenti di sini, sisa 2 lingkaran.', [{ yo: 1, atas: 1, tip: 176, y1: 250 }, { atas: 0, tip: 84 }, { tip: 206 }, { tip: 178, yo: 0, p: i + 1, ax: 200, ay: 128 }]]),
    [`Lilitkan benang, tarik lewat ${n + 1} lingkaran sekaligus. ${n} dc jadi satu kelopak.`, [{ yo: 1, atas: 1, tip: 168 }, { tip: 284 }, { p: 0, yo: 0, atas: 0, y1: 226, tip: 188, sp: 1, kx: 174, ax: 176, ay: 98 }]],
  ]]])),
  slst: ['sl st (tusuk selip)', {}, [
    ['Tusuk hakpen ke lubang.', [{ tip: 84 }]],
    ['Lilitkan benang.', [{ yo: 1 }]],
    ['Tarik keluar, langsung lewat lingkaran di hakpen. Satu sl st jadi.', [{ tip: 206 }, { tip: 262 }, { yo: 0, tip: 188, r: 1, kx: 174, ax: 176, ay: 98 }]],
  ]],
  ch: ['ch (rantai)', {}, [
    ['Lilitkan benang ke hakpen.', [{ yo: 1, atas: 1, tip: 182 }]],
    ['Tarik lewat lingkaran di hakpen. Satu rantai jadi.', [{ tip: 262 }, { r: 1, yo: 0, atas: 0, tip: 188, kx: 174, ax: 176, ay: 98 }]],
    ['Ulangi sampai jumlah rantainya pas.', [{ yo: 1, atas: 1, tip: 182 }, { tip: 262 }, { r: 2, yo: 0, atas: 0, tip: 188, kx: 114, ax: 116, ay: 98 }]],
  ]],
  ganti: ['Ganti warna', {}, [
    ['Di sc terakhir warna lama: tusuk, lilit, tarik keluar.', [{ tip: 84 }, { yo: 1 }, ...tarik]],
    ['Berhenti saat ada 2 lingkaran. Lepaskan warna lama, ambil warna baru.', [{ tip: 186, c: 1, lama: 1 }]],
    ['Lilitkan warna baru.', [{ yo: 1, atas: 1, tip: 180 }]],
    ['Tarik warna baru lewat 2 lingkaran.', [{ tip: 268 }, { a2: 0, yo: 0, atas: 0, y1: 226, tip: 188, s1: 1, c1: 1, kx: 174, ax: 176, ay: 98 }]],
    ['Lingkaran di hakpen sudah warna baru. sc berikutnya memakai warna baru penuh.', [{}]],
  ]],
};

const gelap = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const untai = (d, hex, w = 10, a = 1) => a < .01 ? '' : `<g opacity="${a.toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="var(--garis)" stroke-width="${w + 4}"/><path d="${d}" stroke="${hex}" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-opacity=".28" stroke-width="${w * .28}"/></g>`;
const mata = (x, y, hex, a = 1, putar = '') => `<g ${putar}>${untai(`M${x + 30} ${y}C${x + 12} ${y - 17} ${x - 14} ${y - 15} ${x - 28} ${y - 3}`, hex, 10, a)}${untai(`M${x + 30} ${y}C${x + 12} ${y + 17} ${x - 14} ${y + 15} ${x - 28} ${y + 3}`, hex, 10, a)}</g>`;

export function lukis(s, warna) {
  const [A, B] = warna, W = s.c ? B : A, baru = gelap(A, 1), tua = gelap(A, .74), t = s.tip, x = s.hx, o = [];
  const cincin = s.cr > 0, g = s.tg, kaki = (dx, tx, a) => untai(`M${dx} 150C${dx - 4} ${132 - g / 2} ${tx - 12} ${126 - g / 2} ${tx - 12} ${112 - g}`, baru, 9, a) + untai(`M${dx} 150C${dx + 4} ${132 - g / 2} ${tx + 12} ${126 - g / 2} ${tx + 12} ${112 - g}`, baru, 9, a) + (g ? untai(`M${tx - 13} ${124 - g / 2}L${tx + 13} ${112 - g / 2}`, baru, 9, a) : '');
  const cy = 150 + s.cr; // pusat cincin
  if (!cincin) {
    for (let r = 0; r < 4; r++) for (let i = -1; i < 7; i++) { const vx = 20 + i * 60, vy = 186 + r * 38; o.push(`<path d="M${vx - 20} ${vy}L${vx} ${vy + 24}L${vx + 20} ${vy}" fill="none" stroke="${tua}" stroke-opacity=".38" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`); }
  } else {
    o.push(untai(`M200 ${cy + s.cr}C188 ${cy + s.cr + 24} 226 ${cy + s.cr + 40} 214 345`, A, 8));
    o.push(untai(`M${200 - s.cr} ${cy}A${s.cr} ${s.cr} 0 0 0 ${200 + s.cr} ${cy}`, A, 9));
  }
  const leher = [x + 9, t + 10], jalur = [s.ax + (leher[0] - s.ax) * s.yo, s.ay + (leher[1] - s.ay) * s.yo];
  const benang = untai(`M-10 40C60 30 ${jalur[0] - 90} ${jalur[1] - 26} ${jalur[0]} ${jalur[1]}`, W, 8) + (s.yo > .5 ? untai(`M${leher[0]} ${leher[1]}C${s.ax + 24} ${leher[1] + 10} ${s.ax + 20} ${s.ay} ${s.ax} ${s.ay}`, W, 8, (s.yo - .5) * 2 * (s.atas ? 0 : 1)) : '');
  if (s.lama) o.push(untai('M200 128C150 96 120 86 70 92', A, 8, s.lama));
  if (!s.atas) o.push(benang);
  // baris baru yang sudah jadi
  const depan = [];
  if (!cincin) for (const q of [380, 320, 260]) depan.push(kaki(q, q, 1), mata(q, 104 - g, baru));
  for (let i = 0; i < Math.ceil(s.r); i++) depan.push(mata(200 - i * 60, 104, baru, Math.min(1, s.r - i)));
  depan.push(kaki(200, 200, cincin ? 0 : s.s1), s.s1 && !cincin ? mata(200, 104 - g, baru, s.s1) : '', kaki(200, 140, s.s2), s.s2 ? mata(140, 104, baru, s.s2) : '');
  if (s.sd) depan.push(untai('M200 150C196 130 184 124 180 112', baru, 9, s.sd), untai('M140 150C144 130 156 124 160 112', baru, 9, s.sd), mata(170, 104, baru, s.sd));
  if (s.sp > .01) { for (const d of [-20, 20, -11, 11, 0]) depan.push(untai(`M200 152C${200 + d * 1.7} 138 ${200 + d * 1.5} 116 200 104`, baru, 11, s.sp)); depan.push(mata(200, 100, baru, s.sp)); }
  if (cincin) for (let i = 0; i < Math.ceil(s.n); i++) {
    const a = Math.min(1, s.n - i), p = `transform="rotate(${(s.n - i) * 60} 200 ${cy}) translate(0 ${0})"`;
    depan.push(`<g ${p}>${kaki(200, 200, a)}${mata(200, 104, baru, a)}</g>`);
  }
  o.push(...depan);
  const setengah = (y, hx, muka) => `M${hx - 19} ${y}C${hx - 17} ${y + (muka ? 13 : -11)} ${hx + 17} ${y + (muka ? 13 : -11)} ${hx + 19} ${y}`;
  const L = [[s.y1, s.a1, s.c1 ? B : A], [s.y2, s.a2, A], [s.y3, s.a3, A]];
  for (let i = 0; i < Math.ceil(s.l1); i++) L.push([s.y1 - 16 - i * 13, Math.min(1, s.l1 - i), A]);
  for (let i = 0; i < Math.ceil(s.p); i++) L.push([s.y1 - 10 - i * 10, Math.min(1, s.p - i), A]);
  if (s.p > .01) o.push(untai(`M${x + 12} ${s.y1 - 30}C${x + 18} 190 206 172 200 142`, A, 8, Math.min(1, s.p)));
  // sambungan lingkaran ke rajutan
  o.push(untai(`M${x + 17} ${s.y1}C${x + 60} ${s.y1 - 14} ${s.kx + 6} ${s.ky + 60} ${s.kx} ${s.ky}`, s.c1 ? B : A, 8, s.a1));
  if (s.a2 > .01) o.push(untai(`M${x + 14} ${s.y2 - 3}C${x + 20} ${s.y2 - 26} 204 176 200 142`, A, 8, s.a2));
  if (s.a3 > .01) o.push(untai(`M${x + 12} ${s.y3 - 4}C${x + 14} ${s.y3 - 22} 142 172 140 142`, A, 8, s.a3));
  for (const [y, a, w] of L) o.push(untai(setengah(y, x, false), w, 9, a));
  o.push(`<g transform="translate(${x} ${t})"><path d="M-8 40V24Q-8 19-1 16Q-10 11-8 1Q0-13 8 1V40Z" fill="var(--logam)" stroke="var(--garis)" stroke-width="2.5"/><path d="M-8 38V420H8V38" fill="var(--logam)" stroke="var(--garis)" stroke-width="2.5"/><rect x="-13" y="168" width="26" height="300" rx="11" fill="var(--aksen)" stroke="var(--garis)" stroke-width="2.5"/><path d="M4 4V160" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/></g>`);
  for (const [y, a, w] of L) o.push(untai(setengah(y, x, true), w, 9, a));
  if (s.yo > .3) o.push(untai(`M${x + 9} ${t + 10}Q${x} ${t + 23} ${x - 10} ${t + 14}`, W, 8, (s.yo - .3) / .7));
  // tepi baris lama: selalu di atas hakpen, jadi hakpen terlihat lewat di bawah V
  if (!cincin) for (const q of [20, 80, 140, 200, 260, 320, 380]) o.push(mata(q, 150, tua));
  else o.push(untai(`M${200 - s.cr} ${cy}A${s.cr} ${s.cr} 0 0 1 ${200 + s.cr} ${cy}`, A, 9));
  if (s.atas) o.push(benang, untai(`M${x + 9} ${t + 10}Q${x} ${t + 23} ${x - 10} ${t + 14}`, W, 8, s.yo));
  return o.join('');
}

// ---------- Gerakan menurut waktu, dipakai kotak kecil di panel animasi ----------
const simpanan = {};
function bingkai(jenis) { // semua gerakan satu jenis berurutan: [{ ke, dari, tuju, ms, diam }]
  if (simpanan[jenis]) return simpanan[jenis];
  const [, awal, langkah] = GERAK[jenis], o = []; let dari = { ...AWAL, ...awal };
  langkah.forEach(([, f], ke) => f.forEach((d, i) => { const tuju = { ...dari, ...d }; o.push({ ke, dari, tuju, ms: 400, diam: i === f.length - 1 ? 350 : 0 }); dari = tuju; }));
  return simpanan[jenis] = o;
}
// Potongan gerakan untuk satu tusukan: inc kedua mulai dari 'tusuk lagi', magic ring dibagi per tusukan.
export function potongan(jenis, k = 0, n = 1) {
  const b = bingkai(jenis), batas = (a, z) => [b.findIndex(x => x.ke === a), b.findLastIndex(x => x.ke === z) + 1];
  if (jenis === 'inc') return k ? batas(1, 5) : batas(0, 0);
  if (jenis === 'ch') return batas(0, 1);
  if (jenis !== 'mr') return [0, b.length];
  if (!k) return batas(0, 5); if (k === n - 1) return batas(7, 7);
  const [a] = batas(6, 6), i = Math.min(4, k - 1) * 2; return [a + i, a + i + 2];
}
export const lama = (jenis, [a, z]) => bingkai(jenis).slice(a, z).reduce((s, x) => s + x.ms + x.diam, 0);
export function gambarPada(svg, jenis, bagian, u, warna) { // u 0..1; hasilnya teks langkah yang sedang jalan
  let t = u * lama(jenis, bagian), x; for (x of bingkai(jenis).slice(...bagian)) { if (t < x.ms + x.diam) break; t -= x.ms + x.diam; }
  const f = Math.min(1, t / x.ms), e = f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2, s = {}; for (const k in x.tuju) s[k] = LOMPAT.includes(k) ? x.tuju[k] : x.dari[k] + (x.tuju[k] - x.dari[k]) * e;
  svg.innerHTML = lukis(u >= .999 ? x.tuju : s, warna); return GERAK[jenis][2][x.ke][0];
}

export function buatGerak(svg, saatLangkah) {
  let jenis = 'sc', ke = 0, warna = ['#ff9ec4', '#7d1128'], jalan = false, rangka = 0, kini = { ...AWAL };
  const keadaan = () => { // keadaan awal tiap langkah
    const [, awal, langkah] = GERAK[jenis], a = [{ ...AWAL, ...awal }];
    for (const [, f] of langkah) a.push(f.reduce((s, d) => ({ ...s, ...d }), a.at(-1)));
    return a;
  };
  const gambar = () => { svg.innerHTML = lukis(kini, warna); };
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  function mainkan(selesai) {
    cancelAnimationFrame(rangka);
    const urutan = GERAK[jenis][2][ke][1]; let dari = keadaan()[ke], i = 0, mulai = null;
    saatLangkah(ke);
    if (tenang.matches) { kini = keadaan()[ke + 1]; gambar(); if (selesai) rangka = setTimeout(selesai, 2500); return; }
    const maju = w => {
      mulai ??= w; const f = Math.min(1, (w - mulai) / 620), e = f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2, tuju = { ...dari, ...urutan[i] };
      kini = {}; for (const k in tuju) kini[k] = LOMPAT.includes(k) ? tuju[k] : dari[k] + (tuju[k] - dari[k]) * e;
      gambar();
      if (f < 1) return void (rangka = requestAnimationFrame(maju));
      dari = tuju; mulai = null;
      if (++i < urutan.length) rangka = requestAnimationFrame(maju);
      else if (selesai) { const t0 = w; const tunggu = w2 => { rangka = w2 - t0 > 900 ? (selesai(), rangka) : requestAnimationFrame(tunggu); }; rangka = requestAnimationFrame(tunggu); }
    };
    rangka = requestAnimationFrame(maju);
  }
  const henti = () => { cancelAnimationFrame(rangka); clearTimeout(rangka); };
  const lanjut = () => { ke = (ke + 1) % GERAK[jenis][2].length; if (jalan) mainkan(lanjut); };
  return {
    pilih(j) { henti(); jenis = j; ke = 0; kini = keadaan()[0]; gambar(); if (jalan) mainkan(lanjut); else saatLangkah(0); },
    ke(i) { henti(); jalan = false; ke = Math.max(0, Math.min(GERAK[jenis][2].length - 1, i)); mainkan(); },
    main(v) { henti(); jalan = v; if (v) mainkan(lanjut); },
    warna(a, b) { warna = [a, b]; gambar(); },
    get jalan() { return jalan; }, get jenis() { return jenis; }, get langkah() { return ke; },
  };
}

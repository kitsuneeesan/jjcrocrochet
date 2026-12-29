// Gambar kotak-kotak dan halaman untuk dicetak atau disimpan jadi PDF.
const kanvas = (w, h, s = 2) => { const c = document.createElement('canvas'), k = Math.min(s, 6000 / Math.max(w, h)); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };

export function gambarJala({ w, h, sel }, hex, mulai = 1) { // jaring dilihat dari depan: berwarna = tertutup, putih = terbuka. mulai: nomor putaran paling bawah, 0 = gambar kecil tanpa nomor
  const angka = !!mulai;
  const s = angka ? 22 : 8, T = angka ? 30 : 1, [c, x] = kanvas((w + .5) * s + 2 * T, h * s + 2, angka ? 2 : 4); x.lineWidth = 1; x.strokeStyle = angka ? '#777' : '#aaa'; x.font = '700 12px Noto Sans, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right';
  for (let r = 0; r < h; r++) {
    const no = h - r, y = 1 + r * s;
    for (let v = 0; v < w; v++) { const a = T + (v + (no % 2 ? 0 : .5)) * s; x.fillStyle = sel[r * w + v] === '1' ? hex : '#fff'; x.fillRect(a, y, s, s); x.strokeRect(a, y, s, s); }
    if (angka) { x.fillStyle = '#000'; x.fillText(`R${no + mulai - 1}`, T - 6, y + s / 2); }
  }
  return c.toDataURL();
}
export function gambarPetak(w, h, warna, { rasio = 1, kidal = false, angka = true } = {}) { // warna(kolom, baris dari atas): hex, atau null kalau tidak dirajut
  const s = 14, t = s * rasio, B = Math.max(w, h * rasio) > 70 ? 2 : 1, T = angka ? 30 * B : 1, // gambar besar dicetak lebih kecil, jadi angkanya dibesarkan
     [c, x] = kanvas(w * s + 2 * T, h * t + (angka ? 22 * B : 2)), garis = (a, b, d, e, tebal) => { x.lineWidth = tebal ? 1.8 : .5; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = warna(i, j); x.fillStyle = v ?? '#bbb'; x.fillRect(T + i * s, 1 + j * t, s + .5, t + .5); if (!v) { x.strokeStyle = '#666'; garis(T + i * s, 1 + (j + 1) * t, T + (i + 1) * s, 1 + j * t); } }
  x.strokeStyle = '#444'; for (let i = 0; i <= w; i++) garis(T + i * s, 1, T + i * s, 1 + h * t, (kidal ? i : w - i) % 10 === 0 || i === 0 || i === w); for (let j = 0; j <= h; j++) garis(T, 1 + j * t, T + w * s, 1 + j * t, (h - j) % 10 === 0 || !j);
  if (angka) {
    x.fillStyle = '#000'; x.font = `700 ${13 * B}px Noto Sans, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'right'; const l = w > 60 ? 10 : 5, m = 5 * B;
    for (let no = 1; no <= h; no++) if (no === 1 || no % m === 0) x.fillText(no, T - 5, 1 + (h - no + .5) * t);
    x.textAlign = 'center'; for (let i = l; i <= w; i += l) x.fillText(i, T + (kidal ? i - .5 : w - i + .5) * s, h * t + 13 * B);
  }
  return c.toDataURL();
}


// ---------- Warna ----------
const terang = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export function gelapkan(hex, kontras = 4.5) { // sampai kebaca di kertas putih
  while (1.05 / (terang(hex) + .05) < kontras) hex = '#' + [1, 3, 5].map(i => Math.floor(parseInt(hex.slice(i, i + 2), 16) * .95).toString(16).padStart(2, '0')).join('');
  return hex;
}

// ---------- Diagram simbol tusukan ----------
const G = v => v.toFixed(2);
// Garis satu simbol dari pangkal b ke puncak a. Sumbu y ke bawah.
function simbol(op, b, a, lb) {
  const X = a[0] - b[0], Y = a[1] - b[1], L = Math.hypot(X, Y) || 1, u = [X / L, Y / L], n = [-u[1], u[0]], t = (f, s = 0, m = 0) => `${G(b[0] + u[0] * (L * f + m) + n[0] * s)} ${G(b[1] + u[1] * (L * f + m) + n[1] * s)}`;
  if (op === 'ch') { const r = `${G(L * .42)} ${G(L * .24)} ${G(Math.atan2(Y, X) * 180 / Math.PI)} 0 1`; return `M${t(.08)}A${r} ${t(.92)}A${r} ${t(.08)}`; }
  if (op === 'sc') { const s = Math.min(L, lb) * .36; return `M${t(.5, 0, -s)}L${t(.5, 0, s)}M${t(.5, -s)}L${t(.5, s)}`; }
  if (op === 'slst') return `M${t(0)}L${t(1)}`;
  const s = lb * .3;
  if (op === 'dc2' || op === 'dc3') return `M${t(.06)}Q${t(.55, -s * 1.7)} ${t(.96)}Q${t(.55, s * 1.7)} ${t(.06)}${op === 'dc3' ? `M${t(.06)}L${t(.96)}` : ''}`;
  return `M${t(.1)}L${t(.94)}M${t(.94, -s)}L${t(.94, s)}${({ dc: [.55], tr: [.45, .62] }[op] ?? []).map(f => `M${t(f, -s * .8, -s * .4)}L${t(f, s * .8, s * .4)}`).join('')}`;
}
export function gambarDiagram(B, hex) { // B: hasil susunKotak selebar 100
  const garis = new Map(), y = ([a, b]) => [a, -b]; let ular = '';
  for (const r of B) for (const x of r.isi) { const d = simbol(x.op, y(x.b), y(x.a), x.lb); if (r.ular) ular += d; else garis.set(x.w, (garis.get(x.w) ?? '') + d); }
  return `<svg viewBox="-51 -51 102 102" fill="none" stroke-width=".32" stroke-linecap="round">${[...garis].map(([w, d]) => `<path stroke="${gelapkan(hex[w], 2.2)}" d="${d}"/>`).join('')}${ular && `<path stroke="${gelapkan(hex[B.find(r => r.ular).w], 3.4)}" stroke-width=".9" d="${ular}"/>`}</svg>`;
}
const TINGGI_SIMBOL = { ch: 0, sc: 9, hdc: 11, dc: 15, tr: 19, dc2: 15, dc3: 15, slst: 0 };
export const gambarSimbol = op => TINGGI_SIMBOL[op] === undefined ? '' : `<svg viewBox="-10 -11 20 22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="${TINGGI_SIMBOL[op] ? simbol(op, [0, TINGGI_SIMBOL[op] / 2], [0, -TINGGI_SIMBOL[op] / 2], 13) : simbol(op, [-6, 0], [6, 0], 9)}"/></svg>`;

// Letak semua kotak kardigan dengan ukurannya. bagian: { letak: { gambar: [url], nomor: [teks] } }, sB dan sK dalam cm.
export function gambarSusunan(bagian, sB, sK, tulis) {
  const s = 27 / sB, B = 27, K = sK * s, isi = [], teks = (x, y, t, gaya = '') => isi.push(`<text x="${G(x)}" y="${G(y)}" text-anchor="middle" ${gaya}>${t}</text>`), judul = 'font-weight="700" font-size="3.6"';
  const kotak = (x, y, u, b, i) => { const n = b.nomor[i]; isi.push(`<image href="${b.gambar[i]}" x="${G(x)}" y="${G(y)}" width="${G(u)}" height="${G(u)}"/><rect x="${G(x + u / 2 - 4.4)}" y="${G(y + u / 2 - 3)}" width="8.8" height="6" rx="3" fill="#fff" stroke="#333" stroke-width=".25"/>`); teks(x + u / 2, y + u / 2 + 1.3, n, 'font-weight="700" font-size="3.6"'); };
  const ukur = (x, y, l, tegak, t) => { isi.push(`<path d="${tegak ? `M${G(x)} ${G(y)}v${G(l)}m-1 0h2M${G(x - 1)} ${G(y)}h2` : `M${G(x)} ${G(y)}h${G(l)}m0 -1v2M${G(x)} ${G(y - 1)}v2`}" stroke="#555" stroke-width=".25"/>`); if (tegak) teks(x - 2, y + l / 2, t, `transform="rotate(-90 ${G(x - 2)} ${G(y + l / 2)})"`); else teks(x + l / 2, y - 1.6, t); };
  const y1 = 13, y2 = y1 + 2 * B + 24, kiri = 14, kanan = 98, sela = 14;
  teks(kiri + B, 3.6, 'BELAKANG', judul); ukur(kiri, y1 - 3, 2 * B, false, `${tulis(2 * sB)} cm`); ukur(kiri - 4, y1, B, true, `${tulis(sB)} cm`); ukur(kiri - 4, y1 + B, B, true, `${tulis(sB)} cm`);
  for (let i = 0; i < 4; i++) kotak(kiri + i % 2 * B, y1 + (i > 1) * B, B, bagian.belakang, i);
  teks(kanan + B + sela / 2, 3.6, 'DEPAN', judul); ['kanan', 'kiri'].forEach((l, j) => { const x = kanan + j * (B + sela); ukur(x, y1 - 3, B, false, `${tulis(sB)} cm`); for (let i = 0; i < 2; i++) kotak(x, y1 + i * B, B, bagian[l], i); teks(x + B / 2, y1 + 2 * B + 4.5, `sisi ${l}`); });
  [['lkanan', 'LENGAN KANAN', ['sisi belakang', 'sisi depan'], kiri], ['lkiri', 'LENGAN KIRI', ['sisi depan', 'sisi belakang'], kanan + sela / 2]].forEach(([l, nama, sisi, x]) => {
    teks(x + B, y2 - 9.4, nama, judul); ukur(x, y2 - 3, 2 * B, false, `${tulis(2 * sB)} cm`); ukur(x - 4, y2, B, true, `${tulis(sB)} cm`); ukur(x - 4, y2 + B, K, true, `${tulis(sK)} cm`);
    for (let i = 0; i < 4; i++) i < 2 ? kotak(x + i * B, y2, B, bagian[l], i) : kotak(x + B + (i - 3) * K, y2 + B, K, bagian[l], i);
    sisi.forEach((t, i) => teks(x + B + (i - .5) * K, y2 + B + K + 4.5, t));
  });
  return `<svg class="susunan" viewBox="0 0 170 ${G(y2 + B + K + 6)}" font-size="3.2" fill="#222"><g fill="none"></g>${isi.join('')}</svg>`;
}

// ---------- Halaman ----------
let huruf = null;
export function siapkanHuruf() { // kalau tidak ada internet, pakai font bawaan
  huruf ??= new Promise(ya => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Noto+Sans:wght@400;700&display=swap'; l.onload = () => ya(); l.onerror = () => { huruf = null; l.remove(); ya(); }; document.head.append(l); })
    .then(() => Promise.all(['600 20px Fredoka', '400 12px "Noto Sans"', '700 12px "Noto Sans"'].map(f => document.fonts.load(f, 'Aa×→'))).catch(() => {}));
  return Promise.race([huruf, new Promise(ya => setTimeout(ya, 4000))]);
}
export async function pangkas(url) { // buang pinggir kosong di sekeliling gambar 3D
  const g = new Image(); g.src = url; await g.decode(); const [c, x] = kanvas(g.width, g.height, 1); x.drawImage(g, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width; let a = W, b = c.height, e = -1, f = -1;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) { const p = i >> 2, u = p % W, v = (p - u) / W; if (u < a) a = u; if (u > e) e = u; if (v < b) b = v; if (v > f) f = v; }
  if (e < 0) return url;
  const [h, y] = kanvas(e - a + 1, f - b + 1, 1); y.drawImage(c, -a, -b); return h.toDataURL();
}
const elemen = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// d: { nama, ket, aksen, foto: [[url, keterangan]], ukuran: [[nama, isi]], bahan: [teks], warna: [[hex, nama, isi]], arti: { judul, isi: [[istilah, arti, simbol]], catatan: [teks] }, susunan: svg,
//      bagian: [{ judul, no, nama, ket, gambar: [{ isi: html, ket, lebar }], awal, cara, kali, baris: [{ kepala, hex: [], no, ke, isi, n, catatan }], akhir }] }
export async function cetak(d, esc) {
  document.getElementById('cetak')?.remove();
  const el = Object.assign(document.createElement('article'), { id: 'cetak', className: 'ukur' }), kotak = t => t ? `<div class="muda">${t}</div>` : '', titik = h => `<i class="titik" style="background:${h}"></i>`; let isi;
  el.style.setProperty('--aksen', d.aksen); document.body.append(el);
  const halaman = () => { el.append(elemen(`<div class="hal"><div class="isi"></div><footer>${el.children.length + 1}</footer></div>`)); isi = el.lastElementChild.firstElementChild; };
  const lewat = () => isi.scrollHeight > isi.clientHeight + 1;
  const taruh = html => { const e = elemen(html); isi.append(e); if (lewat() && isi.children.length > 1) { halaman(); isi.append(e); } };
  const barisTabel = (b, q) => (q.kepala ? `<tr class="kepala"><td colspan="5">${esc(q.kepala)}</td></tr>` : '') + `<tr><td class="tik">${Array.from({ length: b.kali || 1 }, (_, i) => `${i && i % 4 === 0 ? '<br>' : ''}<i></i>`).join('')}</td><td class="ptr">${esc(q.no)}</td><td class="wrn">${q.hex.map(titik).join('')}</td><td>${q.ke ? `<b>${esc(q.ke)}.</b> ` : ''}${esc(q.isi)}${q.catatan ? `<small>${esc(q.catatan)}</small>` : ''}</td><td class="n">${q.n || ''}</td></tr>`;
  const gambar = L => L.map(g => `<figure${g.kecil ? ' class="kecil"' : ''}>${g.isi}${g.ket ? `<figcaption>${esc(g.ket)}</figcaption>` : ''}</figure>`).join('');
  function bagian(b) {
    const samping = b.gambar.filter(g => !g.lebar), blok = elemen(`<section>${b.judul ? `<h2>${esc(b.judul)}</h2>` : ''}${b.nama ? `<h3>${b.no ? `<b>${esc(b.no)}</b>` : ''}${esc(b.nama)}${b.ket ? ` <small>${esc(b.ket)}</small>` : ''}</h3>` : ''}${gambar(b.gambar.filter(g => g.lebar))}${kotak([b.awal && `<p>${esc(b.awal)}</p>`, ...(b.umum ?? []).map(([r, t]) => `<p><b>${esc(r)}:</b> ${esc(t)}</p>`), b.cara && `<b>${esc(b.cara.judul)}</b><ol>${b.cara.langkah.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`].filter(Boolean).join(''))}
      <div class="${samping.length ? 'dua' : ''}">${samping.length ? `<div>${gambar(samping)}</div>` : ''}<table><tbody>${b.baris.map(q => barisTabel(b, q)).join('')}</tbody></table></div>${kotak(b.akhir && esc(b.akhir))}</section>`);
    let t = blok.querySelector('tbody'); const baris = [...t.children], lama = isi;
    isi.append(blok);
    if (lewat() && isi.children.length > 1) { halaman(); isi.append(blok); }
    if (lewat()) { // lebih dari satu halaman: mulai di halaman sebelumnya kalau masih muat beberapa baris
      if (b.akhir) blok.lastElementChild.remove(); t.replaceChildren(...baris.slice(0, 6));
      if (isi !== lama) { const baru = isi; isi = lama; lama.append(blok); if (lewat()) { isi = baru; baru.append(blok); } else baru.parentNode.remove(); }
      t.replaceChildren();
      for (const r of baris) {
        t.append(r); if (!lewat()) continue;
        const bawa = r.previousElementSibling?.className === 'kepala' ? [r.previousElementSibling, r] : [r];
        halaman(); const x = elemen('<table><tbody></tbody></table>'); isi.append(x); t = x.firstElementChild; t.append(...bawa);
      }
      if (b.akhir) taruh(kotak(esc(b.akhir)));
    }
  }
  halaman();
  taruh(`<div class="muka"><h1>${esc(d.nama)}</h1><p>${esc(d.ket)}</p></div>`);
  if (d.foto.length) { const e = elemen(`<div class="foto n${d.foto.length}">${d.foto.map(([u, t]) => `<figure><img src="${u}" alt="">${t ? `<figcaption>${esc(t)}</figcaption>` : ''}</figure>`).join('')}</div>`); isi.append(e); }
  taruh(`<div class="kolom"><div><h2>Ukuran</h2><table>${d.ukuran.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join('')}</table></div><div><h2>Bahan</h2>${d.bahan.map(t => `<p>${esc(t)}</p>`).join('')}<table>${d.warna.map(([h, n, m]) => `<tr><td>${titik(h)}${esc(n)}</td><td class="n">${esc(m ?? '')}</td></tr>`).join('')}</table></div></div>`);
  taruh(`<section><h2>${esc(d.arti.judul)}</h2><dl>${d.arti.isi.map(([a, b, s]) => `<div>${s === undefined ? '' : `<span>${s}</span>`}<dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>${kotak(d.arti.catatan?.map(t => `<p>${esc(t)}</p>`).join(''))}</section>`);
  if (d.susunan) taruh(`<section><h2>Susunan kotak</h2>${d.susunan}</section>`);
  await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const G2 = d.bagian.flatMap(b => b.gambar); await Promise.all(G2.map(async g => { const u = g.isi.match(/^<img src="([^"]+)"/)?.[1]; if (u) { const i = new Image(); i.src = u; await i.decode().catch(() => {}); g.isi = `<img src="${u}" width="${i.naturalWidth}" height="${i.naturalHeight}" alt="">`; } }));
  d.bagian.forEach(bagian);
  await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  el.className = '';
  const judul = document.title; document.title = `${d.nama} - jjcrocrochet`; // jadi nama berkas PDF
  addEventListener('afterprint', () => { document.title = judul; }, { once: true }); // isinya dibiarkan: di HP, cetaknya masih berjalan waktu ini dipanggil
  window.print();
}

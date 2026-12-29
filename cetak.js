// Gambar kotak-kotak dan halaman untuk dicetak atau disimpan jadi PDF.
const kanvas = (w, h, s = 2) => { const c = document.createElement('canvas'), k = Math.min(s, 6000 / Math.max(w, h)); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };

export function gambarJala({ w, h, sel }, hex, mulai = 1) { // jaring dilihat dari depan: berwarna = tertutup, putih = terbuka. mulai: nomor putaran paling bawah, 0 = gambar kecil tanpa nomor
  const angka = !!mulai;
  const s = angka ? 22 : 8, T = angka ? 30 : 1, [c, x] = kanvas((w + .5) * s + 2 * T, h * s + 2, angka ? 2 : 4); x.lineWidth = 1; x.strokeStyle = angka ? '#000' : '#aaa'; x.font = '800 12px Archivo, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right';
  for (let r = 0; r < h; r++) {
    const no = h - r, y = 1 + r * s;
    for (let v = 0; v < w; v++) { const a = T + (v + (no % 2 ? 0 : .5)) * s; x.fillStyle = sel[r * w + v] === '1' ? hex : '#fff'; x.fillRect(a, y, s, s); x.strokeRect(a, y, s, s); }
    if (angka) { x.fillStyle = '#000'; x.fillText(`R${no + mulai - 1}`, T - 6, y + s / 2); }
  }
  return c.toDataURL();
}
export function gambarPetak(w, h, warna, { rasio = 1, kidal = false, angka = true } = {}) { // warna(kolom, baris dari atas): hex, atau null kalau tidak dirajut
  const s = 14, t = s * rasio, T = angka ? 30 : 1, [c, x] = kanvas(w * s + 2 * T, h * t + (angka ? 22 : 2)), garis = (a, b, d, e, tebal) => { x.lineWidth = tebal ? 1.8 : .5; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = warna(i, j); x.fillStyle = v ?? '#bbb'; x.fillRect(T + i * s, 1 + j * t, s + .5, t + .5); if (!v) { x.strokeStyle = '#666'; garis(T + i * s, 1 + (j + 1) * t, T + (i + 1) * s, 1 + j * t); } }
  x.strokeStyle = '#000'; for (let i = 0; i <= w; i++) garis(T + i * s, 1, T + i * s, 1 + h * t, (kidal ? i : w - i) % 10 === 0 || i === 0 || i === w); for (let j = 0; j <= h; j++) garis(T, 1 + j * t, T + w * s, 1 + j * t, (h - j) % 10 === 0 || !j);
  if (angka) {
    x.fillStyle = '#000'; x.font = '800 13px Archivo, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right'; const l = w > 60 ? 10 : 5;
    for (let no = 1; no <= h; no++) if (no === 1 || no % 5 === 0) x.fillText(no, T - 5, 1 + (h - no + .5) * t);
    x.textAlign = 'center'; for (let i = l; i <= w; i += l) x.fillText(i, T + (kidal ? i - .5 : w - i + .5) * s, h * t + 13);
  }
  return c.toDataURL();
}

// d: { nama, foto: [url], info: html, bagian: [{ nama, gambar: [[url, keterangan]], awal, baris: [{ kepala, warna, hex, no, isi, n, catatan }], akhir }], arti: [[istilah, arti]] }
export async function cetak(d, esc) {
  document.getElementById('cetak')?.remove();
  const el = Object.assign(document.createElement('article'), { id: 'cetak' }), p = t => t ? `<p>${esc(t)}</p>` : '';
  el.innerHTML = `<h1>${esc(d.nama)}</h1>${d.foto.length ? `<div class="foto">${d.foto.map(u => `<img src="${u}" alt="">`).join('')}</div>` : ''}<div class="info">${d.info}</div>
  ${d.bagian.map(b => `<section>${d.bagian.length > 1 ? `<h2>${esc(b.nama)}</h2>` : ''}${b.gambar.map(([u, t]) => `<figure><img src="${u}" alt=""><figcaption>${esc(t)}</figcaption></figure>`).join('')}${p(b.awal)}<ol>${b.baris.map(q => `${q.kepala ? `<li class="kepala">${esc(q.kepala)}</li>` : ''}${q.warna ? `<li class="benang"><i style="background:${q.hex}"></i>Benang ${esc(q.warna)}</li>` : ''}<li><i></i><div><b>${esc(q.no)}</b> ${esc(q.isi)}${q.n ? ` <b>[${q.n}]</b>` : ''}${q.catatan ? `<small>${esc(q.catatan)}</small>` : ''}</div></li>`).join('')}</ol>${p(b.akhir)}</section>`).join('')}
  <section class="arti"><h2>Arti singkatan</h2><dl>${d.arti.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></section>`;
  document.body.append(el); await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const judul = document.title; document.title = `${d.nama} - jjcrocrochet`; // jadi nama berkas PDF
  addEventListener('afterprint', () => { document.title = judul; }, { once: true }); // isinya dibiarkan: di HP, cetaknya masih berjalan waktu ini dipanggil
  window.print();
}

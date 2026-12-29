// Motif Saya: simpan, bikin, pilih, ganti nama, hapus. Dipakai bersama oleh semua proyek.
import { warnaUbin, rapikanUbin } from './mozaik.js';
import { rapikanMotif } from './lembar.js';

const hexOk = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '#ffffff', MAKS = 24;
export function rapikanRak(d) {
  return (Array.isArray(d) ? d : []).slice(0, 200).filter(m => m && typeof m === 'object').map(m => {
    if (m.jenis === 'mozaik') { const { id, nama } = rapikanMotif(m); return { id, nama, jenis: 'mozaik', ...rapikanUbin(m, true) }; }
    const pal = (Array.isArray(m.pal) ? m.pal : []).slice(0, 36).map(hexOk); while (pal.length < 2) pal.push(pal.length ? '#141414' : '#ffffff');
    return { jenis: 'bebas', pal, ...rapikanMotif(m, pal.length) };
  });
}
export function sapu([a, b], [x, y], f) { const n = Math.max(1, Math.abs(x - a), Math.abs(y - b)); for (let i = 1; i <= n; i++) f(Math.round(a + (x - a) * i / n), Math.round(b + (y - b) * i / n)); } // semua kotak di antara dua titik sapuan
const isiSama = (a, b) => ['jenis', 'nama', 'w', 'h', 'sel'].every(k => a[k] === b[k]) && String(a.pal) === String(b.pal);
export const gabungRak = (rak, baru) => baru.filter(m => !rak.some(x => isiSama(x, m)));

export function buatRak({ rak, kotak: K, dialog, simpan, pesan, esc }) { // rak(): daftar motif tersimpan; kotak: elemen <dialog>
  let E = null, sesudah = null, coret = null, ujung = null;
  const kecil = m => {
    const c = Object.assign(document.createElement('canvas'), { width: m.w, height: m.h }), x = c.getContext('2d');
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { x.fillStyle = m.jenis === 'mozaik' ? ['#ff9ec4', '#7d1128'][warnaUbin(m, m.h - 1 - j, i)] : m.pal[parseInt(m.sel[j * m.w + i], 36)]; x.fillRect(i, j, 1, 1); }
    return `<img class="motif" alt="" src="${c.toDataURL()}">`;
  };
  const tombol = (m, data) => `<button type="button" class="pilihmotif" data-${data}="${esc(m.id)}">${kecil(m)}${esc(m.nama)}</button>`;
  const cari = id => rak().find(m => m.id === id);
  const acak = () => Math.random().toString(36).slice(2, 9);
  const angka = (k, l) => `<label class="f">${l}<input type="number" id="r-${k}" data-r="${k}" min="2" max="${MAKS}" value="${E[k]}"></label>`;
  const sel = i => `<button type="button" data-r-k="${i}" style="background:${E.pal[parseInt(E.sel[i], 36)]}" aria-label="Baris ${E.h - Math.floor(i / E.w)} kotak ${i % E.w + 1}, warna ${parseInt(E.sel[i], 36) + 1}"></button>`;
  function lukis() {
    dialog(`<h2>${cari(E.id) ? 'Ubah motif' : 'Bikin motif'}</h2><label class="f" style="margin-bottom:12px">Nama motif<input id="r-nama" maxlength="30" autocomplete="off" placeholder="Misalnya: Kodok" value="${esc(E.nama)}"></label>
    <div class="tombol tinta" role="group" aria-label="Warna">${E.pal.map((w, k) => `<button type="button" class="w" data-r-w="${k}" style="background:${w}" aria-pressed="${k === E.tinta}" aria-label="Warna ${k + 1}${k ? '' : ', tembus'}"></button>`).join('')}${E.pal.length < 12 ? '<button type="button" data-r-a="warna">+ Warna</button>' : ''}</div>
    <label class="warna">Ganti warna ini <input type="color" id="r-warna" value="${E.pal[E.tinta]}"></label>
    <div class="ubin" id="r-kisi" style="--k:${E.w}">${Array.from(E.sel, (_, i) => sel(i)).join('')}</div>
    <p class="kecil" style="margin-top:10px">Ketuk atau sapukan warnanya. Warna pertama tembus: kalau motifnya ditempel, warna dasar rajutannya yang kelihatan di situ.</p>
    <div class="grid">${angka('w', 'Lebar (kotak)')}${angka('h', 'Tinggi (kotak)')}</div><div class="tombol"><button type="button" class="utama" data-r-a="simpan">Simpan motif</button><button type="button" data-tutup>Batal</button></div>`);
  }
  function warnai(i, v) { if (i < 0 || i >= E.sel.length || E.sel[i] === v) return; E.sel = E.sel.slice(0, i) + v + E.sel.slice(i + 1); const b = K.querySelector(`[data-r-k="${i}"]`); b.style.background = E.pal[parseInt(v, 36)]; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/\d+$/, parseInt(v, 36) + 1)); }
  function buat(m, cb) { E = m ? { ...structuredClone(m), tinta: 1 } : { id: acak(), jenis: 'bebas', nama: '', w: 12, h: 12, pal: ['#ffffff', '#e0282e', '#141414'], sel: '0'.repeat(144), tinta: 1 }; sesudah = cb; lukis(); }
  function taruh(m) { const r = rak(), i = r.findIndex(x => x.id === m.id); if (i < 0) r.push(m); else r[i] = m; simpan(); return m; }
  function kelola() {
    dialog(`<h2>Motif Saya</h2><p class="kecil">Proyek yang sudah memakai motif ini tidak berubah kalau motifnya diubah atau dihapus.</p>${rak().map(m => `<div class="rak">${kecil(m)}<input data-r-nama="${esc(m.id)}" maxlength="30" aria-label="Nama motif" value="${esc(m.nama)}">${m.jenis === 'bebas' ? `<button type="button" data-r-ubah="${esc(m.id)}">Ubah</button>` : ''}<button type="button" data-r-hapus="${esc(m.id)}">Hapus</button></div>`).join('') || '<p>Belum ada motif.</p>'}<div class="tombol" style="margin-top:16px"><button type="button" data-r-a="baru">Bikin motif baru</button><button type="button" class="utama" data-tutup>Selesai</button></div>`);
  }
  K.addEventListener('close', () => { E = null; sesudah = null; coret = null; });
  K.addEventListener('pointerdown', e => { const i = e.target.dataset?.rK; if (i === undefined || !E || e.button) return; e.preventDefault(); const v = E.tinta.toString(36); coret = E.sel[i] === v ? '0' : v; K.querySelector('#r-kisi').setPointerCapture(e.pointerId); ujung = [i % E.w, Math.floor(i / E.w)]; warnai(+i, coret); });
  K.addEventListener('pointermove', e => { if (coret === null || !E) return; const k = K.querySelector('#r-kisi').getBoundingClientRect(), x = Math.floor((e.clientX - k.left) / k.width * E.w), y = Math.floor((e.clientY - k.top) / k.height * E.h); sapu(ujung, [x, y], (p, q) => { if (p >= 0 && q >= 0 && p < E.w && q < E.h) warnai(q * E.w + p, coret); }); ujung = [x, y]; });
  for (const t of ['pointerup', 'pointercancel']) K.addEventListener(t, () => { coret = null; });
  K.addEventListener('input', e => { if (!E) return; if (e.target.id === 'r-nama') E.nama = e.target.value; if (e.target.id === 'r-warna') { E.pal[E.tinta] = e.target.value; K.querySelector(`[data-r-w="${E.tinta}"]`).style.background = e.target.value; [...E.sel].forEach((v, i) => { if (parseInt(v, 36) === E.tinta) K.querySelector(`[data-r-k="${i}"]`).style.background = e.target.value; }); } });
  K.addEventListener('change', e => {
    const { r, rNama } = e.target.dataset;
    if (rNama) { const m = cari(rNama); m.nama = e.target.value.trim().slice(0, 30) || m.nama; e.target.value = m.nama; simpan(); }
    if (r && E) { const v = Math.round(+e.target.value), n = Number.isFinite(v) ? Math.min(MAKS, Math.max(2, v)) : E[r], w = r === 'w' ? n : E.w, h = r === 'h' ? n : E.h, dx = Math.floor((w - E.w) / 2), dy = Math.floor((h - E.h) / 2); let s = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s += x - dx >= 0 && x - dx < E.w && y - dy >= 0 && y - dy < E.h ? E.sel[(y - dy) * E.w + x - dx] : '0'; Object.assign(E, { w, h, sel: s }); lukis(); }
  });
  K.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.rK !== undefined && E && !e.detail) { const v = E.tinta.toString(36); return warnai(+d.rK, E.sel[d.rK] === v ? '0' : v); } // keyboard
    if (d.rW !== undefined) { E.tinta = +d.rW; return lukis(); }
    if (d.rUbah) return buat(cari(d.rUbah), kelola);
    if (d.rHapus) { const b = e.target.closest('button'); if (!b.dataset.yakin) { b.dataset.yakin = 1; b.classList.add('utama'); b.textContent = 'Yakin?'; return; } const r = rak(); r.splice(r.findIndex(m => m.id === d.rHapus), 1); simpan(); return kelola(); }
    if (d.rPilih) { const m = cari(d.rPilih), cb = sesudah; K.close(); return cb?.(m); }
    if (d.rA === 'baru') return buat(null, sesudah ?? kelola);
    if (d.rA === 'warna') { E.pal.push('#1fa7a0'); E.tinta = E.pal.length - 1; return lukis(); }
    if (d.rA === 'nama') { const m = { ...E, nama: K.querySelector('#r-nama').value.trim() || 'Motif' }; delete m.tinta; taruh(m); const cb = sesudah; K.close(); pesan(`${m.nama} masuk ke Motif Saya.`); return cb?.(m); }
    if (d.rA === 'simpan') {
      if (!/[^0]/.test(E.sel)) return pesan('Motifnya masih kosong. Warnai beberapa kotak dulu.');
      const { tinta, ...m } = E, cb = sesudah; m.nama = m.nama.trim() || 'Motif'; taruh(m); if (cb === kelola) return kelola(); K.close(); pesan(`${m.nama} masuk ke Motif Saya.`); cb?.(m);
    }
  });
  return {
    tombol, kelola,
    pilih(cb) { // motif bebas untuk ditempel; kalau belum ada, langsung ke halaman bikin
      const d = rak().filter(m => m.jenis === 'bebas'); if (!d.length) return buat(null, cb);
      dialog(`<h2>Tempel motif</h2><p>Pilih motifnya.</p><div class="pilihan">${d.map(m => tombol(m, 'r-pilih')).join('')}</div><div class="tombol"><button type="button" data-r-a="baru">Bikin motif baru</button><button type="button" data-tutup>Batal</button></div>`); sesudah = cb;
    },
    namai(m, cb) { E = { id: acak(), nama: '', ...structuredClone(m) }; sesudah = cb; dialog(`<h2>Simpan motif</h2>${kecil(E)}<label class="f" style="margin:12px 0 16px">Nama motif<input id="r-nama" maxlength="30" autocomplete="off"></label><div class="tombol"><button type="button" class="utama" data-r-a="nama">Simpan</button><button type="button" data-tutup>Batal</button></div>`); },
  };
}

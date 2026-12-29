# jjcrocrochet

Pembuat pola crochet: dari ukuran, bentuk, atau gambar jadi pola tertulis, preview 3D, dan animasi tusukan.

Web statis tanpa build. Coba di komputer sendiri:

    python3 -m http.server 8461

lalu buka http://localhost:8461 (tidak bisa dibuka langsung sebagai file).

- `pola.js`: semua hitungan pola, tanpa DOM
- `contoh.js`: template siap pakai (gambar kartunya di `gambar/`)
- `resep.js`: pola yang ditulis tangan per putaran (buaya)
- `jaring.js`: jaring tumbler dan daun stroberi (rantai dan tusukan panjang)
- `mozaik.js`: motif mosaic crochet, bawaan dan bikinan sendiri
- `tiga.js`: preview 3D (Three.js r170 di `vendor/`, lisensi MIT)
- `gerak.js`: tampilan dekat gerakan hakpen
- `huruf.js`: pilihan font untuk tulisan (Google Fonts)
- `app.js`: halaman dan penyimpanan

Tes hitungan: `node --test`

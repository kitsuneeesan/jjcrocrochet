// Pola tetap: jumlah tusukannya ditulis tangan, tidak dihitung dari ukuran.
// 'puff+sc' = dua-duanya di lubang yang sama. 'kaki' = tempelan, tidak mengubah jumlah tusukan.
export const RESEP = {
  buaya: {
    baris: [
      '6 mr', // R1
      'inc, puff+sc, inc, puff+sc, inc, sc',
      '11 sc', '11 sc',
      'inc, 10 sc',
      'sc, inc, 10 sc',
      '6 sc, 4 inc, 3 sc',
      '8 sc, inc, 3 sc, inc, 4 sc', // R8, di catatan tertulis 3 sc di ujung, tapi jumlahnya 19
      '19 sc',
      '8 sc, dec, 3 sc, dec, 4 sc',
      '7 sc, dec, 3 sc, dec, 3 sc',
      '2 sc, inc, 12 sc',
      'kaki, 3 sc, inc, 2 sc, kaki, 3 sc, puff, 2 sc, puff, 3 sc', // R13
      '17 sc',
      'inc, 5 sc, inc, 3 sc, puff, 3 sc, puff, 2 sc',
      '19 sc',
      '12 sc, puff, 4 sc, puff, sc',
      '19 sc',
      '13 sc, puff, 3 sc, puff, sc',
      '19 sc',
      '5 sc, dec, 7 sc, puff, 2 sc, puff, sc',
      '18 sc',
      '3 sc, kaki, 2 sc, dec, 2 sc, kaki, 5 sc, puff, inc, puff, sc', // R23
      '18 sc',
      'sc, dec, 6 sc, dec, sc, dec, puff, sc, sc+puff, sc', // R25, akhir catatan
      '16 sc',
      'sc, dec, 8 sc, puff, 2 sc, puff, sc',
      '15 sc',
      '2 sc, dec, 2 sc, dec, 3 sc, puff, sc, puff, sc',
      '13 sc',
      '4 sc, dec, 3 sc, puff, sc, puff, sc',
      '12 sc',
      'sc, dec, 2 sc, dec, 3 sc, puff, sc',
      '10 sc',
      '3 sc, dec, 3 sc, puff, sc',
      '9 sc',
      '3 sc, dec, 2 sc, puff, sc',
      '8 sc',
      '2 sc, dec, 2 sc, puff, sc',
      '7 sc',
      '2 sc, dec, 3 sc',
      '6 sc', // R42
    ],
    sesuai: no => no === 8 || no > 25, // bukan dari catatan asli
    isi: 14,
    catatan: { 1: 'Pasang penanda di tusukan terakhir tiap putaran.', 12: 'Selesai putaran ini, pasang mata di antara R8 dan R9.' },
    kaki: ['ch 10', 'Dari rantai ke-2: 2 sl st (jari 1)', 'ch 3, dari rantai ke-2: 2 sl st (jari 2)', 'ch 3, dari rantai ke-2: 2 sl st (jari 3)', 'dec: gabungkan jari ke-2 dengan rantai awal berikutnya', '1 sc, lalu 5 hdc di sisa rantai awal, lanjut ke badan'],
    punggung: { 8: .605 }, // tengah punggung (bagian keliling), sisanya diambil dari letak puff
    mata: { setelah: 8, pasang: 12, sudut: [.5 - .13, .5 + .13] },
    rebah: true,
  },
};

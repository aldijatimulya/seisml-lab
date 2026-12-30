/** Gambar referensi di public/img. Isi `sumber` untuk mencantumkan pemilik gambar di web (lihat public/img/SUMBER.md). */
export type Group = 'prinsip' | 'darat' | 'laut' | 'citra'
export type Pic = { id: string; group: Group; judul: string; ket: string; sumber?: string }

export const groupName: Record<Group, string> = { prinsip: 'Prinsip seismik', darat: 'Akuisisi darat', laut: 'Akuisisi laut', citra: 'Hasil pencitraan' }

export const pics: Pic[] = [
  { id: 'skema-refleksi', group: 'prinsip', judul: 'Survei refleksi pada jebakan hidrokarbon', ket: 'Getaran dari truk vibrator memantul pada batas lapisan lalu direkam kelompok geofon. Gas, minyak, dan air tersusun menurut densitasnya di puncak lipatan.' },
  { id: 'prinsip-darat', group: 'prinsip', judul: 'Prinsip kerja survei seismik darat', ket: 'Sumber, penerima, dan truk perekam dalam satu lintasan, beserta jalur gelombang pantul.', sumber: 'JOUAV' },
  { id: 'refleksi-refraksi', group: 'prinsip', judul: 'Refleksi dan refraksi', ket: 'Garis penuh adalah sinar pantul, garis putus-putus sinar bias yang menyusur batas lapisan.', sumber: 'Southern Geophysical' },
  { id: 'armada', group: 'darat', judul: 'Armada unit sumber di lapangan', ket: 'Beberapa unit sumber bekerja bersama untuk memperkuat energi getaran.' },
  { id: 'vibroseis', group: 'darat', judul: 'Truk vibroseis', ket: 'Pelat di antara roda ditekan ke tanah lalu bergetar dengan sapuan frekuensi.' },
  { id: 'konvoi', group: 'darat', judul: 'Konvoi vibroseis', ket: 'Perpindahan antartitik tembak di sepanjang jalur survei.' },
  { id: 'kabel-geophone', group: 'darat', judul: 'Menggelar kabel geofon', ket: 'Geofon dipasang berurutan dengan jarak tetap sepanjang bentang penerima.' },
  { id: 'pasang-geophone', group: 'darat', judul: 'Menanam sensor geofon', ket: 'Kopling yang baik dengan tanah menentukan mutu sinyal yang terekam.' },
  { id: 'kapal-survei', group: 'laut', judul: 'Komponen kapal survei seismik', ket: 'Kapal menarik sumber suara dan beberapa streamer berisi penerima akustik.' },
  { id: 'streamer-3d', group: 'laut', judul: 'Konfigurasi streamer 3D', ket: 'Arah in-line dan x-line, susunan sumber, paravane, dan pelampung ekor.' },
  { id: 'lintasan-laut', group: 'laut', judul: 'Lintasan sinar di bawah laut', ket: 'Satu tembakan air gun direkam lima hidrofon dari dua reflektor.' },
  { id: 'streamer-buoy', group: 'laut', judul: 'Susunan streamer dan pelampung', ket: 'Diverter melebarkan bentang, pelampung menandai ujung tiap streamer.' },
  { id: 'evolusi-citra', group: 'citra', judul: 'Perkembangan mutu pencitraan', ket: 'Perbandingan citra 2014 dan 2024 di sekitar tubuh garam.' },
  { id: 'atribut', group: 'citra', judul: 'Atribut seismik', ket: 'Impedansi relatif, densitas relatif, dan Vp/Vs pada penampang yang sama.' },
  { id: 'interpretasi-sesar', group: 'citra', judul: 'Interpretasi lapisan dan sesar', ket: 'Satuan litologi dan tiga sesar (F1 sampai F3) pada penampang dangkal.' },
  { id: 'hosgri', group: 'citra', judul: 'Profil zona sesar Hosgri', ket: 'Reflektor terputus dan terseret di sekitar zona sesar.' },
]
export const src = (id: string) => `img/${id}.webp`
export const byId = (...ids: string[]) => ids.map((i) => pics.find((p) => p.id === i)!)

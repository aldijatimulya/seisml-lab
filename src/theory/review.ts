/** Panel samping halaman materi: poin kunci, tanya-jawab ulang, dan arah pengembangan. */
export type Review = { poin: string[]; tanya: [string, string][]; kembang: string[] }

export const review: Record<string, Review> = {
  m1: {
    poin: [
      'P menggerakkan partikel searah rambatan; S tegak lurus dan tidak merambat di fluida.',
      '$V_p=\\sqrt{(K+\\tfrac43\\mu)/\\rho}$ dan $V_s=\\sqrt{\\mu/\\rho}$.',
      'Refleksi muncul karena kontras impedansi $Z=\\rho V$.',
      'Frekuensi tinggi teratenuasi lebih cepat, sehingga resolusi turun terhadap kedalaman.',
    ],
    tanya: [
      ['Mengapa $V_p$ selalu lebih besar daripada $V_s$?', 'Gelombang P melibatkan modulus bulk dan geser ($K+\\tfrac43\\mu$), sedangkan S hanya modulus geser $\\mu$.'],
      ['Apa arti rasio $V_p/V_s$ yang sangat tinggi pada sedimen lunak jenuh air?', 'Rangka tanah sangat lemah terhadap geser ($V_s$ kecil), sementara $V_p$ ditopang air pori. Gas dalam pori dapat menurunkan $V_p$ secara drastis.'],
    ],
    kembang: [
      'Pelajari model Gassmann untuk substitusi fluida pada batuan berpori.',
      'Kaji batas berlakunya teori poroelastik pada gambut, yang rangkanya sangat kompresibel.',
      'Bandingkan $V_s$ gambut dari metode MASW dengan resistivitas di lintasan yang sama.',
    ],
  },
  m2: {
    poin: [
      'Geometri sumber dan penerima menentukan apa yang bisa diinterpretasi.',
      'Sampling harus memenuhi $f_s>2f_{max}$, juga secara spasial.',
      'SEG-Y untuk eksplorasi, miniSEED untuk stasiun seismologi.',
      'QC geometri, polaritas, dan noise dilakukan sebelum pengolahan.',
    ],
    tanya: [
      ['Apa akibat jarak geofon terlalu renggang?', 'Aliasing spasial: kemiringan event tampak salah dan filter f-k atau migrasi menghasilkan artefak.'],
      ['Apa yang diperiksa pertama kali pada data baru?', 'Interval sampel, jumlah sampel, format angka, dan geometri (offset serta koordinat) dari header.'],
    ],
    kembang: [
      'Rancang survei refraksi kecil: panjang bentang, jarak geofon, dan posisi tembakan untuk target kedalaman tertentu.',
      'Coba baca data stasiun publik (mis. dari EarthScope atau GEOFON) dengan ObsPy.',
      'Susun daftar periksa QC lapangan yang bisa dipakai tim survei.',
    ],
  },
  m3: {
    poin: [
      'Trace dimodelkan sebagai $s=w*r+n$.',
      'Konvolusi di waktu setara perkalian di frekuensi.',
      'Filter fase nol dapat memunculkan energi sebelum onset.',
      'Dekonvolusi Wiener mempertajam wavelet, tetapi juga bisa menguatkan noise.',
    ],
    tanya: [
      ['Mengapa dekonvolusi memerlukan prewhitening?', 'Agar matriks autokorelasi stabil dibalik dan frekuensi dengan energi sangat kecil tidak diperkuat berlebihan.'],
      ['Apa yang hilang bila filter terlalu sempit?', 'Resolusi waktu: pita yang sempit menghasilkan wavelet panjang dan berdering.'],
    ],
    kembang: [
      'Bandingkan bandpass, f-k, dan wavelet denoising pada satu data yang sama.',
      'Pelajari spektrogram (STFT) dan transformasi wavelet kontinu.',
      'Uji pengaruh pilihan filter terhadap galat picking otomatis.',
    ],
  },
  m4: {
    poin: [
      'Refraksi memakai tiba pertama dan mensyaratkan $V_2>V_1$.',
      'Refleksi memberi citra struktur; kecepatan interval diperoleh lewat Dix.',
      'Waspadai hidden layer dan low velocity zone.',
      'Resolusi vertikal sekitar $\\lambda/4$.',
    ],
    tanya: [
      ['Mengapa low velocity zone tidak terlihat pada refraksi?', 'Sinar dibelokkan menjauhi bidang batas sehingga tidak terbentuk head wave dari puncak lapisan lambat.'],
      ['Kapan refleksi lebih tepat daripada refraksi?', 'Saat targetnya dalam, lapisannya banyak, atau kecepatan tidak selalu naik terhadap kedalaman.'],
    ],
    kembang: [
      'Pelajari metode plus-minus dan GRM untuk bidang batas yang tidak rata.',
      'Padukan refraksi dengan geolistrik untuk membatasi ketebalan gambut, lalu validasi dengan bor.',
      'Latih interpretasi penampang refleksi publik: horizon, patahan, dan fasies.',
    ],
  },
  m5: {
    poin: [
      'Forward: model ke data. Inversi: data ke model.',
      'Inversi seismik bersifat ill-posed, sehingga perlu regularisasi.',
      '$\\lambda$ besar membuat model halus; $\\lambda$ kecil mengikuti noise.',
      'Migrasi memindahkan energi ke posisi sebenarnya dan peka terhadap kecepatan.',
    ],
    tanya: [
      ['Bagaimana memilih $\\lambda$?', 'Antara lain dengan L-curve, atau menargetkan misfit yang setara dengan tingkat noise (discrepancy principle).'],
      ['Mengapa misfit kecil belum berarti model benar?', 'Banyak model dapat menjelaskan data sama baiknya; perlu uji resolusi, cakupan sinar, dan data independen.'],
    ],
    kembang: [
      'Lakukan uji checkerboard pada tomografi untuk melihat daerah yang terresolusi.',
      'Pelajari inversi gabungan seismik dan resistivitas (cross-gradient).',
      'Baca pengantar FWI dan physics-informed neural network.',
    ],
  },
  m6: {
    poin: [
      'Model dipilih lewat validasi, bukan dari skor data latih.',
      'Bagi data per kejadian atau stasiun untuk mencegah kebocoran.',
      'Selalu bandingkan dengan baseline fisika atau aturan sederhana.',
      'Untuk kelas tidak seimbang, laporkan precision, recall, dan F1.',
    ],
    tanya: [
      ['Mengapa akurasi 99% bisa menyesatkan?', 'Bila 99% sampel adalah noise, model yang selalu menjawab noise sudah mendapat akurasi itu.'],
      ['Apa beda bagging dan boosting?', 'Bagging melatih model secara paralel pada sampel bootstrap untuk menurunkan variansi; boosting menambah model berurutan untuk memperbaiki galat sebelumnya.'],
    ],
    kembang: [
      'Uji generalisasi: latih pada satu wilayah, uji pada wilayah lain.',
      'Tambahkan analisis kepentingan fitur (permutation importance atau SHAP).',
      'Susun dataset kecil berlabel dari rekaman wilayah Indonesia.',
    ],
  },
  m7: {
    poin: [
      'CNN 1-D mempelajari filter langsung dari data.',
      'U-Net menjaga posisi tajam lewat skip connection.',
      'Transfer learning berguna saat data berlabel sedikit.',
      'Laporkan ketidakpastian, bukan hanya satu angka prediksi.',
    ],
    tanya: [
      ['Mengapa model sintetik bisa buruk pada data asli?', 'Distribusi noise, wavelet, dan efek tapak berbeda (domain shift). Fine-tuning dengan data asli membantu.'],
      ['Apa keluaran PhaseNet?', 'Deret probabilitas per sampel untuk kelas P, S, dan noise.'],
    ],
    kembang: [
      'Jalankan PhaseNet dan EQTransformer lewat SeisBench di Google Colab.',
      'Fine-tune model pra-latih dengan data lokal dan bandingkan dengan AIC.',
      'Kaji kalibrasi probabilitas dan deep ensemble.',
    ],
  },
  m8: {
    poin: [
      'Tetapkan pertanyaan, baseline, dan metrik sebelum melatih model.',
      'Laporkan rata-rata beserta simpangan baku.',
      'Catat seed, parameter, versi pustaka, dan kode.',
      'Nyatakan keterbatasan secara terbuka.',
    ],
    tanya: [
      ['Apa kebaruan riset Anda dibanding memakai model yang sudah ada?', 'Jawab dengan celah yang spesifik: wilayah, material, atau kondisi data yang belum diuji, beserta cara membuktikannya.'],
      ['Bagaimana latar belakang non-seismik menjadi kekuatan?', 'Pengalaman inversi, data geofisika dangkal, dan penginderaan jauh bisa dipakai untuk integrasi multi-data.'],
    ],
    kembang: [
      'Tulis rumusan masalah satu halaman untuk didiskusikan dengan promotor.',
      'Buat matriks literatur: data, metode, metrik, dan celah tiap artikel.',
      'Susun rencana riset tiga tahun dengan luaran per tahap.',
    ],
  },
}

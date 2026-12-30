## Contoh data asli
- **STEAD** (CC BY 4.0): gempa lokal M4.3, jarak 101 km, stasiun TA.109C, komponen E, N, Z (trace 1, 2, 3). Pick manual: P pada 6,00 s dan S pada 17,63 s. Coba temukan sendiri (P paling jelas di trace 3, komponen Z). Waktu kejadian asli tidak disimpan di file contoh, sehingga header menunjukkan 1970.
- **BW.RJOB**: rekaman tiga komponen bawaan [ObsPy](https://github.com/obspy/obspy).

## Langkah 1 — Baca header
Pastikan interval sampel, jumlah sampel, dan format benar. Bila $\Delta t$ kosong atau salah, isi **dt manual**. Frekuensi Nyquist $f_N=1/(2\Delta t)$.

## Langkah 2 — Hilangkan DC
$$x'_n=x_n-\frac1N\sum_m x_m$$

## Langkah 3 — Filter
Bandpass Butterworth fase nol. **Baca spektrum:** pilih passband yang memuat energi sinyal dan membuang ground roll (frekuensi rendah) serta noise frekuensi tinggi.

## Langkah 4 — Normalisasi
Per trace: $y=x/\max|x|$. AGC: $y_n=x_n/\text{RMS}_{jendela}$. AGC menonjolkan tiba lemah tetapi merusak amplitudo relatif.

## Langkah 5 — Ekspor
Tabel hasil dapat diunduh sebagai CSV (maksimum 24 trace dan 5000 baris; data panjang diturunkan sampelnya, lihat kolom waktu).

## Batasan pembaca file
SEG-Y format sampel 1, 2, 3, 5, 8 (maksimum 1000 trace); miniSEED v2 dengan INT16/32, FLOAT, Steim1/2. Untuk data besar gunakan segyio atau ObsPy.

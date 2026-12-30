## Data lapangan asli: Königsee
714 waktu tiba pertama, 15 titik tembak, 63 posisi sensor. Sumber: [gimli-org/example-data](https://github.com/gimli-org/example-data), lisensi CC BY 4.0. Waktu tiba sudah dipick, jadi lab ini dimulai dari Langkah 3; Langkah 1–2 (picking) berlaku untuk data sintetik.

**Latihan:** jalankan tembakan 1 arah kanan, lalu tembakan 15 arah kiri. Bandingkan V1, V2, dan h. Coba 3 lapisan dan nilai apakah penurunan RMS misfit cukup berarti. Model lapisan datar hanyalah pendekatan; kontras lateral memerlukan GRM atau tomografi refraksi.

## Langkah 1 — Waktu tiba teoretis (forward)
Lapisan ke-$n$:
$$t_n(x)=\frac{x}{V_n}+\sum_{i=1}^{n-1}\frac{2h_i\sqrt{V_n^2-V_i^2}}{V_nV_i}$$
Tiba pertama adalah $\min_n t_n(x)$.

**Asal rumus (2 lapisan):** lintasan sinar kritis = turun $h/\cos i_c$, menyusur batas $x-2h\tan i_c$, naik $h/\cos i_c$. Jumlahkan waktunya dan pakai $\sin i_c=V_1/V_2$.

## Langkah 2 — Picking first break
**STA/LTA:** $R(i)=\dfrac{\frac1{N_s}\sum_{STA}x^2}{\frac1{N_l}\sum_{LTA}x^2}$, pick saat $R$ melewati ambang.

**AIC (Maeda):**
$$\text{AIC}(k)=k\log\text{var}(x_{1..k})+(N-k-1)\log\text{var}(x_{k+1..N})$$
Onset = argmin AIC, titik pemisah terbaik antara noise dan sinyal.

## Langkah 3 — Segmentasi kurva T–X
Cari titik patah yang meminimalkan $\sum(t-s_kx-c_k)^2$, dengan syarat $V$ naik. Kemiringan $s_k=1/V_k$, intersep $c_k=t_{i,k}$.

## Langkah 4 — Kedalaman
$$h_1=\frac{t_{i2}}{2}\frac{V_1V_2}{\sqrt{V_2^2-V_1^2}},\qquad h_2=\left(t_{i3}-\frac{2h_1\sqrt{V_3^2-V_1^2}}{V_3V_1}\right)\frac{V_2V_3}{2\sqrt{V_3^2-V_2^2}}$$

## Langkah 5 — Ketidakpastian
Residual di-*bootstrap* 100 kali lalu diinversi ulang; simpangan baku kedalaman dilaporkan sebagai ±. Ini hanya mencerminkan sebaran picking, **bukan** kesalahan asumsi model.

## Cara menganalisis
1. RMS misfit kecil tidak menjamin model benar.
2. Ubah $h$ dan lihat pergeseran crossover: panjang bentangan harus beberapa kali kedalaman target.
3. Metode lanjutan: plus-minus (Hagedoorn) dan GRM (Palmer) untuk bidang batas tidak rata.

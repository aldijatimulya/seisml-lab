## Langkah 1 — Data asli dan label
100 rekaman gempa lokal dari [STEAD](https://doi.org/10.1109/ACCESS.2019.2947848) (Mousavi dkk., 2019; CC BY 4.0) dengan pick P manual. Hanya komponen vertikal yang dipakai.

## Langkah 2 — Pra-pemrosesan
Bandpass kausal 1–20 Hz, lalu normalisasi $x'=(x-\bar x)/\max|x-\bar x|$. Filter kausal dipilih agar onset tidak bergeser ke depan.

## Langkah 3 — Deteksi dua tahap
STA/LTA (0,5 s / 4 s, ambang 4) menentukan jendela 512 sampel. AIC dan CNN memperhalus pick di jendela yang sama:
$$\text{AIC}(k)=k\log\text{var}(x_{1..k})+(N-k-1)\log\text{var}(x_{k+1..N})$$

## Langkah 4 — Transfer learning
CNN dilatih pada data sintetik ($\theta_{sint}$), lalu dilanjutkan pada data asli dengan laju belajar lebih kecil:
$$\theta^*=\arg\min_\theta\sum_{i\in\text{asli, latih}}L\big(y_i,f_\theta(x_i)\big),\qquad\theta_0=\theta_{sint}$$

## Langkah 5 — Evaluasi
$$e_i=t_i^{pred}-t_i^{manual},\quad \text{median}|e|,\quad \text{MAE},\quad \%\,(|e|\le\tau)$$
Median tahan terhadap beberapa kesalahan besar; MAE tidak. Laporkan keduanya.

## Cara menganalisis
1. Apakah CNN sintetik mengalahkan AIC? Bila tidak, apa beda noise dan bentuk gelombang asli dengan sintetik?
2. Ubah **seed**: berapa besar variasi hasil hanya karena inisialisasi?
3. Mengapa hasil dari satu stasiun tidak cukup untuk klaim generalisasi?

## Langkah 1 — Label
Probabilitas Gaussian di sekitar waktu P sebenarnya: $y_n=e^{-(n-k_P)^2/2\sigma^2}$ dengan $\sigma=5$ sampel. Sama idenya dengan PhaseNet.

## Langkah 2 — Forward
Tiga lapisan konvolusi (1→8→8→1 kanal; panjang filter 15, 11, 9), ReLU, keluaran sigmoid.

## Langkah 3 — Loss
Binary cross-entropy berbobot (kelas P jauh lebih sedikit):
$$L=-\frac1N\sum(1+\alpha y_n)\big[y_n\log p_n+(1-y_n)\log(1-p_n)\big],\quad\alpha=8$$

## Langkah 4 — Backpropagation
Untuk sigmoid + BCE: $\partial L/\partial z_n\propto(1+\alpha y_n)(p_n-y_n)$. Gradien bobot adalah korelasi $\delta$ dengan input lapisan (fungsi `conv_back`). Pembaruan memakai Adam.

## Langkah 5 — Evaluasi terhadap baseline
Pick = argmax probabilitas. Bandingkan MAE dan persentase dalam toleransi dengan AIC dan STA/LTA pada data uji yang sama.

## Cara menganalisis
Keunggulan CNN di sini wajar karena data uji berasal dari distribusi yang sama dengan data latih. Ubah noise, lalu pikirkan bagaimana menguji generalisasi.

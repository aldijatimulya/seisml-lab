## Langkah 1 — Model konvolusi
$$s=w*r+n$$

## Langkah 2 — Desain operator Wiener
Minimalkan $E=\sum_t\big(d_t-(f*s)_t\big)^2$ dengan $d=\delta$. Turunan $\partial E/\partial f_j=0$ menghasilkan
$$\sum_{k=0}^{L-1}f_k\,\phi_{ss}(j-k)=\phi_{ds}(j),\qquad j=0,\dots,L-1$$
Matriks autokorelasinya Toeplitz, diselesaikan dengan rekursi Levinson. Untuk spiking decon ruas kanan sebanding $[1,0,0,\dots]^T$.

## Langkah 3 — Prewhitening
$$\phi_{ss}(0)\leftarrow\phi_{ss}(0)\,(1+\epsilon)$$
Mencegah pembagian dengan spektrum yang mendekati nol.

## Langkah 4 — Interpretasi
Korelasi dengan reflektivitas sebenarnya mengukur keberhasilan. Pada data nyata, $r$ tidak diketahui: nilai dari ketajaman autokorelasi, kerataan spektrum, dan ikatan sumur.

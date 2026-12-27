## Langkah 1 — Fitur dan standardisasi
Sama dengan lab klasifikasi, tanpa memakai label.

## Langkah 2 — K-Means
Ulangi: (a) $c_i=\arg\min_k\|z_i-\mu_k\|^2$; (b) $\mu_k=\frac1{|C_k|}\sum_{i\in C_k}z_i$, sampai konvergen.

## Langkah 3 — Memilih k
Silhouette: $s_i=\dfrac{b_i-a_i}{\max(a_i,b_i)}$. Metode siku: cari titik saat penurunan inertia melandai.

## Langkah 4 — PCA
$\Sigma v=\lambda v$; proyeksikan pada dua vektor eigen terbesar.

## Langkah 5 — Interpretasi
ARI membandingkan klaster dengan label pembangkit. Pada data nyata label tidak ada, jadi makna klaster harus dibuktikan secara fisis.

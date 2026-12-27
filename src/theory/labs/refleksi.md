## Langkah 1 — CMP gather sintetik
$$t(x)=\sqrt{t_0^2+x^2/V_{rms}^2},\qquad V_{rms}^2(n)=\frac{\sum_{i\le n}V_i^2\,\Delta\tau_i}{\sum_{i\le n}\Delta\tau_i}$$

## Langkah 2 — Semblance
Untuk tiap $(t_0,v)$, koreksi NMO lalu ukur koherensi (Neidell & Taner, 1971):
$$S(t_0,v)=\frac{\sum_{j\in W}\big(\sum_{i=1}^{M}a_{ij}\big)^2}{M\sum_{j\in W}\sum_{i=1}^{M}a_{ij}^2},\qquad 0\le S\le1$$

## Langkah 3 — NMO dan stretch mute
$$\Delta t_{NMO}=\sqrt{t_0^2+x^2/v^2}-t_0,\qquad \text{stretch}=\frac{\Delta t_{NMO}}{t_0}$$
Sampel dengan stretch di atas batas dibuang karena frekuensinya terdistorsi.

## Langkah 4 — Stacking
$$s(t_0)=\frac1{M(t_0)}\sum_i a_i^{NMO}(t_0)$$
Untuk noise acak tak berkorelasi, SNR amplitudo naik ≈ $\sqrt M$.

## Langkah 5 — Persamaan Dix
Dari $V_{rms}^2(n)\,t_n=\sum_{i\le n}V_i^2\Delta\tau_i$, kurangkan lapisan $n-1$:
$$V_{int,n}=\sqrt{\frac{V_n^2t_n-V_{n-1}^2t_{n-1}}{t_n-t_{n-1}}},\qquad z_n=\sum V_{int}\,\frac{\Delta t}{2}$$

## Cara menganalisis
Semblance "smear" di $t_0$ besar menunjukkan resolusi kecepatan turun terhadap kedalaman karena moveout mengecil. Dix berlaku untuk lapisan datar dan offset kecil.

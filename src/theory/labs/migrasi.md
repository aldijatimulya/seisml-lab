## Langkah 1 — Difraktor titik
$$t(x)=\frac{2}{V}\sqrt{z^2+(x-x_d)^2}$$

## Langkah 2 — Penjumlahan Kirchhoff
$$m(x_0,t_0)=\sum_x \frac{t_0}{t}\,d\big(x,t\big),\qquad t=\sqrt{t_0^2+\frac{4(x-x_0)^2}{V^2}}$$
Bobot $t_0/t$ adalah faktor kemiringan (*obliquity*). Implementasi ini disederhanakan: tanpa filter fase $\sqrt{i\omega}$ dan tanpa koreksi amplitudo penuh.

## Langkah 3 — Analisis
Bandingkan $V_{mig}$ terhadap $V$: terlalu rendah menyisakan *frown*, terlalu tinggi menimbulkan *smile*. Ini cara praktis memeriksa model kecepatan.

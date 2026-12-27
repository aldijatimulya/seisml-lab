## Langkah 1 — Picking P dan S
STA/LTA memberi trigger, AIC memperhalus. P dicari pada komponen vertikal, S pada horizontal setelah P.

## Langkah 2 — Jarak dari selisih S−P
$$D=(t_s-t_p)\,\frac{V_pV_s}{V_p-V_s}$$

## Langkah 3 — Diagram Wadati
$$t_s-t_p=\left(\frac{V_p}{V_s}-1\right)(t_p-t_0)$$
Kemiringan garis memberi $V_p/V_s$ tanpa perlu tahu lokasi.

## Langkah 4 — Metode Geiger
Linearisasi $t_i=t_0+\dfrac{\|\mathbf x-\mathbf x_i\|}{V}$:
$$r_i\approx\frac{\partial t_i}{\partial x}\delta x+\frac{\partial t_i}{\partial y}\delta y+\frac{\partial t_i}{\partial z}\delta z+\delta t_0,\qquad \delta\mathbf m=(\mathbf J^T\mathbf J+\epsilon I)^{-1}\mathbf J^T\mathbf r$$
dengan $\partial t_i/\partial x=(x-x_i)/(Vd_i)$. Iterasi sampai $\|\delta\mathbf m\|$ kecil. Ketidakpastian: $\text{Cov}=\sigma^2(\mathbf J^T\mathbf J)^{-1}$.

## Langkah 5 — Magnitudo lokal
Hutton & Boore (1987), kalibrasi California Selatan:
$$M_L=\log_{10}A+1{,}11\log_{10}\frac{R}{100}+0{,}00189(R-100)+3{,}0$$
$A$ amplitudo Wood-Anderson (mm), $R$ jarak hiposentral (km). Untuk Indonesia diperlukan kalibrasi regional.

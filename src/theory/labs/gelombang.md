## Langkah 1 — Modulus elastik
$$\mu=\rho V_s^2,\quad K=\rho V_p^2-\tfrac43\mu,\quad \lambda=K-\tfrac23\mu,\quad \nu=\frac{V_p^2-2V_s^2}{2(V_p^2-V_s^2)}$$
**Baca hasil:** $\nu\to0{,}5$ berarti hampir tak termampatkan secara relatif terhadap gesernya (tanah jenuh, gambut).

## Langkah 2 — Impedansi dan energi
$$R=\frac{Z_2-Z_1}{Z_2+Z_1},\quad E_R=R^2,\quad E_T=\frac{4Z_1Z_2}{(Z_1+Z_2)^2},\quad E_R+E_T=1$$

## Langkah 3 — Simulasi beda hingga
$$\rho\,u_{tt}=\partial_x\!\left(M\,u_x\right),\quad M=\rho V_p^2$$
$$u_i^{n+1}=2u_i^n-u_i^{n-1}+\frac{\Delta t^2}{\rho_i\Delta x^2}\Big[M_{i+\frac12}(u_{i+1}^n-u_i^n)-M_{i-\frac12}(u_i^n-u_{i-1}^n)\Big]$$
Syarat stabilitas CFL: $C=V_{max}\Delta t/\Delta x\le1$. Coba $C=1{,}05$ untuk melihat ketidakstabilan.

**Baca hasil:** kemiringan garis pada panel $x$–$t$ adalah $1/V$. Garis yang berbalik di 300 m adalah gelombang pantul.

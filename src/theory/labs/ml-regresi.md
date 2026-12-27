## Langkah 1 — Data
Relasi empiris Han dkk. (1986) untuk batupasir jenuh pada 40 MPa: $V_p=5{,}59-6{,}93\phi-2{,}18C$ (km/s), ditambah tren kedalaman **buatan** dan noise. Fitur: porositas $\phi$, lempung $C$, kedalaman.

## Langkah 2 — Pembagian data dan CV
Latih/uji dipisah dulu; CV hanya pada data latih.

## Langkah 3 — Model
Linear: $\hat\beta=(X^TX)^{-1}X^Ty$. RF: $\hat y=\frac1B\sum T_b(x)$. XGBoost: $\hat y=\sum_t\eta f_t(x)$. SVR: $\min\frac12\|w\|^2+C\sum\max(0,|y-f(x)|-\varepsilon)$.

## Langkah 4 — Evaluasi
RMSE, MAE, $R^2$; residual harus acak tanpa pola.

## Langkah 5 — Interpretasi
*Permutation importance* = penurunan skor ketika satu fitur diacak. Bandingkan tanda koefisien linear dengan fisika: porositas naik → $V_p$ turun.

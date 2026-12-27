## Langkah 1 — Parameterisasi
Model 40 × 20 m, sel 2 m. Matriks $G_{ij}$ = panjang sinar $i$ dalam sel $j$.

## Langkah 2 — Forward
$$\mathbf d=\mathbf G\mathbf s+\boldsymbol\epsilon$$

## Langkah 3 — Inversi
$$\delta\mathbf s=(\mathbf G^T\mathbf G+\lambda^2\mathbf L^T\mathbf L)^{-1}\mathbf G^T(\mathbf d-\mathbf G\mathbf s_0)$$
$\mathbf L$ adalah operator beda pertama (kehalusan).

## Langkah 4 — Memilih λ
**Kurva-L:** plot norma misfit vs norma kekasaran; pilih di sekitar siku. **Morozov:** pilih $\lambda$ sehingga RMS misfit ≈ standar deviasi noise.

## Langkah 5 — Resolusi
Matriks resolusi $\mathbf R_m=(\mathbf G^T\mathbf G+\lambda^2\mathbf L^T\mathbf L)^{-1}\mathbf G^T\mathbf G$. Praktiknya gunakan *checkerboard test*.

## Catatan
Data dibuat dan diinversi dengan operator yang sama (*inverse crime*), sehingga hasilnya lebih baik daripada kenyataan.

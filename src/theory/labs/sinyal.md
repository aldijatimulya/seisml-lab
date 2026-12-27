## Langkah 1 — Bangun sinyal
Tiga refleksi Ricker:
$$w(t)=(1-2\pi^2f^2t^2)\,e^{-\pi^2f^2t^2}$$
ditambah noise koheren sinusoidal dan noise acak Gaussian.

## Langkah 2 — Spektrum
$$X_k=\sum_n x_ne^{-i2\pi kn/N},\qquad \Delta f=\frac{f_s}{N}$$
**Baca hasil:** puncak sempit adalah noise koheren; lengkung lebar adalah energi Ricker.

## Langkah 3 — Filter
$$|H(f)|^2=\frac1{1+(f/f_c)^{2n}}$$
Pada *filtfilt* respons efektif menjadi $|H|^4$ terhadap daya, dengan fase nol.

## Langkah 4 — Ukur perbaikan
$$\text{SNR}=10\log_{10}\frac{\sum s^2}{\sum(x-s)^2}$$
SNR dapat dihitung persis karena sinyal asli diketahui. Pada data lapangan gunakan jendela sebelum first break sebagai estimasi noise.

## Eksperimen wajib
Set $f_s=100$ Hz dan noise 80 Hz. Di mana puncaknya muncul? Jelaskan dengan $f_{alias}=|f-kf_s|$.
